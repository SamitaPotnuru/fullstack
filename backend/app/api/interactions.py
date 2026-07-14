import uuid
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Dict, Any
from app.api.auth import get_current_user
from app.db import json_db
from app.schemas.schemas import (
    InteractionCreate, InteractionResponse
)

router = APIRouter(prefix="/interactions", tags=["interactions"])

def get_joined_interaction(item: dict, hcp_map: dict, all_materials: list, all_samples: list) -> dict:
    hcp = hcp_map.get(item["hcp_id"])
    hcp_name = hcp["name"] if hcp else "Unknown Doctor"
    
    # Filter related materials & samples
    int_id = item["interaction_id"]
    materials = [m for m in all_materials if m["interaction_id"] == int_id]
    samples = [s for s in all_samples if s["interaction_id"] == int_id]
    
    # Representative info
    users = json_db.get_users()
    rep = next((u for u in users if u["user_id"] == item["representative_id"]), None)
    rep_name = rep["name"] if rep else "Representative"
    
    return {
        "interaction_id": int_id,
        "hcp_id": item["hcp_id"],
        "hcp_name": hcp_name,
        "representative_id": item["representative_id"],
        "representative_name": rep_name,
        "interaction_type": item["interaction_type"],
        "date": item["date"],
        "time": item.get("time", ""),
        "attendees": item.get("attendees", []),
        "discussion": item.get("discussion", ""),
        "AI_summary": item.get("AI_summary", ""),
        "sentiment": item.get("sentiment", "Neutral"),
        "outcome": item.get("outcome", ""),
        "follow_up": item.get("follow_up", []),
        "materials": materials,
        "samples": samples,
        "created_at": item.get("created_at", ""),
        "updated_at": item.get("updated_at", "")
    }

@router.get("", response_model=List[InteractionResponse])
def get_interactions(current_user: dict = Depends(get_current_user)):
    interactions = json_db.get_interactions()
    hcps = json_db.get_hcps()
    hcp_map = {h["hcp_id"]: h for h in hcps}
    
    materials = json_db.get_materials()
    samples = json_db.get_samples()
    
    rep_id = current_user["user_id"]
    mr_interactions = [i for i in interactions if i["representative_id"] == rep_id]
    
    return [get_joined_interaction(item, hcp_map, materials, samples) for item in mr_interactions]

