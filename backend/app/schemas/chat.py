from datetime import datetime

from pydantic import BaseModel, Field


class ConversationCreate(BaseModel):
    title: str = "New Chat"


class ConversationUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=255)


class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime

    class Config:
        from_attributes = True


class ConversationResponse(BaseModel):
    id: int
    title: str
    summary: str
    created_at: datetime
    updated_at: datetime
    message_count: int = 0

    class Config:
        from_attributes = True


class ConversationDetailResponse(ConversationResponse):
    messages: list[MessageResponse] = []


class ChatRequest(BaseModel):
    conversation_id: int
    content: str = Field(min_length=1)


class DocumentChatRequest(BaseModel):
    question: str = Field(min_length=1)


class PreferencesUpdate(BaseModel):
    display_name: str = ""
    preferred_tone: str = "helpful"
    memory_notes: str = ""


class PreferencesResponse(BaseModel):
    display_name: str
    preferred_tone: str
    memory_notes: str

    class Config:
        from_attributes = True
