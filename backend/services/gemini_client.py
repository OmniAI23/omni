# services/gemini_client.py
from services.embedding_client import get_embeddings
from services.pinecone_client import query_similar_documents
from services.prompt_builder import build_prompt
import os
import logging
from google import genai
from google.genai import types
from contextlib import asynccontextmanager

# Configure logging
logging.basicConfig(level=logging.INFO)

# Set the model name to the requested gemini-live-2.5-flash-native-audio
MODEL_NAME = os.getenv("GEMINI_MODEL_NAME", "gemini-live-2.5-flash-native-audio")

# Initialize the GenAI client specifically for Vertex AI
# To use Vertex AI, we provide vertexai=True, plus project and location.
client = genai.Client(
    vertexai=True,
    project=os.getenv("GCP_PROJECT_ID"),
    location=os.getenv("GCP_LOCATION")
)

async def get_gemini_response_streaming_rag(user_input: str, user_id: str, bot_id: str):
    logging.info(f"Received chat query: {user_input} for bot_id: {bot_id}")

    # Step 1: Get embedding for the user input
    embeddings = await get_embeddings([user_input])
    query_embedding = embeddings[0]

    # Step 2: Query Pinecone for similar documents
    top_chunks = query_similar_documents(query_embedding, bot_id)

    logging.info(f"Retrieved {len(top_chunks)} chunks from Pinecone.")

    context_texts = [chunk['metadata']['text'] for chunk in top_chunks if 'metadata' in chunk and 'text' in chunk['metadata']]

    # Step 3: Build the prompt for the language model
    prompt = build_prompt(user_input, context_texts)

    logging.info(f"Prompt sent to Gemini ({MODEL_NAME}):\n{prompt}")

    # Step 4: Get streaming response from Gemini using the new SDK
    try:
        response = client.models.generate_content_stream(
            model=MODEL_NAME,
            contents=prompt,
        )

        for chunk in response:
            yield chunk.text or ""
    except Exception as e:
        logging.error(f"Error calling Gemini: {e}")
        yield f"Error: {str(e)}"

async def get_gemini_multimodal_response(file_bytes: bytes, mime_type: str, user_input: str, user_id: str, bot_id: str):
    """
    Handles multimodal input (audio/video) by sending files directly to Gemini.
    """
    logging.info(f"Received multimodal query ({mime_type}) for bot_id: {bot_id}")

    try:
        prompt_text = user_input or "Please analyze this file and provide a detailed summary or answer based on its content."
        
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=[
                types.Part.from_bytes(data=file_bytes, mime_type=mime_type),
                prompt_text
            ]
        )
        return response.text
    except Exception as e:
        logging.error(f"Error calling Gemini Multimodal: {e}")
        return f"Error: {str(e)}"

async def get_gemini_voice_response(audio_bytes: bytes, user_id: str, bot_id: str):
    return await get_gemini_multimodal_response(audio_bytes, "audio/wav", "Please answer the user's request based on the audio provided.", user_id, bot_id)

@asynccontextmanager
async def gemini_live_session():
    """
    Context manager for a Gemini Live session.
    """
    async with client.models.live.connect(model=MODEL_NAME, config={'generation_config': {'response_modalities': ['AUDIO']}}) as session:
        yield session
