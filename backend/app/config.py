# backend/app/config.py

from pydantic_settings import BaseSettings
from functools import lru_cache

class Settings(BaseSettings):
    # API Keys
    finnhub_api_key: str
    fmp_api_key: str
    coingecko_api_key: str
    anthropic_api_key: str
    alpha_vantage_api_key: str = ""

    # Redis
    redis_url: str = "redis://localhost:6379"

    # App
    environment: str = "development"
    frontend_url: str = "http://localhost:3000"

    class Config:
        env_file = ".env"

@lru_cache()
def get_settings():
    return Settings()