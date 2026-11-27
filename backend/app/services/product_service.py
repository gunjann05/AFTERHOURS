"""Database-level product catalog operations."""
from decimal import Decimal
from sqlalchemy import and_, func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload, selectinload
from app.core.exceptions import ConflictError, NotFoundError, AppError
from app.models.catalog import Brand, Category, Product, ProductVariant
from app.models.audience import Audience

LOAD = (joinedload(Product.brand), joinedload(Product.category), selectinload(Product.images), selectinload(Product.variants))

def get_product(db: Session, product_id: int, *, public: bool = True) -> Product:
    stmt = select(Product).options(*LOAD).where(Product.id == product_id)
    if public:
        stmt = stmt.where(Product.is_active.is_(True))
    product = db.scalar(stmt)
    if product is None:
        raise NotFoundError("Product not found.")
    return product

def list_products(db: Session, *, page: int, limit: int, search: str | None = None,
                  brand: str | None = None, 
                  audience: str | None = None,
                  category: str | None = None,
                  min_price: Decimal | None = None, max_price: Decimal | None = None,
                  size: Decimal | None = None, in_stock: bool | None = None,
                  sort: str = "newest"):
    stmt = select(Product).join(Product.brand).join(Product.category).where(Product.is_active.is_(True))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Product.name.ilike(pattern), Product.colorway.ilike(pattern), Brand.name.ilike(pattern)))
    if brand:
        stmt = stmt.where(Brand.slug == brand)
    if category:
        stmt = stmt.where(Category.slug == category)
    if audience:
      stmt = stmt.where(
        Product.audiences.any(Audience.slug == audience)
    )    
    if min_price is not None:
        stmt = stmt.where(Product.base_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.base_price <= max_price)
    if size is not None or in_stock is not None:
        conditions = [ProductVariant.product_id == Product.id]
        if size is not None:
            conditions.append(ProductVariant.size == size)
        if in_stock is True:
            conditions.append(ProductVariant.stock > 0)
        if in_stock is False:
            conditions.append(ProductVariant.stock <= 0)
        stmt = stmt.where(select(ProductVariant.id).where(*conditions).exists())
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    orders = {
        "price_asc": (Product.base_price.asc(), Product.id.asc()),
        "price_desc": (Product.base_price.desc(), Product.id.asc()),
        "newest": (Product.release_date.desc().nulls_last(), Product.id.desc()),
        "name_asc": (Product.name.asc(), Product.id.asc()),
    }
    # Avoid NULLS LAST syntax unsupported on some SQLite versions.
    ordering = orders[sort] if sort != "newest" else (Product.release_date.is_(None).asc(), Product.release_date.desc(), Product.id.desc())
    items = db.scalars(stmt.options(*LOAD).order_by(*ordering).offset((page - 1) * limit).limit(limit)).all()
    return items, total

def _validate_references(db: Session, brand_id: int, category_id: int):
    if db.get(Brand, brand_id) is None or db.get(Category, category_id) is None:
        raise AppError("Invalid brand_id or category_id.", status_code=422, code="invalid_reference")

def _commit(db: Session):
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError("Product slug, SKU, or variant size already exists.", code="catalog_conflict") from exc

def create_product(db: Session, data):
    values = data.model_dump()
    _validate_references(db, values['brand_id'], values['category_id'])
    if db.scalar(select(Product.id).where(Product.slug == values['slug'])) is not None:
        raise ConflictError("Product slug already exists.", code="duplicate_slug")
    product = Product(**values)
    db.add(product)
    _commit(db)
    return get_product(db, product.id, public=False)

def update_product(db: Session, product_id: int, data):
    product = get_product(db, product_id, public=False)
    changes = data.model_dump(exclude_unset=True)
    for field in ('name','slug','base_price','brand_id','category_id','is_active','is_featured'):
        if field in changes and changes[field] is None:
            raise AppError(f"{field} cannot be null.", status_code=422, code="invalid_field")
    if 'brand_id' in changes or 'category_id' in changes:
        _validate_references(db, changes.get('brand_id', product.brand_id), changes.get('category_id', product.category_id))
    if 'slug' in changes and changes['slug'] != product.slug and db.scalar(select(Product.id).where(Product.slug == changes['slug'])):
        raise ConflictError("Product slug already exists.", code="duplicate_slug")
    for key, value in changes.items():
        setattr(product, key, value)
    _commit(db)
    return get_product(db, product_id, public=False)

def create_variant(db: Session, product_id: int, data):
    get_product(db, product_id, public=False)
    variant = ProductVariant(product_id=product_id, **data.model_dump())
    db.add(variant)
    _commit(db)
    return get_product(db, product_id, public=False)

def update_variant(db: Session, product_id: int, variant_id: int, data):
    variant = db.scalar(select(ProductVariant).where(ProductVariant.id == variant_id, ProductVariant.product_id == product_id))
    if variant is None:
        raise NotFoundError("Variant not found.")
    for key, value in data.model_dump(exclude_unset=True).items():
        if key in ('stock', 'sku') and value is None:
            raise AppError(f"{key} cannot be null.", status_code=422, code="invalid_field")
        setattr(variant, key, value)
    _commit(db)
    return get_product(db, product_id, public=False)
