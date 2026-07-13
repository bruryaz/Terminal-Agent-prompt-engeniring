import os
import subprocess
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from datetime import datetime
import httpx
from openai import OpenAI

load_dotenv()

app = FastAPI(title="Terminal Agent API")

# הוספת CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# פתרון בעיית SSL
http_client = httpx.Client(verify=False)
client = OpenAI(
    api_key=os.getenv("OPENAI_API_KEY"),
    http_client=http_client
)

with open("system-prompt.md", encoding="utf-8") as f:
    SYSTEM_PROMPT = f.read()

history = []

# מודלים
class InstructionRequest(BaseModel):
    instruction: str

class InstructionResponse(BaseModel):
    instruction: str
    command: str
    output: str
    summary: str
    timestamp: str

# Endpoints
@app.get("/")
def root():
    return {
        "message": "Terminal Agent API",
        "endpoints": {
            "POST /execute": "Execute terminal instruction",
            "GET /history": "Get execution history",
            "DELETE /history": "Clear history"
        }
    }

@app.post("/execute", response_model=InstructionResponse)
def execute_instruction(request: InstructionRequest):
    """
    מקבל הוראה בעברית ומבצע אותה בטרמינל
    """
    try:
        # קריאה ל-GPT לקבלת הפקודה
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": request.instruction}
            ]
        )
        command = response.choices[0].message.content.strip()
        
        # הרצת הפקודה
        try:
            output = subprocess.check_output(
                command, 
                shell=True, 
                stderr=subprocess.STDOUT, 
                text=True,
                timeout=30,
                encoding='utf-8',
                errors='replace'
            )
        except subprocess.CalledProcessError as e:
            output = f"❌ שגיאה בהרצת הפקודה:\n{e.output}"
        except subprocess.TimeoutExpired:
            output = "⏱️ הפקודה לקחה יותר מדי זמן (timeout 30s)"
        except Exception as e:
            output = f"❌ שגיאה: {str(e)}"
        
        # סיכום התוצאה
        summary_response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "system", "content": "סכם את הטקסט הבא בצורה תמציתית וברורה בעברית."},
                {"role": "user", "content": output}
            ]
        )
        summary = summary_response.choices[0].message.content.strip()
        
        # שמירת היסטוריה
        result = {
            "instruction": request.instruction,
            "command": command,
            "output": output,
            "summary": summary,
            "timestamp": datetime.now().isoformat()
        }
        
        history.append(result)
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/history")
def get_history():
    """
    מחזיר את ההיסטוריה של כל הפקודות שהורצו
    """
    return {
        "total": len(history),
        "history": history
    }

@app.delete("/history")
def clear_history():
    """
    מנקה את ההיסטוריה
    """
    history.clear()
    return {"message": "History cleared", "total": 0}

@app.get("/health")
def health_check():
    """
    בדיקת תקינות השרת
    """
    return {
        "status": "healthy",
        "openai_configured": bool(os.getenv("OPENAI_API_KEY")),
        "history_count": len(history)
    }

if __name__ == "__main__":
    import uvicorn
    print("🚀 Starting Terminal Agent API...")
    print("📖 API Documentation: http://127.0.0.1:8000/docs")
    uvicorn.run(app, host="127.0.0.1", port=8000)