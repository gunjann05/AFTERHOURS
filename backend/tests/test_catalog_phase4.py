"""Phase 4 API integration tests using the existing SQLite fixtures."""
from decimal import Decimal
from app.models.catalog import Brand, Category, Product, ProductVariant
from app.models.user import UserRole

def populate(db):
    brand = Brand(name="Nike", slug="nike")
    category = Category(name="Lifestyle", slug="lifestyle")
    db.add_all([brand, category]); db.flush()
    p = Product(brand_id=brand.id, category_id=category.id, name="Air Max", slug="air-max", base_price=Decimal('9999.00'), is_active=True)
    db.add(p); db.flush()
    db.add(ProductVariant(product_id=p.id, sku="AIR-9", size=Decimal('9'), stock=3))
    db.commit()
    return p.id, brand.id, category.id

def test_public_catalog(client, db_session):
    pid, _, _ = populate(db_session)
    r = client.get('/api/v1/products'); assert r.status_code == 200, r.text
    assert r.json()['total'] == 1
    assert r.json()['items'][0]['variants'][0]['stock'] == 3
    assert client.get(f'/api/v1/products/{pid}').status_code == 200
    assert client.get('/api/v1/products/9999').status_code == 404
    assert len(client.get('/api/v1/brands').json()) == 1
    assert len(client.get('/api/v1/categories').json()) == 1

def test_filters(client, db_session):
    populate(db_session)
    for params, total in [({'search':'max'},1),({'brand':'nike'},1),({'category':'lifestyle'},1),
                          ({'size':'9','in_stock':'true'},1),({'size':'10'},0),({'min_price':'12000'},0),
                          ({'max_price':'10000'},1),({'in_stock':'false'},0)]:
        r=client.get('/api/v1/products', params=params)
        assert r.status_code == 200, r.text
        assert r.json()['total'] == total
    assert client.get('/api/v1/products', params={'limit':49}).status_code == 422
    assert client.get('/api/v1/products', params={'sort':'bad'}).status_code == 422
    assert client.get('/api/v1/products', params={'min_price':100,'max_price':50}).status_code == 422

def test_admin_permissions(client, make_user, auth_headers, db_session):
    _, brand_id, category_id = populate(db_session)
    payload={'brand_id':brand_id,'category_id':category_id,'name':'New Shoe','slug':'new-shoe','base_price':'8999.00'}
    assert client.post('/api/v1/admin/products',json=payload).status_code == 401
    customer=make_user(email='customer-p4@example.com')
    assert client.post('/api/v1/admin/products',json=payload,headers=auth_headers(customer)).status_code == 403
    admin=make_user(email='admin-p4@example.com',role=UserRole.ADMIN)
    headers=auth_headers(admin)
    r=client.post('/api/v1/admin/products',json=payload,headers=headers)
    assert r.status_code == 201,r.text
    pid=r.json()['id']
    assert client.post('/api/v1/admin/products',json=payload,headers=headers).status_code == 409
    assert client.patch(f'/api/v1/admin/products/{pid}',json={'base_price':'7999.00'},headers=headers).status_code == 200
    r=client.post(f'/api/v1/admin/products/{pid}/variants',json={'sku':'NEW-9','size':'9','stock':4},headers=headers)
    assert r.status_code == 201,r.text
    vid=r.json()['variants'][0]['id']
    assert client.patch(f'/api/v1/admin/products/{pid}/variants/{vid}',json={'stock':2},headers=headers).status_code == 200
    assert client.delete(f'/api/v1/admin/products/{pid}',headers=headers).status_code == 204
    assert client.get(f'/api/v1/products/{pid}').status_code == 404
