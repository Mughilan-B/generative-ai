from openai import OpenAI
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import Conversation, Message, UserPreferences

settings = get_settings()


def get_openai_client() -> OpenAI:
    return OpenAI(api_key=settings.openai_api_key)


def build_system_prompt(preferences: UserPreferences | None, summary: str) -> str:
    parts = [
        "You are Mughi AI, a premium intelligent assistant. Be concise, insightful, and professional.",
        "Format responses with markdown when helpful. Use code blocks for code.",
    ]
    if preferences:
        if preferences.display_name:
            parts.append(f"The user's name is {preferences.display_name}.")
        if preferences.preferred_tone:
            parts.append(f"Preferred tone: {preferences.preferred_tone}.")
        if preferences.memory_notes.strip():
            parts.append(f"Important user context:\n{preferences.memory_notes.strip()}")
    if summary.strip():
        parts.append(f"Conversation summary so far:\n{summary.strip()}")
    return "\n\n".join(parts)


def get_chat_messages(db: Session, conversation: Conversation, user_message: str) -> list[dict]:
    preferences = db.query(UserPreferences).filter(UserPreferences.user_id == conversation.user_id).first()
    system = build_system_prompt(preferences, conversation.summary)

    recent = (
        db.query(Message)
        .filter(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.desc())
        .limit(20)
        .all()
    )
    recent.reverse()

    messages = [{"role": "system", "content": system}]
    for msg in recent:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": user_message})
    return messages


def generate_title(content: str) -> str:
    title = content.strip().split("\n")[0][:60]
    return title or "New Chat"


def maybe_update_summary(db: Session, conversation: Conversation) -> None:
    count = db.query(Message).filter(Message.conversation_id == conversation.id).count()
    if count < 10 or count % 10 != 0:
        return
    if not settings.openai_api_key:
        return

    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation.id)
        .order_by(Message.created_at)
        .all()
    )
    transcript = "\n".join(f"{m.role}: {m.content[:500]}" for m in messages[-20:])
    client = get_openai_client()
    response = client.chat.completions.create(
        model=settings.openai_model,
        messages=[
            {
                "role": "system",
                "content": "Summarize this conversation in 2-3 sentences for future context.",
            },
            {"role": "user", "content": transcript},
        ],
        max_tokens=200,
    )
    conversation.summary = response.choices[0].message.content or conversation.summary
    db.commit()
