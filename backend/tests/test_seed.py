from sqlalchemy import func, select

from app.models import Brand, Product, ProductImage, ProductVariant
from scripts.seed import PRODUCTS, SIZES, reset, seed, slugify


def count(db, model):
    return db.scalar(select(func.count()).select_from(model))


def test_slugify():
    assert slugify("New Balance", "550", "White Green") == "new-balance-550-white-green"
    assert slugify("Chicago Lost & Found") == "chicago-lost-and-found"


def test_seed_creates_catalog(db_session):
    result = seed(db_session)
    assert result["products"] == len(PRODUCTS)
    assert count(db_session, Product) == len(PRODUCTS)
    assert count(db_session, ProductVariant) == len(PRODUCTS) * len(SIZES)
    assert count(db_session, ProductImage) == len(PRODUCTS) * 3
    assert count(db_session, Brand) == 7


def test_seed_is_idempotent(db_session):
    seed(db_session)
    assert seed(db_session) == {"skipped": 1}
    assert count(db_session, Product) == len(PRODUCTS)


def test_seed_is_deterministic(db_session):
    seed(db_session)
    first = [v.stock for v in db_session.scalars(select(ProductVariant).order_by(ProductVariant.sku))]
    reset(db_session)
    seed(db_session)
    second = [v.stock for v in db_session.scalars(select(ProductVariant).order_by(ProductVariant.sku))]
    assert first == second


def test_reset_empties_catalog(db_session):
    seed(db_session)
    reset(db_session)
    assert count(db_session, Product) == 0
    assert count(db_session, Brand) == 0
