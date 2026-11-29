from pydantic import Field

from app.schemas.common import StrictSchema, UserRole


class LoginRequest(StrictSchema):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class RegisterRequest(StrictSchema):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(min_length=2, max_length=120)


class UserProfile(StrictSchema):
    id: str
    email: str
    full_name: str
    role: UserRole


class TokenResponse(StrictSchema):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile

