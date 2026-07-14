from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api import auth, interactions, hcps, ai

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="AI-First CRM HCP Backend APIs with LangGraph + Groq",
    version="1.0.0"
)

# Set up CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Add Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(interactions.router, prefix=settings.API_V1_STR)
app.include_router(hcps.router, prefix=settings.API_V1_STR)
app.include_router(ai.router, prefix=settings.API_V1_STR)

@app.get("/")
def read_root():
    return {"message": "AI-First CRM HCP Backend API is running."}

@app.get("/api/config")
def get_config():
    return {
        "model": settings.GROQ_MODEL,
        "project_name": settings.PROJECT_NAME
    }
