"""REST API Server for Smart Datacenter Cooling System"""
from datetime import datetime, timezone
from typing import Optional
import logging

from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator

from src.ml_predictor import MLPredictor
from src.models import SensorReading, CoolingPrediction
from src.influxdb_client import InfluxDBClientWrapper


# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# Pydantic models for request/response validation
class SensorDataRequest(BaseModel):
    """Request model for sensor data ingestion"""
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
        """Validate region_id is one of the valid ROI zones"""
        valid_regions = ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D']
        if v not in valid_regions:
            raise ValueError(f'region_id must be one of: {", ".join(valid_regions)}')
        return v

    @field_validator('inlet_temperature', 'outlet_temperature', 'outside_temperature')
    @classmethod
    def validate_temperature(cls, v):
        """Validate temperature is within physical range"""
        if v is not None and (v < -50 or v > 100):
            raise ValueError('Temperature must be between -50°C and 100°C')
        return v

    @field_validator('humidity', 'outside_humidity')
    @classmethod
    def validate_humidity(cls, v):
        """Validate humidity is within valid range"""
        if v is not None and (v < 0 or v > 100):
            raise ValueError('Humidity must be between 0% and 100%')
        return v


class SensorDataResponse(BaseModel):
    """Response model for sensor data ingestion"""
    status: str
    message: str


class PredictCoolingRequest(BaseModel):
    """Request model for cooling prediction"""
    region_id: str
    inlet_temperature: float
    outlet_temperature: float
    humidity: float
    avg_power_consumption: float
    outside_temperature: float
    outside_humidity: float

    @field_validator('region_id')
    @classmethod
    def validate_region_id(cls, v):
        """Validate region_id is one of the valid ROI zones"""
        valid_regions = ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D']
        if v not in valid_regions:
            raise ValueError(f'region_id must be one of: {", ".join(valid_regions)}')
        return v

    @field_validator('inlet_temperature', 'outlet_temperature', 'outside_temperature')
    @classmethod
    def validate_temperature(cls, v):
        """Validate temperature is within physical range"""
        if v < -50 or v > 100:
            raise ValueError('Temperature must be between -50°C and 100°C')
        return v

    @field_validator('humidity', 'outside_humidity')
    @classmethod
    def validate_humidity(cls, v):
        """Validate humidity is within valid range"""
        if v < 0 or v > 100:
            raise ValueError('Humidity must be between 0% and 100%')
        return v


class PredictCoolingResponse(BaseModel):
    """Response model for cooling prediction"""
    region_id: str
    cooling_action: str
    prediction_confidence: float
    timestamp: str


# Create FastAPI application
app = FastAPI(
    title="Smart Datacenter Cooling API",
    description="REST API for intelligent datacenter cooling management",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global ML predictor instance (lazy loaded)
ml_predictor: Optional[MLPredictor] = None

# Global InfluxDB client instance (lazy loaded)
db_client: Optional[InfluxDBClientWrapper] = None


def get_db_client() -> InfluxDBClientWrapper:
    """Get or initialize the InfluxDB client"""
    global db_client
    if db_client is None:
        try:
            # TODO: Load these from configuration file
            db_client = InfluxDBClientWrapper(
                url="http://localhost:8086",
                token="my-super-secret-token",
                org="datacenter",
                bucket="cooling_data",
                retention_days=90
            )
            logger.info("InfluxDB client initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize InfluxDB client: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"Database not available: {str(e)}"
            )
    return db_client


def get_ml_predictor() -> MLPredictor:
    """Get or initialize the ML predictor"""
    global ml_predictor
    if ml_predictor is None:
        try:
            ml_predictor = MLPredictor(model_path='models/cooling_predictor.joblib')
            logger.info("ML predictor initialized successfully")
        except Exception as e:
            logger.error(f"Failed to initialize ML predictor: {e}")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=f"ML predictor not available: {str(e)}"
            )
    return ml_predictor


