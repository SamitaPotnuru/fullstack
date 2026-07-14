import uuid
from fastapi import APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.db import json_db
from app.core import security
from app.schemas.schemas import UserRegister, UserLogin, Token, UserResponse

router = APIRouter(prefix="/auth", tags=["auth"])
security_scheme = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security_scheme)) -> dict:
    token = credentials.credentials
    username = security.decode_token(token)
    if not username:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired credentials",
        )
    users = json_db.get_users()
    user = next((u for u in users if u["name"] == username), None)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )
    return user

@router.post("/register", response_model=Token)
def register(user_in: UserRegister):
    users = json_db.get_users()
    if any(u["name"] == user_in.username for u in users):
        raise HTTPException(status_code=400, detail="Username already exists")
    if any(u["email"] == user_in.email for u in users):
        raise HTTPException(status_code=400, detail="Email already exists")
    
    new_user = {
        "user_id": str(uuid.uuid4()),
        "name": user_in.username,
        "email": user_in.email,
        "password": security.get_password_hash(user_in.password),
        "role": user_in.role or "Medical Representative"
    }
    users.append(new_user)
    json_db.save_users(users)
    
    access_token = security.create_access_token(new_user["name"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "user_id": new_user["user_id"],
            "name": new_user["name"],
            "email": new_user["email"],
            "role": new_user["role"]
        }
    }

@router.post("/login", response_model=Token)
def login(user_in: UserLogin):
    users = json_db.get_users()
    user = next((u for u in users if u["name"] == user_in.username), None)
    if not user or not security.verify_password(user_in.password, user["password"]):
        raise HTTPException(status_code=400, detail="Incorrect username or password")
    
    access_token = security.create_access_token(user["name"])
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "user_id": user["user_id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"]
        }
    }

@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    return {"message": "Successfully logged out"}

@router.get("/me", response_model=UserResponse)
def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "user_id": current_user["user_id"],
        "name": current_user["name"],
        "email": current_user["email"],
        "role": current_user["role"]
    }
