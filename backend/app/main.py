# backend/app/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.routers import ticker, analyze, portfolio      # ← added portfolio

settings = get_settings()

app = FastAPI(
    title="Market Analyst API",
    description="AI-powered market analysis engine",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(ticker.router)
app.include_router(analyze.router)
app.include_router(portfolio.router)                    # ← added this line

@app.get("/")
async def root():
    return {"status": "ok", "message": "Market Analyst API is running"}

@app.get("/health")
async def health():
    return {"status": "healthy"}