from fastapi import APIRouter, Depends
from app.api.auth import get_current_user
from app.schemas.schemas import AIAnalysisRequest
from app.services.graph import analyze_interaction_text

router = APIRouter(prefix="/ai", tags=["ai"])

@router.post("/chat")
def ai_chat(req: AIAnalysisRequest, current_user: dict = Depends(get_current_user)):
    result = analyze_interaction_text(req.raw_text)
    default_reply = f"AI Copilot: I analyzed the text. I registered a meeting summary with {result.get('sentiment', 'Neutral')} sentiment. Suggested action tasks: {', '.join([f['task'] for f in result.get('follow_up', [])]) if result.get('follow_up') else 'None'}."
    return {
        "reply": result.get("chat_reply", default_reply),
        "insights": result
    }

@router.post("/agent")
def run_agent(req: AIAnalysisRequest, current_user: dict = Depends(get_current_user)):
    return analyze_interaction_text(req.raw_text)

@router.post("/summarize")
def run_summarize(req: AIAnalysisRequest, current_user: dict = Depends(get_current_user)):
    result = analyze_interaction_text(req.raw_text)
    return {"summary": result["AI_summary"]}

@router.post("/entity-extraction")
def run_entity_extraction(req: AIAnalysisRequest, current_user: dict = Depends(get_current_user)):
    result = analyze_interaction_text(req.raw_text)
    return {
        "products": result["products"],
        "entities": result["entities"],
        "materials_shared": result["materials_shared"],
        "samples_distributed": result["samples_distributed"]
    }
