import uuid
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List
from app.api.auth import get_current_user
from app.db import json_db
from app.schemas.schemas import HCPCreate, HCPResponse

router = APIRouter(prefix="/hcps", tags=["hcps"])

@router.get("", response_model=List[HCPResponse])
def get_hcps(current_user: dict = Depends(get_current_user)):
    return json_db.get_hcps()

@router.get("/{hcp_id}", response_model=HCPResponse)
def get_hcp(hcp_id: str, current_user: dict = Depends(get_current_user)):
    hcps = json_db.get_hcps()
    hcp = next((h for h in hcps if h["hcp_id"] == hcp_id), None)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
    return hcp

@router.post("", response_model=HCPResponse)
def create_hcp(hcp: HCPCreate, current_user: dict = Depends(get_current_user)):
    hcps = json_db.get_hcps()
    new_hcp = {
        "hcp_id": "hcp_" + str(uuid.uuid4())[:8],
        "name": hcp.name,
        "specialization": hcp.specialization,
        "hospital": hcp.hospital,
        "city": hcp.city,
        "phone": hcp.phone,
        "email": hcp.email
    }
    hcps.append(new_hcp)
    json_db.save_hcps(hcps)
    return new_hcp
