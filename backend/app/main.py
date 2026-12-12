from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (importing registers the tables on Base)
from .database import Base, SessionLocal, engine
from .routers import auth, records, zones
from .seed import seed


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed(db)
    yield


app = FastAPI(
    title="Route 53 Clone API",
    version="1.0.0",
    description="Mock Amazon Route 53 backend: hosted zones and DNS records persisted in SQLite.",
    lifespan=lifespan,
)

# The browser talks to the Next.js proxy, so CORS is only relevant when hitting the API directly.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(zones.router)
app.include_router(records.router)


@app.get("/api/health", tags=["Health"])
def health():
    return {"status": "ok"}
