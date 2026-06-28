import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Conversation, Message, User
from app.schemas.chat import ChatRequest
from app.services.chat_service import generate_title, get_chat_messages, get_openai_client, maybe_update_summary

router = APIRouter(prefix="/api/chat", tags=["chat"])
settings = get_settings()


@router.post("")
async def chat_stream(
    body: ChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == body.conversation_id, Conversation.user_id == user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    if not settings.openai_api_key:
        raise HTTPException(status_code=503, detail="OpenAI API key not configured")

    user_msg = Message(conversation_id=conv.id, role="user", content=body.content)
    db.add(user_msg)
    conv.updated_at = datetime.now(timezone.utc)
    if conv.title == "New Chat":
        conv.title = generate_title(body.content)
    db.commit()

    messages = get_chat_messages(db, conv, body.content)
    client = get_openai_client()

    async def event_generator():
        full_response = ""
        try:
            stream = client.chat.completions.create(
                model=settings.openai_model,
                messages=messages,
                stream=True,
            )
            for chunk in stream:
                delta = chunk.choices[0].delta.content or ""
                if delta:
                    full_response += delta
                    yield f"data: {json.dumps({'content': delta})}\n\n"

            assistant_msg = Message(conversation_id=conv.id, role="assistant", content=full_response)
            db.add(assistant_msg)
            conv.updated_at = datetime.now(timezone.utc)
            db.commit()
            maybe_update_summary(db, conv)
            yield f"data: {json.dumps({'done': True, 'title': conv.title})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
