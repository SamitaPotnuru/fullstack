import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "AI-First CRM HCP Module"
    API_V1_STR: str = "/api"
    
    # JWT Auth
    JWT_SECRET: str = os.getenv("JWT_SECRET", "supersecretkeychangeinproduction")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 1 week
    
    # Groq Settings
    GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
    GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")  # Defaults to llama-3.3-70b-versatile
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
