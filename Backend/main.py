import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, StringConstraints
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from database import Base, Message, Thread, mysql_engine, utc_now
from gemini import generate


@asynccontextmanager
async def lifespan(app):
    load_dotenv(Path(__file__).with_name(".env"), interpolate=False)
    for name in ("MYSQL_PASSWORD", "GEMINI_API_KEY"):
        if not os.getenv(name, "").strip():
            raise RuntimeError(f"Set {name} in Backend/.env before starting SnehGPT.")
    engine = mysql_engine()
    try:
        Base.metadata.create_all(engine)
        app.state.engine = engine
        yield
    finally:
        engine.dispose()


app = FastAPI(title="SnehGPT", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[f"http://{host}:{port}" for host in ("localhost", "127.0.0.1") for port in (5173, 4173)],
    allow_methods=["GET", "POST", "DELETE"], allow_headers=["Content-Type"],
)


class Chat(BaseModel):
    threadId: Annotated[str, StringConstraints(pattern=r"^[a-zA-Z0-9_-]{1,36}$")]
    message: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=32000)]


def error(request, status, text):
    # The original React client reads reply even for non-2xx responses.
    body = {"error": text}
    if request.url.path == "/api/chat":
        body["reply"] = text
    return JSONResponse(body, status_code=status)


@app.exception_handler(HTTPException)
async def api_error(request: Request, exc):
    return error(request, exc.status_code, exc.detail)


@app.exception_handler(RequestValidationError)
async def invalid_input(request: Request, exc):
    return error(request, 400, "Provide a thread ID and a message of 1 to 32,000 characters.")


@app.exception_handler(SQLAlchemyError)
async def database_error(request: Request, exc):
    return error(request, 503, "Database unavailable. Check MySQL and try again.")


@app.get("/api/thread")
def threads():
    with Session(app.state.engine) as db:
        rows = db.scalars(select(Thread).order_by(Thread.updated.desc()))
        return [{"threadId": t.id, "title": t.title, "createdAt": t.created.isoformat() + "Z",
                 "updatedAt": t.updated.isoformat() + "Z"} for t in rows]


def required_thread(db, thread_id):
    thread = db.get(Thread, thread_id)
    if thread is None:
        raise HTTPException(404, "Thread not found")
    return thread


@app.get("/api/thread/{thread_id}")
def messages(thread_id: str):
    with Session(app.state.engine) as db:
        required_thread(db, thread_id)
        rows = db.scalars(select(Message).where(Message.thread_id == thread_id).order_by(Message.id))
        return [{"role": m.role, "content": m.content, "timestamp": m.timestamp.isoformat() + "Z"}
                for m in rows]


@app.delete("/api/thread/{thread_id}")
def delete_thread(thread_id: str):
    with Session(app.state.engine) as db, db.begin():
        db.delete(required_thread(db, thread_id))
    return {"success": "Thread deleted successfully"}


@app.post("/api/chat")
def chat(data: Chat):
    tid = data.threadId
    # Release the connection while waiting for Gemini.
    with Session(app.state.engine) as db:
        previous = db.scalar(select(Thread.updated).where(Thread.id == tid))
        recent = db.scalars(select(Message).where(Message.thread_id == tid)
                            .order_by(Message.id.desc()).limit(20)).all()
        history = [(m.role, m.content) for m in reversed(recent)]
    reply = generate(history, data.message)
    conflict = "This chat changed while Gemini was responding. Reload and retry."
    try:
        with Session(app.state.engine) as db, db.begin():
            thread = db.get(Thread, tid, with_for_update=True)
            if (thread.updated if thread else None) != previous:
                raise HTTPException(409, conflict)
            if thread is None:
                thread = Thread(id=tid, title=data.message[:255])
                db.add(thread)
            thread.updated = utc_now()
            db.flush()
            db.add_all([Message(thread_id=tid, role="user", content=data.message),
                        Message(thread_id=tid, role="assistant", content=reply)])
    except IntegrityError:
        raise HTTPException(409, conflict) from None
    return {"reply": reply}
