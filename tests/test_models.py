"""Unit tests for data models"""
from datetime import datetime
import pytest
from src.models import (
    SensorReading,
    CoolingPrediction,
    ForecastPoint,
    WorkloadForecast,
    CRACState,
    Alert,
    TemperatureThresholds,
    Configuration
)


def test_sensor_reading_creation():
    """Test SensorReading dataclass instantiation"""
    reading = SensorReading(
        timestamp=datetime(2024, 1, 15, 10, 30, 45),
        region_id="ROI_A",
        inlet_temperature=23.5,
        outlet_temperature=28.2,
        humidity=45.0,
        avg_power_consumption=8500.0,
        outside_temperature=15.0,
        outside_humidity=55.0
    )
    assert reading.region_id == "ROI_A"
    assert reading.inlet_temperature == 23.5
    assert reading.outside_temperature == 15.0


def test_sensor_reading_optional_fields():
    """Test SensorReading with optional fields as None"""
    reading = SensorReading(
        timestamp=datetime(2024, 1, 15, 10, 30, 45),
        region_id="ROI_B",
        inlet_temperature=22.0,
        outlet_temperature=27.0,
        humidity=50.0,
        avg_power_consumption=7000.0
    )
    assert reading.outside_temperature is None
    assert reading.outside_humidity is None


def test_cooling_prediction_creation():
    """Test CoolingPrediction dataclass instantiation"""
    prediction = CoolingPrediction(
        region_id="ROI_A",
        cooling_action="increase_cooling",
        confidence=0.92,
        timestamp=datetime(2024, 1, 15, 10, 31, 0),
        input_features={
            "inlet_temperature": 25.0,
            "outlet_temperature": 29.5,
            "humidity": 48.0
        }
    )
    assert prediction.cooling_action == "increase_cooling"
    assert prediction.confidence == 0.92
    assert "inlet_temperature" in prediction.input_features


def test_workload_forecast_creation():
    """Test WorkloadForecast with ForecastPoint list"""
    forecast_points = [
        ForecastPoint(
            timestamp=datetime(2024, 1, 15, 11, 0, 0),
            predicted_power=8750.0,
            confidence_lower=8200.0,
            confidence_upper=9300.0
        ),
        ForecastPoint(
            timestamp=datetime(2024, 1, 15, 12, 0, 0),
            predicted_power=9100.0,
            confidence_lower=8500.0,
            confidence_upper=9700.0
        )
    ]
    forecast = WorkloadForecast(
        region_id="ROI_A",
        predictions=forecast_points
    )
    assert len(forecast.predictions) == 2
    assert forecast.predictions[0].predicted_power == 8750.0


def test_crac_state_creation():
    """Test CRACState dataclass instantiation"""
    state = CRACState(
        region_id="ROI_A",
        speed_level=3,
        setpoint_temperature=22.0,
        current_temperature=23.5,
        status="online",
        last_updated=datetime(2024, 1, 15, 10, 30, 0)
    )
    assert state.speed_level == 3
    assert state.setpoint_temperature == 22.0
    assert state.status == "online"


def test_alert_creation():
    """Test Alert dataclass instantiation"""
    alert = Alert(
        timestamp=datetime(2024, 1, 15, 10, 30, 0),
        region_id="ROI_A",
        alert_type="temperature_high",
        severity="high",
        current_value=28.5,
        threshold_value=27.0,
        recommended_action="Increase cooling immediately",
        suppressed=False
    )
    assert alert.alert_type == "temperature_high"
    assert alert.severity == "high"
    assert not alert.suppressed


def test_alert_default_suppressed():
    """Test Alert with default suppressed value"""
    alert = Alert(
        timestamp=datetime(2024, 1, 15, 10, 30, 0),
        region_id="ROI_B",
        alert_type="humidity_out_of_range",
        severity="medium",
        current_value=65.0,
        threshold_value=60.0,
        recommended_action="Check humidity control"
    )
    assert alert.suppressed is False


def test_temperature_thresholds_creation():
    """Test TemperatureThresholds dataclass instantiation"""
    thresholds = TemperatureThresholds(
        min_inlet=18.0,
        max_inlet=27.0,
        min_outlet=20.0,
        max_outlet=32.0
    )
    assert thresholds.min_inlet == 18.0
    assert thresholds.max_inlet == 27.0


def test_configuration_creation():
    """Test Configuration dataclass instantiation"""
    thresholds = TemperatureThresholds(
        min_inlet=18.0,
        max_inlet=27.0,
        min_outlet=20.0,
        max_outlet=32.0
    )
    config = Configuration(
        sensor_polling_interval=30,
        database_connection_string="http://localhost:8086",
        model_file_paths={"predictor": "./models/cooling_predictor.joblib"},
        api_port=8000,
        crac_unit_addresses={
            "ROI_A": "192.168.1.101",
            "ROI_B": "192.168.1.102"
        },
        temperature_thresholds=thresholds,
        logging_level="INFO"
    )
    assert config.sensor_polling_interval == 30
    assert config.api_port == 8000
    assert config.logging_level == "INFO"
    assert config.temperature_thresholds.min_inlet == 18.0
