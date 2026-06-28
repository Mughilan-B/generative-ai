import json
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Document, User
from app.schemas.chat import DocumentChatRequest
from app.schemas.document import DocumentResponse
from app.services.chat_service import get_openai_client
from app.services.rag_service import (
    delete_vector_store,
    extract_text,
    index_document,
    query_document,
    save_upload,
    validate_file,
)

router = APIRouter(prefix="/api/documents", tags=["documents"])
settings = get_settings()


@router.get("", response_model=list[DocumentResponse])
def list_documents(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter(Document.user_id == user.id).order_by(Document.created_at.desc()).all()
    return docs


@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content = await file.read()
    original_name = file.filename or "document.pdf"

    try:
        validate_file(original_name, len(content))
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    stored_name, file_path = save_upload(content, original_name)
    ext = Path(original_name).suffix.lower()

    doc = Document(
        user_id=user.id,
        filename=stored_name,
        original_name=original_name,
        file_type=ext,
        file_size=len(content),
        status="processing",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    try:
        text, page_count = extract_text(file_path, ext)
        doc.page_count = page_count
        if settings.openai_api_key and text.strip():
            index_document(doc.id, text)
            doc.status = "ready"
        elif text.strip():
            doc.status = "ready"
        else:
            doc.status = "failed"
    except Exception:
        doc.status = "failed"

    db.commit()
    db.refresh(doc)
    return doc


@router.delete("/{document_id}", status_code=204)
def delete_document(
    document_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    file_path = Path(settings.upload_dir) / doc.filename
    if file_path.exists():
        file_path.unlink()
    delete_vector_store(doc.id)
    db.delete(doc)
    db.commit()


@router.post("/{document_id}/chat")
async def document_chat(
    document_id: int,
    body: DocumentChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    if doc.status != "ready":
        raise HTTPException(status_code=400, detail="Document is not ready for chat")

    if not settings.openai_api_key:
        raise HTTPException(status_code=503, detail="OpenAI API key not configured")

    try:
        context, _ = query_document(doc.id, body.question)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    client = get_openai_client()
    prompt = [
        {
            "role": "system",
            "content": (
                "You are Mughi AI document assistant. Answer questions using ONLY the provided document context. "
                "If the answer is not in the context, say so clearly. Use markdown formatting."
            ),
        },
        {
            "role": "user",
            "content": f"Document context:\n\n{context}\n\nQuestion: {body.question}",
        },
    ]

    async def event_generator():
        full = ""
        try:
            stream = client.chat.completions.create(
                model=settings.openai_model,
                messages=prompt,
                stream=True,
            )
            for chunk in stream:
                delta = chunk.choices[0].delta.content or ""
                if delta:
                    full += delta
                    yield f"data: {json.dumps({'content': delta})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception as e:
            yield f"data: {json.dumps({'error': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
