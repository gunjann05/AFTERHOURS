
"""Customer delivery address API."""

from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select

from app.api.deps import DbSession, require_customer
from app.models.user import Address, User


router = APIRouter(
    prefix="/addresses",
    tags=["Addresses"],
)

CustomerUser = Annotated[User, Depends(require_customer)]


# Address form se aane wala data
class AddressCreate(BaseModel):
    label: str = "Home"
    full_name: str = Field(min_length=2, max_length=120)
    phone: str | None = None
    line1: str = Field(min_length=5, max_length=200)
    line2: str | None = None
    city: str = Field(min_length=2, max_length=100)
    state: str = Field(min_length=2, max_length=100)
    postal_code: str = Field(min_length=6, max_length=20)
    country: str = "IN"
    is_default: bool = False


# Address ko JSON mein convert karo
def address_response(address: Address):
    return {
        "id": address.id,
        "label": address.label,
        "full_name": address.full_name,
        "phone": address.phone,
        "line1": address.line1,
        "line2": address.line2,
        "city": address.city,
        "state": address.state,
        "postal_code": address.postal_code,
        "country": address.country,
        "is_default": address.is_default,
    }


# Customer ke saved addresses
@router.get("")
def get_addresses(
    db: DbSession,
    user: CustomerUser,
):
    addresses = db.scalars(
        select(Address)
        .where(Address.user_id == user.id)
        .order_by(Address.id)
    ).all()

    return [address_response(address) for address in addresses]


# Naya delivery address save karo
@router.post("", status_code=status.HTTP_201_CREATED)
def create_address(
    data: AddressCreate,
    db: DbSession,
    user: CustomerUser,
):
    # Existing addresses check karo
    existing_addresses = db.scalars(
        select(Address).where(Address.user_id == user.id)
    ).all()

    # First address automatically default hoga
    make_default = data.is_default or not existing_addresses

    if make_default:
        for old_address in existing_addresses:
            old_address.is_default = False

    address = Address(
        user_id=user.id,
        label=data.label,
        full_name=data.full_name,
        phone=data.phone,
        line1=data.line1,
        line2=data.line2,
        city=data.city,
        state=data.state,
        postal_code=data.postal_code,
        country=data.country,
        is_default=make_default,
    )

    db.add(address)
    db.commit()
    db.refresh(address)

    return address_response(address)
