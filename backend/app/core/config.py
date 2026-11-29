from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_name: str = "Resora API"
    jwt_secret_key: str = Field(
        default="dev-only-insecure-fallback-change-in-env-32chars",
        min_length=16,
    )
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 60
    database_url: str = "sqlite:///./resora_dev.db"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if (
        settings.app_env.lower() == "production"
        and "change-in-env" in settings.jwt_secret_key
    ):
        raise RuntimeError("JWT_SECRET_KEY must be set in production")
    return settings

