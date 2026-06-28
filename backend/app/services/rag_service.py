import os
import uuid
from pathlib import Path

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.vectorstores import Chroma
from langchain_openai import OpenAIEmbeddings
from pypdf import PdfReader

from app.config import get_settings

settings = get_settings()
ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md"}


def ensure_dirs() -> None:
    Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
    Path(settings.chroma_dir).mkdir(parents=True, exist_ok=True)


def validate_file(filename: str, size: int) -> None:
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"File type {ext} not allowed. Use PDF, TXT, or MD.")
    if size > settings.max_upload_bytes:
        raise ValueError(f"File exceeds {settings.max_upload_size_mb}MB limit.")


def save_upload(content: bytes, original_name: str) -> tuple[str, str]:
    ensure_dirs()
    ext = Path(original_name).suffix.lower()
    stored_name = f"{uuid.uuid4().hex}{ext}"
    path = Path(settings.upload_dir) / stored_name
    path.write_bytes(content)
    return stored_name, str(path)


def extract_text(file_path: str, file_type: str) -> tuple[str, int]:
    if file_type == ".pdf":
        reader = PdfReader(file_path)
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n\n".join(pages).strip(), len(reader.pages)
    text = Path(file_path).read_text(encoding="utf-8", errors="ignore")
    return text.strip(), 1


def get_embeddings() -> OpenAIEmbeddings:
    return OpenAIEmbeddings(
        model=settings.embedding_model,
        openai_api_key=settings.openai_api_key,
    )


def index_document(document_id: int, text: str) -> None:
    if not text.strip():
        raise ValueError("No text could be extracted from the document.")

    splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=200)
    chunks = splitter.split_text(text)
    collection_name = f"doc_{document_id}"

    persist_dir = os.path.join(settings.chroma_dir, collection_name)
    if os.path.exists(persist_dir):
        import shutil
        shutil.rmtree(persist_dir)

    Chroma.from_texts(
        texts=chunks,
        embedding=get_embeddings(),
        collection_name=collection_name,
        persist_directory=persist_dir,
    )


def query_document(document_id: int, question: str, k: int = 4) -> tuple[str, list[str]]:
    collection_name = f"doc_{document_id}"
    persist_dir = os.path.join(settings.chroma_dir, collection_name)

    if not os.path.exists(persist_dir):
        raise ValueError("Document has not been indexed yet.")

    vectorstore = Chroma(
        collection_name=collection_name,
        embedding_function=get_embeddings(),
        persist_directory=persist_dir,
    )
    docs = vectorstore.similarity_search(question, k=k)
    context = "\n\n---\n\n".join(d.page_content for d in docs)
    sources = [d.page_content[:200] + "..." for d in docs]
    return context, sources


def delete_vector_store(document_id: int) -> None:
    persist_dir = os.path.join(settings.chroma_dir, f"doc_{document_id}")
    if os.path.exists(persist_dir):
        import shutil
        shutil.rmtree(persist_dir)
