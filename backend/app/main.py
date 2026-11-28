from fastapi import FastAPI

app = FastAPI(
    title="Resora API",
    version="0.1.0",
    description="Sustainable MSME Finance and Resource-Efficiency Assessment Platform",
)


@app.get("/healthz", tags=["health"])
def health_check() -> dict[str, str]:
    """Liveness probe returning basic service status without sensitive metadata."""
    return {"status": "ok", "service": "resora-api"}

