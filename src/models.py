"""Data models for Smart Data Center Cooling System"""
from dataclasses import dataclass
from datetime import datetime
from typing import Dict, List, Optional


@dataclass
class SensorReading:
    """Represents a timestamped collection of environmental metrics from a specific ROI"""
    timestamp: datetime
    region_id: str  # ROI_A, ROI_B, ROI_C, ROI_D
    inlet_temperature: float  # Celsius
    outlet_temperature: float  # Celsius
    humidity: float  # Percentage
    avg_power_consumption: float  # Watts
    outside_temperature: Optional[float] = None  # Celsius
    outside_humidity: Optional[float] = None  # Percentage


@dataclass
class CoolingPrediction:
    """Represents a cooling action prediction with confidence score"""
    region_id: str
    cooling_action: str  # increase_cooling, decrease_cooling, maintain_cooling
    confidence: float  # [0.0, 1.0]
    timestamp: datetime
    input_features: Dict[str, float]


@dataclass
class ForecastPoint:
    """Represents a single point in a workload forecast"""
    timestamp: datetime
    predicted_power: float
    confidence_lower: float
    confidence_upper: float


@dataclass
class WorkloadForecast:
    """Represents a complete workload forecast for a region"""
    region_id: str
    predictions: List[ForecastPoint]


@dataclass
class CRACState:
    """Represents the current state of a CRAC unit"""
    region_id: str
    speed_level: int  # 1-5
    setpoint_temperature: float  # Celsius
    current_temperature: float  # Celsius
    status: str  # online, offline, error
    last_updated: datetime


@dataclass
class Alert:
    """Represents a system alert for environmental or operational issues"""
    timestamp: datetime
    region_id: str
    alert_type: str  # temperature_high, temperature_low, humidity_out_of_range, crac_failure
    severity: str  # high, medium, low
    current_value: float
    threshold_value: float
    recommended_action: str
    suppressed: bool = False


@dataclass
class TemperatureThresholds:
    """Temperature threshold configuration"""
    min_inlet: float
    max_inlet: float
    min_outlet: float
    max_outlet: float


@dataclass
class Configuration:
    """System configuration"""
    sensor_polling_interval: int  # seconds, range [10, 300]
    database_connection_string: str
    model_file_paths: Dict[str, str]
    api_port: int
    crac_unit_addresses: Dict[str, str]
    temperature_thresholds: TemperatureThresholds
    logging_level: str
