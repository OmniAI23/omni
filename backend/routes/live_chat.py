from fastapi import APIRouter, WebSocket, WebSocketDisconnect, HTTPException
import logging
import json
import base64
import asyncio
from services.gemini_client import client, MODEL_NAME
from supabase import Client

router = APIRouter()

@router.websocket("/ws/live-chat")
async def live_chat_websocket(websocket: WebSocket, bot_id: str):
    """
    WebSocket endpoint for real-time (live) multimodal interaction with Gemini.
    Supports Audio, Video (frames), and Text.
    """
    await websocket.accept()
    logging.info(f"Live WebSocket connection accepted for bot: {bot_id}")

    # 1. Fetch Bot Details for Context/System Instructions
    supabase: Client = websocket.app.state.supabase
    bot_name = "AI Assistant"
    system_instruction = "You are a helpful AI assistant."
    
    try:
        res = supabase.table("bots").select("name, description").eq("id", bot_id).execute()
        if res.data:
            bot_name = res.data[0].get("name", bot_name)
            desc = res.data[0].get("description", "")
            system_instruction = f"You are {bot_name}. {desc}. You are in a live multimodal session. You can see and hear the user. Respond naturally and concisely."
    except Exception as e:
        logging.error(f"Error fetching bot details: {e}")

    try:
        # 2. Connect to Gemini's Live API
        # Configuration includes system instructions and preferred modalities
        async with client.models.live.connect(
            model=MODEL_NAME, 
            config={
                'system_instruction': system_instruction,
                'generation_config': {
                    'response_modalities': ['AUDIO', 'TEXT']
                }
            }
        ) as session:
            
            # --- Bi-directional Loop ---
            
            async def receive_from_gemini():
                try:
                    async for message in session.receive():
                        # The SDK handles the protocol details
                        if message.server_content:
                            text = ""
                            audio_b64 = None
                            
                            # Model turn contains the actual response
                            if message.server_content.model_turn:
                                for part in message.server_content.model_turn.parts:
                                    if part.text:
                                        text += part.text
                                    if part.inline_data:
                                        # Convert bytes to base64 for the frontend
                                        audio_b64 = base64.b64encode(part.inline_data.data).decode('utf-8')
                            
                            if text or audio_b64:
                                await websocket.send_json({
                                    "text": text,
                                    "audio": audio_b64
                                })
                        
                        # Handle other message types if needed (e.g., tool calls)
                        if message.tool_call:
                            logging.info(f"Model requested tool call: {message.tool_call}")

                except Exception as e:
                    logging.error(f"Error receiving from Gemini Live: {e}")

            async def receive_from_client():
                try:
                    while True:
                        # Receive message from frontend (bytes for audio, text for others)
                        message = await websocket.receive()
                        
                        if "bytes" in message:
                            # Audio chunks from the client
                            # In Live API, we send these as part of the stream
                            await session.send(input={
                                'parts': [{
                                    'inline_data': {
                                        'data': message["bytes"],
                                        'mime_type': 'audio/webm' # Or the actual mime type
                                    }
                                }]
                            }, end_of_turn=False)
                        
                        elif "text" in message:
                            data = json.loads(message["text"])
                            
                            if "text" in data:
                                # User typed a message
                                await session.send(input=data["text"], end_of_turn=True)
                            
                            if "realtime_input" in data:
                                # Video frames or other multimodal input
                                ri = data["realtime_input"]
                                media_chunks = ri.get("media_chunks", [])
                                for chunk in media_chunks:
                                    mime_type = chunk.get("mime_type")
                                    data_b64 = chunk.get("data")
                                    if mime_type and data_b64:
                                        # Send image frame to Gemini
                                        await session.send(input={
                                            'parts': [{
                                                'inline_data': {
                                                    'data': base64.b64decode(data_b64),
                                                    'mime_type': mime_type
                                                }
                                            }]
                                        }, end_of_turn=False)

                except WebSocketDisconnect:
                    logging.info("Frontend disconnected from WebSocket")
                    raise
                except Exception as e:
                    logging.error(f"Error receiving from Client: {e}")

            # Run both listeners concurrently
            await asyncio.gather(receive_from_gemini(), receive_from_client())

    except WebSocketDisconnect:
        logging.info("WebSocket session ended normally")
    except Exception as e:
        logging.error(f"Critical WebSocket error in live session: {e}")
        if websocket.client_state.name != "DISCONNECTED":
            try:
                await websocket.close(code=1011)
            except:
                pass
