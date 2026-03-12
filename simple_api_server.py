"""Simple API Server for Testing - No InfluxDB Required"""
from datetime import datetime
from typing import Optional
import logging
import random

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Pydantic models
class SensorDataRequest(BaseModel):
    timestamp: str
    region_id: str
    inlet_temperature: float
    outlet_temperature: float
    humidity: float
    avg_power_consumption: float
    outside_temperature: Optional[float] = None
    outside_humidity: Optional[float] = None

    @field_validator('region_id')
    @classmethod
    def validate_region_id(cls, v):
        valid_regions = ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D']
        if v not in valid_regions:
            raise ValueError(f'region_id must be one of: {", ".join(valid_regions)}')
        return v

class SensorDataResponse(BaseModel):
    status: str
    message: str

class PredictCoolingRequest(BaseModel):
    region_id: str
    inlet_temperature: float
    outlet_temperature: float
    humidity: float
    avg_power_consumption: float
    outside_temperature: float
    outside_humidity: float

class PredictCoolingResponse(BaseModel):
    action: str
    confidence: float

# Create FastAPI app
app = FastAPI(title="Simple Datacenter Cooling API", version="1.0.0")

# Add CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {"message": "Simple Datacenter Cooling API", "status": "running"}

@app.get("/docs")
async def docs():
    return {"message": "API Documentation available at /docs"}

@app.post("/api/sensor-data", response_model=SensorDataResponse)
async def ingest_sensor_data(data: SensorDataRequest):
    """Ingest sensor data (simplified - just logs the data)"""
    try:
        logger.info(f"Received sensor data for {data.region_id}: temp={data.inlet_temperature}°C, humidity={data.humidity}%")
        
        return SensorDataResponse(
            status="success",
            message=f"Sensor data received for {data.region_id}"
        )
    except Exception as e:
        logger.error(f"Error processing sensor data: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to process sensor data: {str(e)}")

@app.post("/api/predict-cooling", response_model=PredictCoolingResponse)
async def predict_cooling_action(data: PredictCoolingRequest):
    """Generate cooling prediction (simplified - random prediction)"""
    try:
        logger.info(f"Generating cooling prediction for {data.region_id}")
        
        # Simple logic for demo
        actions = ["increase_cooling", "decrease_cooling", "maintain_cooling"]
        
        # Basic logic based on temperature
        if data.inlet_temperature > 28:
            action = "increase_cooling"
            confidence = 0.85
        elif data.inlet_temperature < 22:
            action = "decrease_cooling"
            confidence = 0.80
        else:
            action = "maintain_cooling"
            confidence = 0.75
            
        return PredictCoolingResponse(
            action=action,
            confidence=confidence
        )
    except Exception as e:
        logger.error(f"Error generating prediction: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate prediction: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)