# Error handling middleware
@app.exception_handler(ValueError)
async def value_error_handler(request, exc):
    """Handle validation errors"""
    logger.warning(f"Validation error: {exc}")
    return JSONResponse(
        status_code=status.HTTP_400_BAD_REQUEST,
        content={
            "error": "validation_error",
            "message": str(exc),
            "details": []
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request, exc):
    """Handle general exceptions"""
    logger.error(f"Unexpected error: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "internal_error",
            "message": "An unexpected error occurred",
            "details": []
        }
    )


# API Endpoints
@app.post(
    "/api/sensor-data",
    response_model=SensorDataResponse,
    status_code=status.HTTP_201_CREATED
)
async def ingest_sensor_data(data: SensorDataRequest):
    """
    Ingest sensor data from edge devices.
    
    Accepts sensor readings with environmental metrics and validates
    required fields and value ranges. Returns HTTP 201 on success.
    
    Writes validated data to InfluxDB time-series database.
    """
    try:
        # Parse timestamp
        try:
            timestamp = datetime.fromisoformat(data.timestamp.replace('Z', '+00:00'))
        except ValueError:
            raise ValueError(f"Invalid timestamp format: {data.timestamp}")
        
        # Create SensorReading object
        reading = SensorReading(
            timestamp=timestamp,
            region_id=data.region_id,
            inlet_temperature=data.inlet_temperature,
            outlet_temperature=data.outlet_temperature,
            humidity=data.humidity,
            avg_power_consumption=data.avg_power_consumption,
            outside_temperature=data.outside_temperature,
            outside_humidity=data.outside_humidity
        )
        
        # Write to InfluxDB
        db = get_db_client()
        db.write_sensor_reading(reading)
        
        # Log the sensor data ingestion
        logger.info(
            f"Sensor data recorded - Region: {data.region_id}, "
            f"Inlet Temp: {data.inlet_temperature}°C, "
            f"Outlet Temp: {data.outlet_temperature}°C, "
            f"Humidity: {data.humidity}%, "
            f"Power: {data.avg_power_consumption}W"
        )
        
        return SensorDataResponse(
            status="success",
            message="Sensor data recorded"
        )
    
    except ValueError as e:
        # Re-raise validation errors
        raise
    
    except HTTPException:
        # Re-raise HTTP exceptions (like 503 for unavailable database)
        raise
    
    except Exception as e:
        logger.error(f"Error processing sensor data: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process sensor data: {str(e)}"
        )


@app.post(
    "/api/predict-cooling",
    response_model=PredictCoolingResponse,
    status_code=status.HTTP_200_OK
)
async def predict_cooling(request: PredictCoolingRequest):
    """
    Predict cooling action based on environmental data.
    
    Accepts current environmental conditions and returns the recommended
    cooling action (increase_cooling, decrease_cooling, or maintain_cooling)
    along with a confidence score.
    """
    try:
        # Get ML predictor
        predictor = get_ml_predictor()
        
        # Make prediction
        cooling_action, confidence = predictor.predict(
            inlet_temp=request.inlet_temperature,
            outlet_temp=request.outlet_temperature,
            humidity=request.humidity,
            power=request.avg_power_consumption,
            outside_temp=request.outside_temperature,
            outside_humidity=request.outside_humidity
        )
        
        # Create response
        response = PredictCoolingResponse(
            region_id=request.region_id,
            cooling_action=cooling_action,
            prediction_confidence=confidence,
            timestamp=datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z')
        )
        
        # Log the prediction
        logger.info(
            f"Prediction made - Region: {request.region_id}, "
            f"Action: {cooling_action}, "
            f"Confidence: {confidence:.2f}, "
            f"Input: inlet={request.inlet_temperature}°C, "
            f"outlet={request.outlet_temperature}°C, "
            f"humidity={request.humidity}%, "
            f"power={request.avg_power_consumption}W"
        )
        
        return response
    
    except HTTPException:
        # Re-raise HTTP exceptions (like 503 for unavailable predictor)
        raise
    
    except Exception as e:
        logger.error(f"Error making prediction: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to make prediction: {str(e)}"
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
