from collections.abc import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


def _build_engine():
    settings = get_settings()
    connect_args = (
        {"check_same_thread": False}
        if settings.database_url.startswith("sqlite")
        else {}
    )
    return create_engine(
        settings.database_url,
        connect_args=connect_args,
        pool_pre_ping=True,
    )


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def ensure_schema_migrations(target_engine) -> None:
    """Apply backward-compatible additive column migrations without dropping data."""
    inspector = inspect(target_engine)
    if "assessments" in inspector.get_table_names():
        cols = {c["name"] for c in inspector.get_columns("assessments")}
        if "cash_reserves_minor" not in cols:
            with target_engine.begin() as conn:
                conn.execute(
                    text(
                        "ALTER TABLE assessments ADD COLUMN cash_reserves_minor BIGINT NOT NULL DEFAULT 0"
                    )
                )


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

