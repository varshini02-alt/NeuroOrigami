"""
Authentication routes: user/admin register and login.
"""
from fastapi import APIRouter, HTTPException, status
from app.schemas.user_schema import UserRegisterRequest, UserLoginRequest, TokenResponse, UserPublic
from app.schemas.admin_schema import AdminRegisterRequest, AdminLoginRequest, AdminPublic
from app.auth.security import hash_password, verify_password, create_access_token
from app.database.mongo import get_db
from datetime import datetime

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
async def register_user(payload: UserRegisterRequest):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    db = get_db()
    existing = await db.users.find_one({"email": payload.email})
    if existing:
        raise HTTPException(status_code=400, detail="An account with this email already exists.")

    user_doc = {
        "name": payload.name,
        "email": payload.email,
        "password_hash": hash_password(payload.password),
        "role": "user",
        "preferred_language": "en",
        "created_at": datetime.utcnow(),
    }
    result = await db.users.insert_one(user_doc)

    return UserPublic(id=str(result.inserted_id), name=payload.name, email=payload.email)


@router.post("/login", response_model=TokenResponse)
async def login_user(payload: UserLoginRequest):
    db = get_db()
    user = await db.users.find_one({"email": payload.email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect email or password.")

    token = create_access_token({"sub": str(user["_id"]), "role": "user"})
    return TokenResponse(
        access_token=token,
        user=UserPublic(
            id=str(user["_id"]),
            name=user["name"],
            email=user["email"],
            preferred_language=user.get("preferred_language", "en"),
        ),
    )


@router.post("/admin/register", response_model=AdminPublic, status_code=status.HTTP_201_CREATED)
async def register_admin(payload: AdminRegisterRequest):
    if payload.password != payload.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match.")

    db = get_db()
    existing = await db.admins.find_one({"admin_id": payload.admin_id})
    if existing:
        raise HTTPException(status_code=400, detail="This Admin ID is already registered.")

    admin_doc = {
        "name": payload.name,
        "admin_id": payload.admin_id,
        "email": payload.email,
        "password_hash": hash_password(payload.password),
        "role": "admin",
        "created_at": datetime.utcnow(),
    }
    result = await db.admins.insert_one(admin_doc)

    return AdminPublic(id=str(result.inserted_id), name=payload.name, admin_id=payload.admin_id, email=payload.email)


@router.post("/admin/login", response_model=TokenResponse)
async def login_admin(payload: AdminLoginRequest):
    db = get_db()
    admin = await db.admins.find_one({"admin_id": payload.admin_id})
    if not admin or not verify_password(payload.password, admin["password_hash"]):
        raise HTTPException(status_code=401, detail="Incorrect Admin ID or password.")

    token = create_access_token({"sub": str(admin["_id"]), "role": "admin"})
    return TokenResponse(
        access_token=token,
        user=UserPublic(
            id=str(admin["_id"]), name=admin["name"], email=admin["email"], role="admin"
        ),
    )
