# Technical Documentation: AI-First CRM HCP Module

## 1. Project Overview
This application is an AI-powered Customer Relationship Management (CRM) module designed for Healthcare Professionals (HCPs) and Medical Representatives (MRs). The core interface is a split-panel Log Interaction Screen allowing representatives to type naturally (or dictate voice notes) and automatically fill out a structured CRM interaction record on the left using LangGraph and Groq LLMs.

---

## 2. Complete System Architecture

```text
                    React + Redux
                           │
                           ▼
                Log HCP Interaction Screen
                           │
        ┌──────────────────┴─────────────────┐
        │                                    │
 Structured Form                      AI Chat Interface
        │                                    │
        └──────────────────┬─────────────────┘
                           │
                     FastAPI Backend
                           │
                     LangGraph Agent
                           │
        ┌──────────────────┼──────────────────────┐
        │                  │                      │
LLM (Groq Llama 3.3)   Tool Router         Conversation Memory
                           │
     ┌─────────────────────┼────────────────────────────┐
     │                     │                            │
 Log Interaction     Edit Interaction      Search HCP History
 Meeting Summary     Follow-up Tool         Entity Extraction
                           │
                           ▼
                      JSON Database
                           │
                           ▼
                     Response to Frontend
```

---

## 3. Database Schema Design (SQL Mapping)
While the local developer implementation utilizes a flat collections database (`db.json`) for ease of deployment, here is the relational database DDL layout design compatible with PostgreSQL / MySQL:

### Users Table
```sql
CREATE TABLE users (
    user_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL, -- Hashed PBKDF2 string
    role VARCHAR(100) DEFAULT 'Medical Representative'
);
```

### Healthcare Professionals (HCP) Table
```sql
CREATE TABLE hcps (
    hcp_id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    specialization VARCHAR(255) NOT NULL,
    hospital VARCHAR(255) NOT NULL,
    city VARCHAR(100) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255)
);
```

### Interactions Table
```sql
CREATE TABLE interactions (
    interaction_id VARCHAR(36) PRIMARY KEY,
    hcp_id VARCHAR(36) REFERENCES hcps(hcp_id),
    representative_id VARCHAR(36) REFERENCES users(user_id),
    interaction_type VARCHAR(50) CHECK (interaction_type IN ('Visit', 'Call', 'Email')),
    date DATE NOT NULL,
    time TIME,
    attendees JSONB, -- List of additional attendees
    discussion TEXT, -- Raw transcript / MR inputs
    AI_summary TEXT,
    sentiment VARCHAR(50), -- Positive, Neutral, Negative
    outcome TEXT,
    follow_up JSONB, -- Array of follow-up tasks
    ai_suggestions JSONB, -- Array of recommendations
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Materials Table
```sql
CREATE TABLE materials (
    material_id VARCHAR(36) PRIMARY KEY,
    interaction_id VARCHAR(36) REFERENCES interactions(interaction_id) ON DELETE CASCADE,
    material_name VARCHAR(255) NOT NULL,
    material_type VARCHAR(100) NOT NULL
);
```

### Samples Table
```sql
CREATE TABLE samples (
    sample_id VARCHAR(36) PRIMARY KEY,
    interaction_id VARCHAR(36) REFERENCES interactions(interaction_id) ON DELETE CASCADE,
    product_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL
);
```

---

## 4. LangGraph AI Agent & Mandatory Tools

The backend uses a simulated **LangGraph Node Workflow State Machine** ([graph.py](file:///d:/firefox/fullstack/backend/app/services/graph.py)) to process incoming conversation transcripts:
1. **Intent Detection Node**: Detects if notes represents a new visit log, edit request, or history search.
2. **Conversation Memory Node**: Loads context history.
3. **Tool Selection Node**: Activates the relevant AI tools.
4. **Groq Reasoning Node**: Executes LLM calls using the primary **llama-3.3-70b-versatile** model (after gemma2-9b-it deprecation).
5. **Database Node / Response Generator**: Saves records and structures final outputs.

### Five Mandatory Tools:
1. **Log Interaction (`tool_log_interaction`)**: Creates and saves new interaction records.
2. **Edit Interaction (`tool_edit_interaction`)**: Retrieves, updates, and saves previous records.
3. **Search History (`tool_search_interaction_history`)**: Fetches doctor interaction logs.
4. **AI Meeting Summary (`tool_ai_meeting_summary`)**: Generates structured, bulleted summaries.
5. **Follow-up Recommendation (`tool_followup_recommendation`)**: Suggests future action steps.

---

## 5. UI/UX & Synchronization Enhancements

### Sliding Drawer HCP Modal
The "+ Add Healthcare Professional" panel is implemented as a sliding drawer that slides out from the right (`animate-slide-left` overlay) with a blurry backdrop overlay. It sections inputs into "HCP Profile Info" and "Contact & Practice Location" for better usability.

### Separate State Synchronization Hooks
To prevent duplicate records and lost data when updating form states:
- Isolated the previously grouped multi-dependency `useEffect` in `LogInteraction.jsx` into three distinct state synchronizers (`form.materials`, `form.samples`, and `form.followUp`). This guarantees local changes are never overwritten by unrelated Redux store updates.

### Privacy & Sensitive Information Protection
- Set strict LLM prompt rules to prevent Social Security Numbers (SSN), clinical privacy details, or identifying numbers from entering AI summaries or suggested outcomes.
- Configured dynamic local draft statuses (`Secured & Saved locally (Unsubmitted)`) to clarify auto-save behavior.
