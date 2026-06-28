# Mughi AI — Architecture

## System Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                         Mughi AI Platform                             │
├──────────────────────────────────────────────────────────────────────┤
│  Frontend (React + Vite + TypeScript)                                │
│  • Premium dark glassmorphism UI                                     │
│  • ChatGPT-style chat with SSE streaming                             │
│  • Dashboard · Documents · Settings                                  │
├────────────────────────── REST + SSE ────────────────────────────────┤
│  Backend (FastAPI)                                                   │
│  • JWT auth · Chat streaming · AI memory · LangChain RAG             │
├──────────────────────────────────────────────────────────────────────┤
│  SQLite  │  OpenAI API  │  LangChain  │  Chroma  │  uploads/        │
└──────────────────────────────────────────────────────────────────────┘
```

## Modules

| Module | Responsibility |
|--------|----------------|
| `auth` | Register, login, JWT, bcrypt |
| `conversations` | CRUD, rename, delete |
| `chat` | SSE streaming, message persistence |
| `memory` | User preferences, conversation summaries |
| `documents` | Upload, list, delete, RAG Q&A |
| `dashboard` | Usage stats |

## AI Memory

1. **User preferences** stored in `user_preferences` (tone, name, notes)
2. **Conversation summary** updated after every 10 messages
3. Context sent to model: preferences + summary + last 20 messages

## RAG Pipeline

1. Upload PDF → extract text (pypdf)
2. LangChain `RecursiveCharacterTextSplitter`
3. OpenAI embeddings → Chroma vector store (per document)
4. Query → retrieve top-k chunks → answer with context

## Security

- JWT bearer tokens
- bcrypt password hashing
- User-scoped data on all endpoints
- File type validation, 10MB max upload
