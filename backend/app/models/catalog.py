"""The sneaker catalog.

Design note: a Product is ONE colorway of a shoe (e.g. "Air Jordan 1 High OG
'Chicago'"). Its ProductVariants are the sizes you can buy, each with its own
stock and SKU. This is how real sneaker shops model it, and it keeps the
product grid clean (one card per colorway).
"""

from datetime import date
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.models.audience import Audience
    from app.models.engagement import WishlistItem, Review


class Brand(TimestampMixin, Base):
    __tablename__ = "brands"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text)
    logo_url: Mapped[str | None] = mapped_column(String(500))

    products: Mapped[list["Product"]] = relationship(back_populates="brand")


class Category(TimestampMixin, Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(80), unique=True)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True)

    products: Mapped[list["Product"]] = relationship(back_populates="category")


class Product(TimestampMixin, Base):
    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("base_price >= 0", name="price_non_negative"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    brand_id: Mapped[int] = mapped_column(ForeignKey("brands.id"), index=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), index=True)

    name: Mapped[str] = mapped_column(String(200), index=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, index=True)
    colorway: Mapped[str | None] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    # Money is always Numeric (exact), never Float.
    base_price: Mapped[Decimal] = mapped_column(Numeric(10, 2))
    release_date: Mapped[date | None] = mapped_column(Date)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False)

    brand: Mapped["Brand"] = relationship(back_populates="products")
    category: Mapped["Category"] = relationship(back_populates="products")

    audiences: Mapped[list["Audience"]] = relationship(
        "Audience",
        secondary="product_audiences",
        back_populates="products",
    )

    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductImage.position",
    )
    variants: Mapped[list["ProductVariant"]] = relationship(
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductVariant.size",
    )
    wishlist_items: Mapped[list["WishlistItem"]] = relationship(
        back_populates="product", cascade="all, delete-orphan"
    )
    reviews: Mapped[list["Review"]] = relationship(
        back_populates="product", cascade="all, delete-orphan"
    )

    @property
    def in_stock(self) -> bool:
        return any(v.stock > 0 for v in self.variants)

    def __repr__(self) -> str:
        return f"<Product {self.id} {self.slug}>"


class ProductImage(Base):
    __tablename__ = "product_images"

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    url: Mapped[str] = mapped_column(String(500))
    alt_text: Mapped[str | None] = mapped_column(String(200))
    position: Mapped[int] = mapped_column(default=0)  # 0 = main image

    product: Mapped["Product"] = relationship(back_populates="images")


class ProductVariant(TimestampMixin, Base):
    """One purchasable size of a product."""

    __tablename__ = "product_variants"
    __table_args__ = (
        UniqueConstraint("product_id", "size", name="uq_variant_product_size"),
        CheckConstraint("stock >= 0", name="stock_non_negative"),
        CheckConstraint(
            "price_override IS NULL OR price_override >= 0",
            name="override_non_negative",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), index=True
    )
    sku: Mapped[str] = mapped_column(String(64), unique=True)
    size: Mapped[Decimal] = mapped_column(Numeric(3, 1))  # US size, e.g. 9.5
    stock: Mapped[int] = mapped_column(default=0)
    price_override: Mapped[Decimal | None] = mapped_column(Numeric(10, 2))

    product: Mapped["Product"] = relationship(back_populates="variants")

    @property
    def price(self) -> Decimal:
        """Price this size actually sells for."""
        if self.price_override is not None:
            return self.price_override
        return self.product.base_price

    def __repr__(self) -> str:
        return f"<Variant {self.sku} size={self.size} stock={self.stock}>"
