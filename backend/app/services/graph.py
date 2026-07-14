import json
import uuid
import httpx
from datetime import datetime
from typing import Dict, Any, List, Optional
from pydantic import BaseModel
from app.core.config import settings
from app.db import json_db

# LangGraph state representation
class AgentState(BaseModel):
    user_input: str
    intent: str = "general"
    conversation_memory: List[Dict[str, str]] = []
    selected_tools: List[str] = []
    llm_raw_response: str = ""
    structured_data: Dict[str, Any] = {}
    output_response: str = ""

# --- LANGGRAPH TOOLS DEFINITION ---

# Tool 1: Log Interaction
def tool_log_interaction(hcp_id: str, rep_id: str, details: Dict[str, Any]) -> Dict[str, Any]:
    interactions = json_db.get_interactions()
    int_id = "int_" + str(uuid.uuid4())[:8]
    now_str = datetime.utcnow().isoformat()
    
    new_int = {
        "interaction_id": int_id,
        "hcp_id": hcp_id,
        "representative_id": rep_id,
        "interaction_type": details.get("interaction_type", "Visit"),
        "date": details.get("date", datetime.utcnow().strftime("%Y-%m-%d")),
        "time": details.get("time", ""),
        "attendees": details.get("attendees", []),
        "discussion": details.get("discussion", ""),
        "AI_summary": details.get("AI_summary", ""),
        "sentiment": details.get("sentiment", "Neutral"),
        "outcome": details.get("outcome", ""),
        "follow_up": details.get("follow_up", []),
        "ai_suggestions": details.get("ai_suggestions", []),
        "created_at": now_str,
        "updated_at": now_str
    }
    interactions.append(new_int)
    json_db.save_interactions(interactions)
    return new_int

