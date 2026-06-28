from datetime import datetime

from pydantic import BaseModel


class DocumentResponse(BaseModel):
    id: int
    original_name: str
    file_type: str
    file_size: int
    page_count: int
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class DashboardStats(BaseModel):
    total_conversations: int
    total_messages: int
    total_documents: int
    recent_conversations: list[dict]
