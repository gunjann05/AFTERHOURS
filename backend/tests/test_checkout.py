"""Checkout API tests against the existing isolated SQLite pytest fixtures.

SQLite lacks PostgreSQL advisory locks. Only that SQL statement is replaced
with a harmless SELECT 1 in these functional tests; PostgreSQL concurrency
must be tested separately against PostgreSQL.
"""

from decimal import Decimal

import pytest
from sqlalchemy import event, select

from app.models.cart import Cart, CartItem
from app.models.catalog import Brand, Category, Product, ProductVariant
from app.models.order import Order, OrderStatus
from app.models.user import Address


@pytest.fixture(autouse=True)
def sqlite_advisory_lock_compat(session_factory):
    engine = session_factory.kw["bind"]

    def replace_postgres_advisory_lock(conn, cursor, statement, parameters, context, executemany):
        if "pg_advisory_xact_lock" in statement:
            return "SELECT 1", ()
        return statement, parameters

    event.listen(engine, "before_cursor_execute", replace_postgres_advisory_lock, retval=True)
    yield
    event.remove(engine, "before_cursor_execute", replace_postgres_advisory_lock)


@pytest.fixture
def checkout_data(session_factory, make_user, client, auth_headers):
    customer = make_user(email="checkout@example.com")
    headers = auth_headers(customer)
    with session_factory() as db:
        brand = Brand(name="Test Brand", slug="test-brand")
        category = Category(name="Sneakers", slug="sneakers")
        db.add_all([brand, category])
        db.flush()
        product = Product(
            brand_id=brand.id,
            category_id=category.id,
            name="Test Sneaker",
            slug="test-sneaker",
            colorway="Black",
            base_price=Decimal("210.00"),
            is_active=True,
        )
        db.add(product)
        db.flush()
        variant = ProductVariant(
            product_id=product.id,
            sku="TEST-9",
            size=Decimal("9.0"),
            stock=5,
        )
        address = Address(
            user_id=customer.id,
            full_name="Test Customer",
            phone="9999999999",
            line1="123 Test Street",
            city="Indore",
            state="MP",
            postal_code="452001",
            country="IN",
        )
        cart = Cart(user_id=customer.id)
        db.add_all([variant, address, cart])
        db.flush()
        cart_item = CartItem(cart_id=cart.id, variant_id=variant.id, quantity=1)
        db.add(cart_item)
        db.commit()
        return {
            "headers": headers,
            "address_id": address.id,
            "cart_item_id": cart_item.id,
            "customer_id": customer.id,
        }


def checkout(client, data, key="pytest-checkout-001"):
    return client.post(
        "/api/v1/orders/checkout",
        headers=data["headers"],
        json={"address_id": data["address_id"], "idempotency_key": key},
    )


def test_create_pending_order(client, checkout_data, session_factory):
    response = checkout(client, checkout_data)
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "pending"
    assert body["total_items"] == 1
    assert Decimal(body["total"]) == Decimal("210.00")
    with session_factory() as db:
        orders = db.scalars(select(Order)).all()
        assert len(orders) == 1
        assert orders[0].idempotency_key == "pytest-checkout-001"


def test_duplicate_key_returns_same_order(client, checkout_data, session_factory):
    first = checkout(client, checkout_data)
    second = checkout(client, checkout_data)
    assert first.status_code == 201, first.text
    assert second.status_code == 200, second.text
    assert second.json()["order_id"] == first.json()["order_id"]
    with session_factory() as db:
        assert len(db.scalars(select(Order)).all()) == 1


def test_same_key_changed_cart_rejected(client, checkout_data, session_factory):
    first = checkout(client, checkout_data)
    assert first.status_code == 201, first.text
    with session_factory() as db:
        item = db.get(CartItem, checkout_data["cart_item_id"])
        item.quantity = 2
        db.commit()
    second = checkout(client, checkout_data)
    assert second.status_code == 409, second.text
    with session_factory() as db:
        assert len(db.scalars(select(Order)).all()) == 1


def test_same_key_changed_address_rejected(client, checkout_data, session_factory):
    first = checkout(client, checkout_data)
    assert first.status_code == 201, first.text
    with session_factory() as db:
        address = db.get(Address, checkout_data["address_id"])
        address.line1 = "Different Street"
        db.commit()
    second = checkout(client, checkout_data)
    assert second.status_code == 409, second.text


def test_invalid_address_rejected(client, checkout_data):
    response = client.post(
        "/api/v1/orders/checkout",
        headers=checkout_data["headers"],
        json={"address_id": 99999, "idempotency_key": "pytest-invalid-address"},
    )
    assert response.status_code == 404, response.text


def test_insufficient_stock_rejected(client, checkout_data, session_factory):
    with session_factory() as db:
        item = db.get(CartItem, checkout_data["cart_item_id"])
        item.quantity = 6
        db.commit()
    response = checkout(client, checkout_data)
    assert response.status_code == 400, response.text
    with session_factory() as db:
        assert len(db.scalars(select(Order)).all()) == 0


def test_checkout_requires_authentication(client):
    response = client.post(
        "/api/v1/orders/checkout",
        json={"address_id": 1, "idempotency_key": "pytest-unauthenticated"},
    )
    assert response.status_code == 401, response.text


def test_customer_can_cancel_pending_order(client, checkout_data, session_factory):
    created = checkout(client, checkout_data)
    assert created.status_code == 201, created.text
    order_id = created.json()["order_id"]
    response = client.patch(
        f"/api/v1/orders/{order_id}/cancel",
        headers=checkout_data["headers"],
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "cancelled"
    with session_factory() as db:
        assert db.get(Order, order_id).status == OrderStatus.CANCELLED