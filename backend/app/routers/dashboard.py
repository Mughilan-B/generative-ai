from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Conversation, Document, Message, User, UserPreferences
from app.schemas.chat import PreferencesResponse, PreferencesUpdate
from app.schemas.document import DashboardStats

router = APIRouter(tags=["dashboard"])


@router.get("/api/dashboard/stats", response_model=DashboardStats)
def dashboard_stats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    conv_count = db.query(Conversation).filter(Conversation.user_id == user.id).count()
    msg_count = (
        db.query(Message)
        .join(Conversation)
        .filter(Conversation.user_id == user.id)
        .count()
    )
    doc_count = db.query(Document).filter(Document.user_id == user.id).count()

    recent = (
        db.query(Conversation)
        .filter(Conversation.user_id == user.id)
        .order_by(Conversation.updated_at.desc())
        .limit(5)
        .all()
    )

    return DashboardStats(
        total_conversations=conv_count,
        total_messages=msg_count,
        total_documents=doc_count,
        recent_conversations=[
            {"id": c.id, "title": c.title, "updated_at": c.updated_at.isoformat()}
            for c in recent
        ],
    )


settings_router = APIRouter(prefix="/api/settings", tags=["settings"])


@settings_router.get("/preferences", response_model=PreferencesResponse)
def get_preferences(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    prefs = db.query(UserPreferences).filter(UserPreferences.user_id == user.id).first()
    if not prefs:
        prefs = UserPreferences(user_id=user.id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)
    return prefs


@settings_router.put("/preferences", response_model=PreferencesResponse)
def update_preferences(
    body: PreferencesUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    prefs = db.query(UserPreferences).filter(UserPreferences.user_id == user.id).first()
    if not prefs:
        prefs = UserPreferences(user_id=user.id)
        db.add(prefs)
    prefs.display_name = body.display_name
    prefs.preferred_tone = body.preferred_tone
    prefs.memory_notes = body.memory_notes
    db.commit()
    db.refresh(prefs)
    return prefs