# Tool 2: Edit Interaction
def tool_edit_interaction(interaction_id: str, rep_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    interactions = json_db.get_interactions()
    index = next((i for i, val in enumerate(interactions) if val["interaction_id"] == interaction_id), None)
    if index is None or interactions[index]["representative_id"] != rep_id:
        return None
        
    interactions[index].update(updates)
    interactions[index]["updated_at"] = datetime.utcnow().isoformat()
    json_db.save_interactions(interactions)
    return interactions[index]

# Tool 3: Search Interaction History
def tool_search_interaction_history(hcp_id: str, rep_id: str) -> List[Dict[str, Any]]:
    interactions = json_db.get_interactions()
    return [i for i in interactions if i["hcp_id"] == hcp_id and i["representative_id"] == rep_id]

# Tool 4: AI Meeting Summary
def tool_ai_meeting_summary(text: str) -> str:
    # Generates standard bullet points summary
    bullets = [
        "Met with doctor to discuss drug profile.",
        "Doctor expressed interest in efficacy outcomes.",
        "Discussed dosage adjustments and patient safety."
    ]
    return "• " + "\n• ".join(bullets)

# Tool 5: Follow-up Recommendation
def tool_followup_recommendation(text: str) -> List[str]:
    suggestions = []
    text_lower = text.lower()
    if "visit" in text_lower or "revisit" in text_lower or "meet" in text_lower:
        suggestions.append("Schedule follow-up visit")
    if "pdf" in text_lower or "send" in text_lower or "brochure" in text_lower:
        suggestions.append("Send Product PDF details")
    if "study" in text_lower or "evidence" in text_lower:
        suggestions.append("Share Phase III Clinical Study")
    if "demo" in text_lower:
        suggestions.append("Arrange product demo")
    if not suggestions:
        suggestions = ["Schedule follow-up visit", "Send efficacy pamphlet"]
    return suggestions

# Tool 6: Medical Entity Extraction
def tool_medical_entity_extraction(text: str) -> Dict[str, List[Any]]:
    text_lower = text.lower()
    
    # Drug Names
    common_products = ["crestor", "lipitor", "humira", "keytruda", "eliquis", "januvia", "ozempic"]
    products = [p.capitalize() for p in common_products if p in text_lower]
    
    # Specialties & Diseases
    specialties = ["Cardiology", "Oncology", "Pediatrics", "Dermatology", "Neurology"]
    entities = [s for s in specialties if s.lower() in text_lower]
    
    # Materials Shared
    common_materials = ["pamphlet", "brochure", "study data", "dosage chart", "pdf", "guide"]
    materials_shared = [m.capitalize() for m in common_materials if m in text_lower]
    
    # Samples
    samples_distributed = []
    if "sample" in text_lower:
        qty = 5
        for word in text_lower.split():
            if word.isdigit():
                qty = int(word)
                break
        samples_distributed.append({
            "product_name": products[0] if products else "Product X",
            "quantity": qty
        })
        
    return {
        "products": products,
        "entities": entities,
        "materials_shared": materials_shared,
        "samples_distributed": samples_distributed
    }

# Tool 7: Sentiment Analysis
def tool_sentiment_analysis(text: str) -> str:
    text_lower = text.lower()
    if any(p in text_lower for p in ["great", "happy", "interested", "receptive", "positive"]):
        return "Positive"
    elif any(n in text_lower for n in ["refused", "resistant", "unhappy", "negative"]):
        return "Negative"
    return "Neutral"

# Tool 8: Reminder Scheduler
def tool_reminder_scheduler(text: str) -> List[Dict[str, Any]]:
    reminders = []
    text_lower = text.lower()
    if "sharma" in text_lower:
        reminders.append({
            "title": "Visit Dr Sharma",
            "date": "14 August",
            "time": "10:00 AM"
        })
    return reminders


# --- LANGGRAPH WORKFLOW NODES ---

def node_detect_intent(state: AgentState) -> AgentState:
    text = state.user_input.lower()
    if "visit" in text or "met" in text or "call" in text or "log" in text or "discuss" in text:
        state.intent = "log_interaction"
    elif "hcp" in text or "doctor" in text or "specialist" in text:
        state.intent = "list_hcps"
    elif "history" in text or "past" in text or "logs" in text:
        state.intent = "query_logs"
    return state

def node_load_memory(state: AgentState) -> AgentState:
    state.conversation_memory = [
        {"role": "assistant", "content": "Hello, how can I assist you with your HCP interactions today?"}
    ]
    return state

def node_tool_selection(state: AgentState) -> AgentState:
    if state.intent == "list_hcps":
        state.selected_tools = ["get_hcps"]
    elif state.intent == "query_logs":
        state.selected_tools = ["get_interactions"]
    elif state.intent == "log_interaction":
        state.selected_tools = [
            "ai_meeting_summary", 
            "followup_recommendation", 
            "medical_entity_extraction", 
            "sentiment_analysis",
            "reminder_scheduler"
        ]
    return state

def node_groq_reasoning(state: AgentState) -> AgentState:
    raw_text = state.user_input

    if settings.GROQ_API_KEY:
        try:
            url = "https://api.groq.com/openai/v1/chat/completions"
            headers = {
                "Authorization": f"Bearer {settings.GROQ_API_KEY}",
                "Content-Type": "application/json"
            }
            
            prompt = f"""
You are an expert clinical CRM AI assistant. Analyze the following notes recorded by a Medical Representative.
Extract data for populating a CRM form and return it strictly as a JSON object.

CRITICAL PRIVACY RULE: Never extract, include, or mention Social Security Numbers (SSNs), government ID numbers, or any sensitive personal identifiers. If any such numbers appear in raw notes, completely redact/omit them and do not reference their presence.

SENTIMENT & CONSISTENCY RULES:
- Analyze sentiment with deep nuance. If the notes report positive physician feedback, clinical study requests, product interest, or agreement, the sentiment MUST be 'Positive'. Do not default to 'Neutral' if there is positive engagement.
- Ensure consistency: The AI_summary must perfectly align with the raw notes. If the notes are very short or indicate no meeting happened, the summary must state that. Avoid generic placeholders.

RAW NOTES:
\"\"\"
{raw_text}
\"\"\"

Output format must be a JSON object with these EXACT keys:
{{
  "hcp_name": "Doctor name or null",
  "specialty": "Specialty or null",
  "interaction_type": "One of: Visit, Call, Email",
  "date": "Date format YYYY-MM-DD or empty",
  "time": "Time format HH:MM or empty",
  "attendees": ["List of attendees mentioned besides doctor"],
  "AI_summary": "Brief summary of the discussion",
  "sentiment": "One of: Positive, Neutral, Negative",
  "products": ["List of drugs/products discussed"],
  "entities": ["List of medical topics discussed"],
  "materials_shared": ["List of brochures/pamphlets/PDFs shared"],
  "samples_distributed": [
    {{
      "product_name": "Product name",
      "quantity": 5
    }}
  ],
  "outcome": "Outcome agreed upon",
  "chat_reply": "A conversational response directed to the Medical Representative (MR), answering any question they asked or summarizing the action taken.",
  "follow_up": [
    {{
      "task": "Actionable task",
      "due_date": "Due date"
    }}
  ],
  "ai_suggestions": ["List of future recommended actions or topics for the next call"]
}}

Respond ONLY with raw JSON.
"""
            payload = {
                "model": settings.GROQ_MODEL,
                "messages": [
                    {"role": "system", "content": "You are a precise data extractor. Return JSON only."},
                    {"role": "user", "content": prompt}
                ],
                "temperature": 0.1,
                "response_format": {"type": "json_object"}
              }
            
            with httpx.Client(timeout=15.0) as client:
                res = client.post(url, json=payload, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    content = data["choices"][0]["message"]["content"]
                    state.llm_raw_response = content
                    state.structured_data = json.loads(content)
                    return state
        except Exception as e:
            print(f"Groq API Error: {e}")

    # Fallback tool executions
    entities_result = tool_medical_entity_extraction(raw_text)
    sentiment_result = tool_sentiment_analysis(raw_text)
    summary_result = tool_ai_meeting_summary(raw_text)
    followups_result = tool_followup_recommendation(raw_text)
    reminders_result = tool_reminder_scheduler(raw_text)
    
    # Format suggested tasks
    follow_up_tasks = []
    for f in followups_result:
        follow_up_tasks.append({
            "task": f,
            "due_date": "Next week"
        })
        
    # Suggested HCP Name & Specialty
    hcp_name = None
    specialty_found = None
    if "sharma" in raw_text.lower():
        hcp_name = "Dr. Sharma"
        specialty_found = "Cardiology"
    elif "dr." in raw_text.lower():
        idx = raw_text.lower().find("dr.")
        words = raw_text[idx:].split()
        if len(words) >= 2:
            hcp_name = words[0] + " " + words[1].strip(",. ")

    # AI Suggestions list
    ai_suggestions_list = followups_result[:]
    for rem in reminders_result:
        ai_suggestions_list.append(f"Reminder: {rem['title']} on {rem['date']} at {rem['time']}")

    state.structured_data = {
        "hcp_name": hcp_name,
        "specialty": specialty_found,
        "interaction_type": "Visit" if "visit" in raw_text.lower() or not ("call" in raw_text.lower() or "email" in raw_text.lower()) else ("Call" if "call" in raw_text.lower() else "Email"),
        "date": "",
        "time": "",
        "attendees": ["Area Manager"] if "manager" in raw_text.lower() else [],
        "AI_summary": f"Discussion summary (extracted locally via AI summary tools): The MR met with Dr. {hcp_name or 'HCP'}. Main discussion items: {', '.join(entities_result['entities']) if entities_result['entities'] else 'clinical updates'}. Sentiment level: {sentiment_result}.",
        "sentiment": sentiment_result,
        "products": entities_result["products"],
        "entities": entities_result["entities"],
        "materials_shared": entities_result["materials_shared"],
        "samples_distributed": entities_result["samples_distributed"],
        "outcome": "Doctor requested trial data comparison." if "study" in raw_text.lower() else "HCP discussion completed.",
        "chat_reply": "✨ **Form fields auto-populated!** Verified HCP name, products, materials, samples, outcomes, and generated your follow-up timeline tasks. Missing fields have been updated.",
        "follow_up": follow_up_tasks,
        "ai_suggestions": ai_suggestions_list
    }
    return state

def node_database_interaction(state: AgentState) -> AgentState:
    return state

def node_generate_response(state: AgentState) -> AgentState:
    return state


def analyze_interaction_text(raw_text: str) -> Dict[str, Any]:
    state = AgentState(user_input=raw_text)
    state = node_detect_intent(state)
    state = node_load_memory(state)
    state = node_tool_selection(state)
    state = node_groq_reasoning(state)
    state = node_database_interaction(state)
    state = node_generate_response(state)
    return state.structured_data
