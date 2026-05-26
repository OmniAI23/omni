from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Form
from fastapi.responses import JSONResponse
import uuid
import logging
from dependencies import get_current_user
from services.gemini_client import get_gemini_voice_response

router = APIRouter()

@router.post("/chat/voice")
async def chat_voice_endpoint(
    bot_id: str = Form(...),
    file: UploadFile = File(...),
    current_user: str = Depends(get_current_user)
):
    """
    Direct voice interaction with Gemini 2.0 native audio capabilities.
    """
    if not bot_id:
        raise HTTPException(status_code=400, detail="Bot ID is required")

    try:
        # 1. Read the audio file into memory
        audio_content = await file.read()
        
        # 2. Directly call Gemini's multimodal endpoint
        bot_response = await get_gemini_voice_response(audio_content, current_user, bot_id)

        return {"text": bot_response}

    except Exception as e:
        logging.error(f"Error processing voice interaction: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process voice: {e}")
