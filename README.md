# Mughi AI

A production-level Generative AI SaaS platform with a premium dark glassmorphism UI, streaming chat, AI memory, and PDF document RAG.

![Mughi AI](https://img.shields.io/badge/Mughi-AI-violet?style=for-the-badge)

## Features

- **Premium AI Chat** — ChatGPT-style interface with SSE streaming, markdown, and syntax-highlighted code blocks
- **Authentication** — Email/password signup with JWT and bcrypt
- **Dashboard** — Dark glassmorphism UI with stats and quick actions
- **Chat History** — Save, rename, and delete conversations
- **AI Memory** — User preferences and rolling conversation summaries
- **PDF AI (RAG)** — Upload PDFs, extract text, ask questions via LangChain + Chroma
- **File Manager** — Document list with upload and delete
- **Responsive** — Mobile-friendly sidebar and layouts

## Tech Stack

| Layer | Stack |
|-------|-------|
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Framer Motion, Lucide |
| Backend | FastAPI, SQLAlchemy, OpenAI, LangChain, SQLite |
| Deploy | Docker Compose |

## Quick Start (Docker)

```bash
# 1. Clone and enter project
cd mughi-ai

# 2. Set your OpenAI API key
copy backend\.env.example backend\.env
# Edit backend\.env and set OPENAI_API_KEY

# 3. Run with Docker Compose
docker compose up --build
```

- **App:** http://localhost:5173
- **API:** http://localhost:8000
- **API Docs:** http://localhost:8000/docs

## Local Development

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
copy .env.example .env        # Set OPENAI_API_KEY
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend runs at http://localhost:5173 with API proxy to port 8000.

## Environment Variables

### Backend (`backend/.env`)

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | Your OpenAI API key |
| `JWT_SECRET` | Secret for JWT signing |
| `DATABASE_URL` | SQLite path (default: `sqlite:///./mughi.db`) |
| `CORS_ORIGINS` | Comma-separated allowed origins |
| `OPENAI_MODEL` | Model name (default: `gpt-4o-mini`) |

### Frontend (`frontend/.env`)

| Variable | Description |
|----------|-------------|
| `VITE_API_URL` | Backend URL (empty for dev proxy) |

## Project Structure

```
mughi-ai/
├── backend/          # FastAPI application
│   ├── app/
│   │   ├── routers/  # API endpoints
│   │   ├── services/ # Business logic
│   │   └── models/   # SQLAlchemy models
│   └── tests/
├── frontend/         # React application
│   └── src/
│       ├── components/
│       └── pages/
├── docker-compose.yml
└── ARCHITECTURE.md
```

## Running Tests

```bash
cd backend
pytest tests/ -v
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| GET | `/api/conversations` | List chats |
| POST | `/api/chat` | Stream chat (SSE) |
| POST | `/api/documents/upload` | Upload PDF |
| POST | `/api/documents/{id}/chat` | RAG Q&A |
| GET | `/api/dashboard/stats` | Dashboard stats |
| PUT | `/api/settings/preferences` | AI memory settings |

## License

MIT
