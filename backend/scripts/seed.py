"""Fill the database with demo sneakers.

Run from the backend/ folder, AFTER `alembic upgrade head`:

    python -m scripts.seed            # add data (does nothing if already seeded)
    python -m scripts.seed --reset    # wipe catalog/orders/carts, then re-seed

Images are placeholders (placehold.co); swap in real photos later.
Users are not seeded: passwords need hashing, which arrives in Phase 3.
"""

import argparse
import random
import re
import zlib
from datetime import date
from decimal import Decimal

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.models import (
    Brand,
    Cart,
    CartItem,
    Category,
    Order,
    OrderItem,
    Product,
    ProductImage,
    ProductVariant,
    Review,
    WishlistItem,
)

BRANDS = {
    "Nike": "Just do it. Performance and lifestyle icons.",
    "Jordan": "Born on the court, raised on the street.",
    "Adidas": "Three stripes, endless archive.",
    "New Balance": "Made for comfort, loved for craft.",
    "Asics": "Sound mind, sound body, serious tech.",
    "Puma": "Forever faster.",
    "Converse": "Canvas classics since 1908.",
}

CATEGORIES = ["Lifestyle", "Basketball", "Running", "Skate", "Retro"]

# (brand, category, name, colorway, price, release_date, featured)
PRODUCTS = [
    ("Jordan", "Basketball", "Air Jordan 1 Retro High OG", "Chicago Lost & Found", "180.00", date(2022, 11, 19), True),
    ("Jordan", "Basketball", "Air Jordan 1 Retro High OG", "Bred Toe", "180.00", date(2018, 12, 22), False),
    ("Jordan", "Retro", "Air Jordan 4 Retro", "Military Blue", "210.00", date(2024, 5, 4), True),
    ("Jordan", "Retro", "Air Jordan 3 Retro", "White Cement Reimagined", "200.00", date(2023, 3, 11), False),
    ("Nike", "Lifestyle", "Air Force 1 '07", "Triple White", "115.00", date(2019, 1, 1), True),
    ("Nike", "Skate", "SB Dunk Low Pro", "Panda Pigeon", "125.00", date(2021, 3, 1), False),
    ("Nike", "Lifestyle", "Dunk Low", "Panda", "115.00", date(2021, 1, 14), True),
    ("Nike", "Running", "Air Max 90", "Infrared", "140.00", date(2020, 8, 20), False),
    ("Nike", "Running", "Pegasus 41", "Black / Volt", "140.00", date(2024, 6, 1), False),
    ("Nike", "Retro", "Air Max 1", "Patta Waves Monarch", "170.00", date(2018, 3, 25), False),
    ("Adidas", "Lifestyle", "Samba OG", "Cloud White / Core Black", "100.00", date(2022, 2, 10), True),
    ("Adidas", "Lifestyle", "Gazelle", "Bold Blue", "110.00", date(2023, 5, 20), False),
    ("Adidas", "Lifestyle", "Campus 00s", "Grey / White", "110.00", date(2023, 9, 8), False),
    ("Adidas", "Running", "Ultraboost 1.0", "Core Black", "190.00", date(2021, 6, 1), False),
    ("Adidas", "Retro", "Superstar", "White / Black", "100.00", date(2019, 1, 1), False),
    ("New Balance", "Lifestyle", "550", "White Green", "130.00", date(2021, 4, 15), True),
    ("New Balance", "Retro", "2002R", "Protection Pack Rain Cloud", "150.00", date(2021, 11, 5), False),
    ("New Balance", "Running", "9060", "Sea Salt", "150.00", date(2022, 5, 12), False),
    ("New Balance", "Lifestyle", "574", "Grey Day", "90.00", date(2019, 1, 1), False),
    ("Asics", "Retro", "Gel-Kayano 14", "Cream / Silver", "150.00", date(2022, 4, 7), True),
    ("Asics", "Running", "Gel-1130", "White / Pure Silver", "110.00", date(2022, 9, 1), False),
    ("Puma", "Lifestyle", "Speedcat OG", "Black / White", "100.00", date(2024, 2, 22), False),
    ("Converse", "Lifestyle", "Chuck 70 High", "Parchment", "95.00", date(2019, 1, 1), False),
    ("Converse", "Skate", "One Star Pro", "Black / White", "85.00", date(2020, 7, 1), False),
]

SIZES = [Decimal(s) for s in ("6", "7", "7.5", "8", "8.5", "9", "9.5", "10", "10.5", "11", "12", "13")]


def slugify(*parts: str) -> str:
    text = " ".join(p for p in parts if p).lower().replace("&", "and")
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return text.strip("-")


def _sku(brand: str, slug: str, size: Decimal) -> str:
    """Deterministic, unique SKU: brand code + hash of the slug + size."""
    code = slugify(brand)[:3].upper()
    digest = f"{zlib.crc32(slug.encode()):08X}"
    return f"{code}-{digest}-{str(size).replace('.', '')}"


def reset(db: Session) -> None:
    """Delete everything seed() creates, plus data that points at it."""
    for model in (
        OrderItem, Order, CartItem, Cart, Review, WishlistItem,
        ProductVariant, ProductImage, Product, Category, Brand,
    ):
        db.execute(delete(model))
    db.commit()


def seed(db: Session) -> dict[str, int]:
    """Insert demo data. Safe to run twice: skips if brands already exist."""
    if db.scalar(select(func.count()).select_from(Brand)):
        return {"skipped": 1}

    rng = random.Random(42)  # same "random" stock every run

    brands = {n: Brand(name=n, slug=slugify(n), description=d) for n, d in BRANDS.items()}
    categories = {n: Category(name=n, slug=slugify(n)) for n in CATEGORIES}
    db.add_all([*brands.values(), *categories.values()])
    db.flush()

    seen_slugs: set[str] = set()
    variant_count = 0
    for brand, category, name, colorway, price, released, featured in PRODUCTS:
        slug = slugify(brand, name, colorway)
        assert slug not in seen_slugs, f"duplicate slug {slug}"
        seen_slugs.add(slug)

        product = Product(
            brand=brands[brand],
            category=categories[category],
            name=name,
            slug=slug,
            colorway=colorway,
            description=f"{brand} {name} in the {colorway} colorway.",
            base_price=Decimal(price),
            release_date=released,
            is_featured=featured,
        )
        label = f"{brand} {name} {colorway}".replace(" ", "+")
        for pos in range(3):
            product.images.append(
                ProductImage(
                    url=f"https://placehold.co/800x800/111/fff?text={label}+{pos + 1}",
                    alt_text=f"{brand} {name} {colorway}, view {pos + 1}",
                    position=pos,
                )
            )
        for size in SIZES:
            # Some sizes sold out, some low, most healthy.
            stock = rng.choice([0, 0, 1, 2, 3, 5, 8, 12])
            product.variants.append(
                ProductVariant(sku=_sku(brand, slug, size), size=size, stock=stock)
            )
            variant_count += 1
        db.add(product)

    db.commit()
    return {
        "brands": len(brands),
        "categories": len(categories),
        "products": len(PRODUCTS),
        "variants": variant_count,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed demo catalog data.")
    parser.add_argument("--reset", action="store_true", help="wipe data first")
    args = parser.parse_args()

    from app.db.session import SessionLocal

    with SessionLocal() as db:
        if args.reset:
            reset(db)
            print("Existing catalog data removed.")
        print("Seed result:", seed(db))


if __name__ == "__main__":
    main()
