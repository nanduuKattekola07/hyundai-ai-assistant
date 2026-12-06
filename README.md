# 🚗 Hyundai AI Assistant (RAG)

An AI automotive consultant that answers questions from uploaded Hyundai PDF brochures: feature lists, variant and model comparisons (tables), recommendations, and source references. If the brochures don't contain an answer, it says so.

## Tech stack
| Part | Tech |
|---|---|
| Frontend | React (Vite) + Tailwind CSS |
| Backend | Python + FastAPI |
| Database | PostgreSQL (SQLite for local dev) via SQLAlchemy |
| Auth | JWT + bcrypt |
| PDF parsing | PyMuPDF |
| Embeddings | Gemini `gemini-embedding-001` |
| Vector DB | ChromaDB |
| LLM | Gemini `gemini-3.5-flash-lite` |

## How RAG works here
1. Upload PDF → PyMuPDF extracts text page by page.
2. Text is split into ~1000-character overlapping chunks (page number kept).
3. Chunks are embedded and stored in ChromaDB with metadata (file, model, page, user).
4. A question is embedded → top matching chunks are retrieved (separately for each car named in the question, so comparisons get both cars).
5. Gemini answers **only** from those chunks, with tables and `[file, p.X]` citations.

## Run locally
**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate          # Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # Mac/Linux: cp .env.example .env  -> then add GEMINI_API_KEY
uvicorn app.main:app --reload
```
API runs at http://localhost:8000 (docs at /docs).

**Frontend** (new terminal)
```bash
cd frontend
npm install
copy .env.example .env         # Mac/Linux: cp .env.example .env
npm run dev
```
Open http://localhost:5173 → Register → Documents tab → upload brochures → Chat.

## Deploy
**Backend → Render** (Web Service)
- Root directory: `backend`
- Build: `pip install -r requirements.txt`
- Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- Env vars: `GEMINI_API_KEY`, `SECRET_KEY`, `DATABASE_URL` (Render PostgreSQL Internal URL), `FRONTEND_URL` (your Vercel URL)
- Note: on Render's free plan the disk is wiped on redeploy/sleep, so ChromaDB data is lost. Re-upload brochures after a restart, or add a Render Disk mounted at `/opt/render/project/src/backend`.

**Frontend → Vercel**
- Root directory: `frontend`, framework: Vite
- Env var: `VITE_API_URL` = your Render URL (no trailing slash)

## API
`POST /auth/register`, `POST /auth/login`, `GET/POST /documents`, `DELETE /documents/{id}`, `POST /chat`

## Limitations
- Scanned (image-only) PDFs have no extractable text and are rejected with an error.
- Answers are only as complete as the uploaded brochures.
