"""
FastAPI dependencies for extracting and validating the current user/admin from a JWT,
and for protecting admin-only routes.
"""
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.auth.security import decode_access_token
from app.database.mongo import get_db
from bson import ObjectId
 
# We use a plain Bearer scheme (not OAuth2PasswordBearer) because our actual login
# endpoints take JSON ({"email": ..., "password": ...}), not the OAuth2
# form-encoded username/password flow. This also makes the Swagger "Authorize"
# button simple: paste "Bearer <token>" after logging in via /api/auth/login below.
bearer_scheme = HTTPBearer()
 
 
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> dict:
    token = credentials.credentials
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if payload is None:
        raise credentials_exception
 
    user_id = payload.get("sub")
    role = payload.get("role")
    if user_id is None or role is None:
        raise credentials_exception
 
    db = get_db()
    collection = "users" if role == "user" else "admins"
    account = await db[collection].find_one({"_id": ObjectId(user_id)})
    if account is None:
        raise credentials_exception
 
    account["_id"] = str(account["_id"])
    account["role"] = role
    return account
 
 
async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This action requires admin privileges.",
        )
    return current_user
 