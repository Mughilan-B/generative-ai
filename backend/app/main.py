from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, engine
from app.models import User, UserPreferences, Conversation, Message, Document  # noqa: F401
from app.middleware.error_handler import global_exception_handler
from app.routers import auth, chat, conversations, dashboard, documents
from app.services.rag_service import ensure_dirs

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_dirs()
    yield


app = FastAPI(title="Mughi AI", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(Exception, global_exception_handler)

app.include_router(auth.router)
app.include_router(conversations.router)
app.include_router(chat.router)
app.include_router(documents.router)
app.include_router(dashboard.router)
app.include_router(dashboard.settings_router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "Mughi AI"}
