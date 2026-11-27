"""Product catalog request and response schemas."""
from datetime import date
from decimal import Decimal
from pydantic import BaseModel, ConfigDict, Field, model_validator

class BrandRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    description: str | None = None
    logo_url: str | None = None

class CategoryRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str

class ImageRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    url: str
    alt_text: str | None = None
    position: int

class VariantRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    sku: str
    size: Decimal
    stock: int
    price_override: Decimal | None = None
    price: Decimal

class ProductRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    colorway: str | None
    description: str | None
    base_price: Decimal
    release_date: date | None
    is_active: bool
    is_featured: bool
    in_stock: bool
    brand: BrandRead
    category: CategoryRead
    images: list[ImageRead]
    variants: list[VariantRead]

class ProductPage(BaseModel):
    items: list[ProductRead]
    total: int
    page: int
    limit: int
    pages: int

class ProductCreate(BaseModel):
    brand_id: int = Field(gt=0)
    category_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=220)
    colorway: str | None = Field(default=None, max_length=120)
    description: str | None = None
    base_price: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    release_date: date | None = None
    is_active: bool = True
    is_featured: bool = False

class ProductUpdate(BaseModel):
    brand_id: int | None = Field(default=None, gt=0)
    category_id: int | None = Field(default=None, gt=0)
    name: str | None = Field(default=None, min_length=1, max_length=200)
    slug: str | None = Field(default=None, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=220)
    colorway: str | None = Field(default=None, max_length=120)
    description: str | None = None
    base_price: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    release_date: date | None = None
    is_active: bool | None = None
    is_featured: bool | None = None

class VariantCreate(BaseModel):
    sku: str = Field(min_length=1, max_length=64)
    size: Decimal = Field(gt=0, le=99.9, decimal_places=1)
    stock: int = Field(ge=0)
    price_override: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)

class VariantUpdate(BaseModel):
    stock: int | None = Field(default=None, ge=0)
    price_override: Decimal | None = Field(default=None, ge=0, max_digits=10, decimal_places=2)
    sku: str | None = Field(default=None, min_length=1, max_length=64)
