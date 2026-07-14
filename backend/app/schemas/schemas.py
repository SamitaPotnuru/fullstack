from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any

# Auth
class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: Optional[str] = "Medical Representative"

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    user_id: str
    name: str
    email: str
    role: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# HCP
class HCPCreate(BaseModel):
    name: str
    specialization: str
    hospital: str
    city: str
    phone: str
    email: Optional[EmailStr] = None

class HCPResponse(BaseModel):
    hcp_id: str
    name: str
    specialization: str
    hospital: str
    city: str
    phone: str
    email: Optional[EmailStr] = None

# Material
class MaterialSchema(BaseModel):
    material_id: str
    material_name: str
    material_type: str

# Sample
class SampleSchema(BaseModel):
    sample_id: str
    product_name: str
    quantity: int

class SampleCreate(BaseModel):
    product_name: str
    quantity: int

# Follow Up
class FollowUpSchema(BaseModel):
    task: str
    due_date: Optional[str] = None
    status: str = "pending"

# Interaction
class InteractionCreate(BaseModel):
    hcp_id: str
    interaction_type: str  # Call, Visit, Email
    date: str
    time: Optional[str] = ""
    attendees: Optional[List[str]] = []
    discussion: Optional[str] = ""
    AI_summary: Optional[str] = ""
    sentiment: Optional[str] = "Neutral"
    outcome: Optional[str] = ""
    follow_up: Optional[List[FollowUpSchema]] = []
    materials_shared: Optional[List[str]] = []  # convenient list for submission, mapped to materials list in db
    samples_distributed: Optional[List[SampleCreate]] = [] # convenient list for submission, mapped to samples list in db

class InteractionResponse(BaseModel):
    interaction_id: str
    hcp_id: str
    hcp_name: str
    representative_id: str
    representative_name: str
    interaction_type: str
    date: str
    time: str
    attendees: List[str]
    discussion: str
    AI_summary: str
    sentiment: str
    outcome: str
    follow_up: List[Dict[str, Any]]
    materials: List[MaterialSchema]
    samples: List[SampleSchema]
    created_at: str
    updated_at: str

# AI Analysis
class AIAnalysisRequest(BaseModel):
    raw_text: str
