from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_assessments import router as assessments_router
from app.api.routes_auth import router as auth_router
from app.api.routes_benchmarks import router as benchmarks_router
from app.api.routes_fx import router as fx_router
from app.api.routes_ml import router as ml_router
from app.core.config import get_settings
from app.db.seed import seed_demo_data
from app.db.session import Base, SessionLocal, engine, ensure_schema_migrations


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    Base.metadata.create_all(bind=engine)
    ensure_schema_migrations(engine)
    db = SessionLocal()
    try:
        seed_demo_data(db)
    finally:
        db.close()
    yield


settings = get_settings()

app = FastAPI(
    title="Resora API",
    version="0.1.0",
    description="Sustainable MSME Finance and Resource-Efficiency Assessment Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response

app.include_router(auth_router)
app.include_router(assessments_router)
app.include_router(benchmarks_router)
app.include_router(fx_router)
app.include_router(ml_router)


@app.get("/healthz", tags=["health"])
def health_check() -> dict[str, str]:
    """Liveness probe returning basic service status without sensitive metadata."""
    return {"status": "ok", "service": "resora-api"}
