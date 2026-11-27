from decimal import Decimal

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app.models import (
    Address,
    Brand,
    Cart,
    CartItem,
    Category,
    Order,
    OrderItem,
    OrderStatus,
    Product,
    ProductVariant,
    Review,
    User,
    UserRole,
    WishlistItem,
)


# ---------- helpers ----------

def make_user(db, email="sam@example.com"):
    user = User(email=email, hashed_password="not-a-real-hash", full_name="Sam Test")
    db.add(user)
    db.flush()
    return user


def make_product(db, slug="aj1-chicago", price="180.00"):
    brand = db.scalar(select(Brand).where(Brand.slug == "jordan"))
    if brand is None:
        brand = Brand(name="Jordan", slug="jordan")
        db.add(brand)
    category = db.scalar(select(Category).where(Category.slug == "retro"))
    if category is None:
        category = Category(name="Retro", slug="retro")
        db.add(category)
    product = Product(
        brand=brand,
        category=category,
        name="Air Jordan 1",
        slug=slug,
        base_price=Decimal(price),
    )
    db.add(product)
    db.flush()
    return product


def make_variant(db, product, size="9", stock=5, sku=None, price_override=None):
    variant = ProductVariant(
        product=product,
        size=Decimal(size),
        stock=stock,
        sku=sku or f"{product.slug}-{size}",
        price_override=price_override,
    )
    db.add(variant)
    db.flush()
    return variant


# ---------- users ----------

def test_user_defaults(db_session):
    user = make_user(db_session)
    db_session.commit()
    assert user.role == UserRole.CUSTOMER
    assert user.is_active is True
    assert user.created_at is not None


def test_user_email_must_be_unique(db_session):
    make_user(db_session, "dup@example.com")
    with pytest.raises(IntegrityError):
        make_user(db_session, "dup@example.com")


def test_deleting_user_removes_their_addresses(db_session):
    user = make_user(db_session)
    user.addresses.append(
        Address(full_name="Sam", line1="1 Main St", city="Pune", state="MH", postal_code="411001")
    )
    db_session.commit()
    assert db_session.scalar(select(func.count()).select_from(Address)) == 1

    db_session.delete(user)
    db_session.commit()
    assert db_session.scalar(select(func.count()).select_from(Address)) == 0


# ---------- catalog ----------

def test_variant_uses_product_price_unless_overridden(db_session):
    product = make_product(db_session, price="180.00")
    normal = make_variant(db_session, product, size="9")
    special = make_variant(db_session, product, size="10", price_override=Decimal("220.00"))
    assert normal.price == Decimal("180.00")
    assert special.price == Decimal("220.00")


def test_product_in_stock_reflects_variants(db_session):
    product = make_product(db_session)
    make_variant(db_session, product, size="9", stock=0)
    db_session.refresh(product)
    assert product.in_stock is False

    make_variant(db_session, product, size="10", stock=2)
    db_session.refresh(product)
    assert product.in_stock is True


def test_stock_cannot_be_negative(db_session):
    product = make_product(db_session)
    with pytest.raises(IntegrityError):
        make_variant(db_session, product, stock=-1)


def test_same_size_twice_for_one_product_is_rejected(db_session):
    product = make_product(db_session)
    make_variant(db_session, product, size="9", sku="A")
    with pytest.raises(IntegrityError):
        make_variant(db_session, product, size="9", sku="B")


def test_product_slug_must_be_unique(db_session):
    make_product(db_session, slug="same")
    with pytest.raises(IntegrityError):
        make_product(db_session, slug="same")


def test_deleting_product_removes_variants(db_session):
    product = make_product(db_session)
    make_variant(db_session, product)
    db_session.commit()

    db_session.delete(product)
    db_session.commit()
    assert db_session.scalar(select(func.count()).select_from(ProductVariant)) == 0


# ---------- cart ----------

def test_cart_item_quantity_must_be_positive(db_session):
    user = make_user(db_session)
    variant = make_variant(db_session, make_product(db_session))
    cart = Cart(user=user)
    db_session.add(cart)
    db_session.flush()
    with pytest.raises(IntegrityError):
        db_session.add(CartItem(cart=cart, variant=variant, quantity=0))
        db_session.flush()


def test_same_variant_cannot_be_in_cart_twice(db_session):
    user = make_user(db_session)
    variant = make_variant(db_session, make_product(db_session))
    cart = Cart(user=user)
    db_session.add(cart)
    db_session.flush()
    db_session.add(CartItem(cart=cart, variant=variant, quantity=1))
    db_session.flush()
    with pytest.raises(IntegrityError):
        db_session.add(CartItem(cart=cart, variant=variant, quantity=2))
        db_session.flush()


def test_a_user_has_only_one_cart(db_session):
    user = make_user(db_session)
    db_session.add(Cart(user=user))
    db_session.flush()
    with pytest.raises(IntegrityError):
        db_session.add(Cart(user_id=user.id))
        db_session.flush()


# ---------- orders ----------

def _order_for(user):
    return Order(
        user=user,
        subtotal=Decimal("360.00"),
        shipping_cost=Decimal("0"),
        total=Decimal("360.00"),
        ship_full_name="Sam Test",
        ship_line1="1 Main St",
        ship_city="Pune",
        ship_state="MH",
        ship_postal_code="411001",
        ship_country="IN",
    )


def test_order_gets_number_and_pending_status(db_session):
    order = _order_for(make_user(db_session))
    db_session.add(order)
    db_session.commit()
    assert order.order_number.startswith("AH-")
    assert len(order.order_number) == 11
    assert order.status == OrderStatus.PENDING


def test_order_item_keeps_snapshot_when_variant_deleted(db_session):
    user = make_user(db_session)
    product = make_product(db_session)
    variant = make_variant(db_session, product)
    order = _order_for(user)
    order.items.append(
        OrderItem(
            variant_id=variant.id,
            product_name="Air Jordan 1",
            size=Decimal("9"),
            sku=variant.sku,
            unit_price=Decimal("180.00"),
            quantity=2,
        )
    )
    db_session.add(order)
    db_session.commit()
    assert order.items[0].line_total == Decimal("360.00")

    db_session.delete(product)  # cascades to variants
    db_session.commit()
    db_session.refresh(order)
    assert len(order.items) == 1
    assert order.items[0].variant_id is None
    assert order.items[0].product_name == "Air Jordan 1"


# ---------- wishlist and reviews ----------

def test_wishlist_item_unique_per_user_and_product(db_session):
    user = make_user(db_session)
    product = make_product(db_session)
    db_session.add(WishlistItem(user_id=user.id, product_id=product.id))
    db_session.flush()
    with pytest.raises(IntegrityError):
        db_session.add(WishlistItem(user_id=user.id, product_id=product.id))
        db_session.flush()


@pytest.mark.parametrize("rating", [0, 6])
def test_review_rating_must_be_1_to_5(db_session, rating):
    user = make_user(db_session)
    product = make_product(db_session)
    with pytest.raises(IntegrityError):
        db_session.add(Review(user_id=user.id, product_id=product.id, rating=rating))
        db_session.flush()


def test_valid_review_saves(db_session):
    user = make_user(db_session)
    product = make_product(db_session)
    db_session.add(Review(user_id=user.id, product_id=product.id, rating=5, title="Fire"))
    db_session.commit()
    assert db_session.scalar(select(func.count()).select_from(Review)) == 1