@router.get("/{interaction_id}", response_model=InteractionResponse)
def get_interaction(interaction_id: str, current_user: dict = Depends(get_current_user)):
    interactions = json_db.get_interactions()
    hcps = json_db.get_hcps()
    hcp_map = {h["hcp_id"]: h for h in hcps}
    
    materials = json_db.get_materials()
    samples = json_db.get_samples()
    
    item = next((i for i in interactions if i["interaction_id"] == interaction_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Interaction log not found")
        
    if item["representative_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized to view this log")
        
    return get_joined_interaction(item, hcp_map, materials, samples)

@router.post("", response_model=InteractionResponse)
def create_interaction(item: InteractionCreate, current_user: dict = Depends(get_current_user)):
    interactions = json_db.get_interactions()
    hcps = json_db.get_hcps()
    materials_db = json_db.get_materials()
    samples_db = json_db.get_samples()
    
    hcp = next((h for h in hcps if h["hcp_id"] == item.hcp_id), None)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
        
    int_id = "int_" + str(uuid.uuid4())[:8]
    now_str = datetime.utcnow().isoformat()
    
    new_interaction = {
        "interaction_id": int_id,
        "hcp_id": item.hcp_id,
        "representative_id": current_user["user_id"],
        "interaction_type": item.interaction_type,
        "date": item.date,
        "time": item.time or "",
        "attendees": item.attendees or [],
        "discussion": item.discussion or "",
        "AI_summary": item.AI_summary or "",
        "sentiment": item.sentiment or "Neutral",
        "outcome": item.outcome or "",
        "follow_up": [f.dict() for f in item.follow_up] if item.follow_up else [],
        "created_at": now_str,
        "updated_at": now_str
    }
    
    # Save Materials
    new_materials = []
    if item.materials_shared:
        for m_name in item.materials_shared:
            m_obj = {
                "material_id": "mat_" + str(uuid.uuid4())[:8],
                "interaction_id": int_id,
                "material_name": m_name,
                "material_type": "PDF/Doc"
            }
            materials_db.append(m_obj)
            new_materials.append(m_obj)
            
    # Save Samples
    new_samples = []
    if item.samples_distributed:
        for s_in in item.samples_distributed:
            s_obj = {
                "sample_id": "sam_" + str(uuid.uuid4())[:8],
                "interaction_id": int_id,
                "product_name": s_in.product_name,
                "quantity": s_in.quantity
            }
            samples_db.append(s_obj)
            new_samples.append(s_obj)
            
    interactions.append(new_interaction)
    
    json_db.save_interactions(interactions)
    json_db.save_materials(materials_db)
    json_db.save_samples(samples_db)
    
    hcp_map = {h["hcp_id"]: h for h in hcps}
    return get_joined_interaction(new_interaction, hcp_map, materials_db, samples_db)

@router.put("/{interaction_id}", response_model=InteractionResponse)
def update_interaction(interaction_id: str, item: InteractionCreate, current_user: dict = Depends(get_current_user)):
    interactions = json_db.get_interactions()
    hcps = json_db.get_hcps()
    materials_db = json_db.get_materials()
    samples_db = json_db.get_samples()
    
    hcp = next((h for h in hcps if h["hcp_id"] == item.hcp_id), None)
    if not hcp:
        raise HTTPException(status_code=404, detail="HCP not found")
        
    index = next((i for i, val in enumerate(interactions) if val["interaction_id"] == interaction_id), None)
    if index is None:
        raise HTTPException(status_code=404, detail="Interaction log not found")
        
    if interactions[index]["representative_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized to edit this log")
        
    # Clear old materials/samples for this interaction_id
    materials_db = [m for m in materials_db if m["interaction_id"] != interaction_id]
    samples_db = [s for s in samples_db if s["interaction_id"] != interaction_id]
    
    now_str = datetime.utcnow().isoformat()
    
    updated = {
        **interactions[index],
        "hcp_id": item.hcp_id,
        "interaction_type": item.interaction_type,
        "date": item.date,
        "time": item.time or "",
        "attendees": item.attendees or [],
        "discussion": item.discussion or "",
        "AI_summary": item.AI_summary or "",
        "sentiment": item.sentiment or "Neutral",
        "outcome": item.outcome or "",
        "follow_up": [f.dict() for f in item.follow_up] if item.follow_up else [],
        "updated_at": now_str
    }
    
    # Save new Materials
    if item.materials_shared:
        for m_name in item.materials_shared:
            materials_db.append({
                "material_id": "mat_" + str(uuid.uuid4())[:8],
                "interaction_id": interaction_id,
                "material_name": m_name,
                "material_type": "PDF/Doc"
            })
            
    # Save new Samples
    if item.samples_distributed:
        for s_in in item.samples_distributed:
            samples_db.append({
                "sample_id": "sam_" + str(uuid.uuid4())[:8],
                "interaction_id": interaction_id,
                "product_name": s_in.product_name,
                "quantity": s_in.quantity
            })
            
    interactions[index] = updated
    
    json_db.save_interactions(interactions)
    json_db.save_materials(materials_db)
    json_db.save_samples(samples_db)
    
    hcp_map = {h["hcp_id"]: h for h in hcps}
    return get_joined_interaction(updated, hcp_map, materials_db, samples_db)

@router.delete("/{interaction_id}")
def delete_interaction(interaction_id: str, current_user: dict = Depends(get_current_user)):
    interactions = json_db.get_interactions()
    materials_db = json_db.get_materials()
    samples_db = json_db.get_samples()
    
    index = next((i for i, val in enumerate(interactions) if val["interaction_id"] == interaction_id), None)
    if index is None:
        raise HTTPException(status_code=404, detail="Interaction log not found")
        
    if interactions[index]["representative_id"] != current_user["user_id"]:
        raise HTTPException(status_code=403, detail="Not authorized to delete this log")
        
    interactions.pop(index)
    
    # Cascade delete materials & samples
    materials_db = [m for m in materials_db if m["interaction_id"] != interaction_id]
    samples_db = [s for s in samples_db if s["interaction_id"] != interaction_id]
    
    json_db.save_interactions(interactions)
    json_db.save_materials(materials_db)
    json_db.save_samples(samples_db)
    
    return {"message": "Interaction log deleted successfully"}
