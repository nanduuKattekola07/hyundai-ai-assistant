"""RAG pipeline: PDF -> text -> chunks -> embeddings -> ChromaDB -> retrieval -> Gemini answer."""
import os, re
import fitz  # PyMuPDF
import chromadb
from google import genai
from google.genai import types
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
chroma = chromadb.PersistentClient(path="./chroma_db")
collection = chroma.get_or_create_collection("brochures", metadata={"hnsw:space": "cosine"})

EMBED_MODEL = "gemini-embedding-001"
CHAT_MODEL = "gemini-3.5-flash-lite"

KNOWN_MODELS = ["Alcazar", "Creta", "i20", "Aura", "Venue", "Verna", "Exter", "Tucson", "Grand i10 Nios", "Ioniq 5"]


def detect_models(text: str) -> list[str]:
    t = text.lower()
    return [m for m in KNOWN_MODELS if m.lower() in t]


def embed(texts: list[str], task: str) -> list[list[float]]:
    out = []
    for i in range(0, len(texts), 50):
        res = client.models.embed_content(
            model=EMBED_MODEL, contents=texts[i:i + 50],
            config=types.EmbedContentConfig(task_type=task, output_dimensionality=768))
        out += [e.values for e in res.embeddings]
    return out


def chunk_text(text: str, size=1000, overlap=150) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    chunks, i = [], 0
    while i < len(text):
        chunks.append(text[i:i + size])
        i += size - overlap
    return [c for c in chunks if len(c) > 40]


def index_pdf(path: str, doc_id: int, user_id: int, filename: str, model: str) -> int:
    pdf = fitz.open(path)
    texts, metas, ids = [], [], []
    for pno, page in enumerate(pdf, start=1):
        for j, c in enumerate(chunk_text(page.get_text())):
            texts.append(c)
            metas.append({"doc_id": doc_id, "user_id": user_id, "file": filename, "model": model, "page": pno})
            ids.append(f"{doc_id}-{pno}-{j}")
    if not texts:
        raise ValueError("No readable text found (scanned image PDF?).")
    collection.add(ids=ids, documents=texts, metadatas=metas, embeddings=embed(texts, "RETRIEVAL_DOCUMENT"))
    return len(texts)


def delete_doc(doc_id: int):
    collection.delete(where={"doc_id": doc_id})


def retrieve(question: str, user_id: int, k=6) -> list[dict]:
    qvec = embed([question], "RETRIEVAL_QUERY")[0]
    models = detect_models(question)
    searches = [{"user_id": user_id, "model": m} for m in models] or [{"user_id": user_id}]
    hits, seen = [], set()
    for flt in searches:  # one search per mentioned car, so comparisons get both cars
        where = {"$and": [{k_: v} for k_, v in flt.items()]} if len(flt) > 1 else flt
        res = collection.query(query_embeddings=[qvec], n_results=k, where=where)
        for d, m, dist in zip(res["documents"][0], res["metadatas"][0], res["distances"][0]):
            key = (m["file"], m["page"], d[:50])
            if key not in seen:
                seen.add(key)
                hits.append({"text": d, "file": m["file"], "page": m["page"], "model": m["model"], "score": round(1 - dist, 3)})
    return hits


SYSTEM = """You are a Hyundai automotive consultant for a dealership.
RULES:
1. Answer ONLY using the brochure excerpts in CONTEXT. Never invent specifications, prices or features.
2. If the context does not contain the answer, say clearly: "The uploaded brochures do not provide this information." You may say what IS available.
3. Be structured: short headings and bullet points. For comparisons ALWAYS use a Markdown table (columns = vehicles/variants, rows = engine, performance, safety, comfort, technology).
4. For recommendations, explain which customer need each suggestion meets, using brochure facts only.
5. Cite sources inline like [Alcazar.pdf, p.4]. If a value is missing for one vehicle write "Not stated in brochure"."""


def answer(question: str, history: list[dict], user_id: int) -> dict:
    hits = retrieve(question, user_id)
    if not hits:
        return {"answer": "No brochures have been indexed yet. Please upload Hyundai brochures in the Documents tab first.", "sources": []}
    context = "\n\n".join(f"[{h['file']}, p.{h['page']}] {h['text']}" for h in hits)
    contents = []
    for m in history[-6:]:
        contents.append(types.Content(role="user" if m["role"] == "user" else "model", parts=[types.Part(text=m["content"])]))
    contents.append(types.Content(role="user", parts=[types.Part(text=f"CONTEXT:\n{context}\n\nQUESTION: {question}")]))
    res = client.models.generate_content(
        model=CHAT_MODEL, contents=contents,
        config=types.GenerateContentConfig(system_instruction=SYSTEM, temperature=0.2))
    srcs = {(h["file"], h["page"]): {"file": h["file"], "page": h["page"], "model": h["model"], "snippet": h["text"][:160]} for h in hits}
    return {"answer": res.text, "sources": list(srcs.values())}
