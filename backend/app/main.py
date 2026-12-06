import os, shutil, uuid
from fastapi import FastAPI, Depends, HTTPException, UploadFile, File, Form, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.orm import Session
from . import rag
from .auth import hash_password, verify_password, make_token, current_user
from .database import Base, engine, get_db, SessionLocal, User, Document

Base.metadata.create_all(engine)
os.makedirs("uploads", exist_ok=True)

app = FastAPI(title="Hyundai AI Assistant")
origins = [o.strip() for o in os.getenv("FRONTEND_URL", "http://localhost:5173").split(",")]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])


class Creds(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=72)


class ChatIn(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    history: list[dict] = []


@app.get("/")
def health():
    return {"status": "ok"}


@app.post("/auth/register")
def register(c: Creds, db: Session = Depends(get_db)):
    email = c.email.lower()
    if db.query(User).filter_by(email=email).first():
        raise HTTPException(400, "Email already registered")
    u = User(email=email, password_hash=hash_password(c.password))
    db.add(u); db.commit(); db.refresh(u)
    return {"token": make_token(u.id), "email": u.email}


@app.post("/auth/login")
def login(c: Creds, db: Session = Depends(get_db)):
    u = db.query(User).filter_by(email=c.email.lower()).first()
    if not u or not verify_password(c.password, u.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": make_token(u.id), "email": u.email}


def doc_json(d: Document):
    return {"id": d.id, "filename": d.filename, "vehicle_model": d.vehicle_model, "uploaded_at": d.uploaded_at.isoformat(),
            "status": d.status, "error": d.error, "chunks": d.chunks}


def process(doc_id: int, path: str):
    db = SessionLocal()
    d = db.get(Document, doc_id)
    try:
        d.chunks = rag.index_pdf(path, d.id, d.user_id, d.filename, d.vehicle_model)
        d.status = "ready"
    except Exception as e:
        d.status, d.error = "failed", str(e)[:400]
    db.commit(); db.close()


@app.get("/documents")
def list_docs(user: User = Depends(current_user), db: Session = Depends(get_db)):
    docs = db.query(Document).filter_by(user_id=user.id).order_by(Document.uploaded_at.desc()).all()
    return [doc_json(d) for d in docs]


@app.post("/documents")
def upload(bg: BackgroundTasks, file: UploadFile = File(...), vehicle_model: str = Form(""),
           user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are allowed")
    model = vehicle_model.strip() or (rag.detect_models(file.filename) or ["Unknown"])[0]
    path = f"uploads/{uuid.uuid4().hex}.pdf"
    with open(path, "wb") as f:
        shutil.copyfileobj(file.file, f)
    d = Document(user_id=user.id, filename=file.filename, vehicle_model=model)
    db.add(d); db.commit(); db.refresh(d)
    bg.add_task(process, d.id, path)
    return doc_json(d)


@app.delete("/documents/{doc_id}")
def delete(doc_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    d = db.query(Document).filter_by(id=doc_id, user_id=user.id).first()
    if not d:
        raise HTTPException(404, "Not found")
    try:
        rag.delete_doc(doc_id)
    except Exception:
        pass
    db.delete(d); db.commit()
    return {"deleted": doc_id}


@app.post("/chat")
def chat(body: ChatIn, user: User = Depends(current_user)):
    try:
        return rag.answer(body.question, body.history, user.id)
    except Exception as e:
        raise HTTPException(500, f"AI error: {str(e)[:300]}")
