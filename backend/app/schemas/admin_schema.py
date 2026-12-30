from pydantic import BaseModel, EmailStr, Field


class AdminRegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    admin_id: str = Field(..., min_length=1, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=8)
    confirm_password: str


class AdminLoginRequest(BaseModel):
    admin_id: str
    password: str


class AdminPublic(BaseModel):
    id: str
    name: str
    admin_id: str
    email: EmailStr
    role: str = "admin"
