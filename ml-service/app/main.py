from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes import forecast
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Sales Analytics ML Service",
    description="Machine Learning forecasting engine for the Sales Analytics Platform",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(forecast.router, prefix="/forecast", tags=["Forecasting"])

@app.get("/health")
def health():
    return {"status": "ok", "service": "ml-service"}
