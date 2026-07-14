import os
import json
import threading
from typing import Dict, List, Any

DB_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "db.json")
_lock = threading.Lock()

def _load_db() -> Dict[str, Any]:
    with _lock:
        if not os.path.exists(DB_FILE):
            initial_data = {
                "users": [], 
                "hcps": [], 
                "interactions": [],
                "materials": [],
                "samples": []
            }
            with open(DB_FILE, "w") as f:
                json.dump(initial_data, f, indent=2)
            return initial_data
        
        try:
            with open(DB_FILE, "r") as f:
                return json.load(f)
        except Exception:
            return {
                "users": [], 
                "hcps": [], 
                "interactions": [],
                "materials": [],
                "samples": []
            }

def _save_db(data: Dict[str, Any]):
    with _lock:
        with open(DB_FILE, "w") as f:
            json.dump(data, f, indent=2)

def get_users() -> List[Dict[str, Any]]:
    return _load_db().get("users", [])

def save_users(users: List[Dict[str, Any]]):
    db = _load_db()
    db["users"] = users
    _save_db(db)

def get_hcps() -> List[Dict[str, Any]]:
    return _load_db().get("hcps", [])

def save_hcps(hcps: List[Dict[str, Any]]):
    db = _load_db()
    db["hcps"] = hcps
    _save_db(db)

def get_interactions() -> List[Dict[str, Any]]:
    return _load_db().get("interactions", [])

def save_interactions(interactions: List[Dict[str, Any]]):
    db = _load_db()
    db["interactions"] = interactions
    _save_db(db)

def get_materials() -> List[Dict[str, Any]]:
    return _load_db().get("materials", [])

def save_materials(materials: List[Dict[str, Any]]):
    db = _load_db()
    db["materials"] = materials
    _save_db(db)

def get_samples() -> List[Dict[str, Any]]:
    return _load_db().get("samples", [])

def save_samples(samples: List[Dict[str, Any]]):
    db = _load_db()
    db["samples"] = samples
    _save_db(db)
