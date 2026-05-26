from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Form
import logging
from dependencies import get_current_user
from services.gemini_client import get_gemini_multimodal_response

router = APIRouter()

@router.post("/chat/multimodal")
async def chat_multimodal_endpoint(
    bot_id: str = Form(...),
    file: UploadFile = File(...),
    user_input: str = Form(None),
    current_user: str = Depends(get_current_user)
):
    """
    Direct multimodal interaction (audio/video) with Gemini's native capabilities.
    """
    if not bot_id:
        raise HTTPException(status_code=400, detail="Bot ID is required")

    allowed_types = [
        "audio/wav", "audio/mpeg", "audio/mp3", "audio/aac", "audio/ogg", "audio/flac",
        "video/mp4", "video/mpeg", "video/mov", "video/avi", "video/x-flv", "video/mpg", "video/webm", "video/wmv", "video/3gpp"
    ]

    if file.content_type not in allowed_types:
        logging.warning(f"Unsupported content type: {file.content_type}")
        # Proceed anyway as Gemini is flexible, but log the warning

    try:
        # Read the file into memory
        content = await file.read()
        
        # Directly call Gemini's multimodal endpoint
        bot_response = await get_gemini_multimodal_response(
            content, 
            file.content_type, 
            user_input, 
            current_user, 
            bot_id
        )

        return {"text": bot_response}

    except Exception as e:
        logging.error(f"Error processing multimodal interaction: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process multimodal input: {e}")
