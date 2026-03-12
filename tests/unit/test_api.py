"""Unit tests for API endpoints"""
import pytest
from datetime import datetime, timezone
from fastapi.testclient import TestClient
from unittest.mock import patch, MagicMock

from src.api_server import app


@pytest.fixture
def client():
    """Create a test client for the API"""
    return TestClient(app)


@pytest.fixture
def mock_db_client():
    """Mock the InfluxDB client to avoid requiring a running database"""
    with patch('src.api_server.InfluxDBClientWrapper') as mock_class:
        mock_instance = MagicMock()
        mock_instance.write_sensor_reading.return_value = None
        mock_class.return_value = mock_instance
        yield mock_instance


class TestSensorDataEndpoint:
    """Tests for POST /api/sensor-data endpoint"""
    
    def test_valid_sensor_data(self, client, mock_db_client):
        """Test sensor data ingestion with valid payload"""
        data = {
            "timestamp": datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
            "region_id": "ROI_A",
            "inlet_temperature": 23.5,
            "outlet_temperature": 28.2,
            "humidity": 45.0,
            "avg_power_consumption": 8500.0,
            "outside_temperature": 15.0,
            "outside_humidity": 55.0
        }
        
        response = client.post("/api/sensor-data", json=data)
        
        assert response.status_code == 201
        assert response.json()["status"] == "success"
        assert response.json()["message"] == "Sensor data recorded"
    
    def test_invalid_region_id(self, client, mock_db_client):
        """Test sensor data with invalid region_id"""
        data = {
            "timestamp": datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
            "region_id": "INVALID_ROI",
            "inlet_temperature": 23.5,
            "outlet_temperature": 28.2,
            "humidity": 45.0,
            "avg_power_consumption": 8500.0
        }
        
        response = client.post("/api/sensor-data", json=data)
        
        assert response.status_code == 422  # Validation error
        assert "region_id" in str(response.json())
    
    def test_temperature_out_of_range(self, client):
        """Test sensor data with temperature exceeding valid range"""
        data = {
            "timestamp": datetime.utcnow().isoformat() + 'Z',
            "region_id": "ROI_A",
            "inlet_temperature": 150.0,  # Out of range
            "outlet_temperature": 28.2,
            "humidity": 45.0,
            "avg_power_consumption": 8500.0
        }
        
        response = client.post("/api/sensor-data", json=data)
        
        assert response.status_code == 422  # Validation error
        assert "temperature" in str(response.json()).lower()
    
    def test_humidity_out_of_range(self, client):
        """Test sensor data with humidity exceeding valid range"""
        data = {
            "timestamp": datetime.utcnow().isoformat() + 'Z',
            "region_id": "ROI_A",
            "inlet_temperature": 23.5,
            "outlet_temperature": 28.2,
            "humidity": 150.0,  # Out of range
            "avg_power_consumption": 8500.0
        }
        
        response = client.post("/api/sensor-data", json=data)
        
        assert response.status_code == 422  # Validation error
        assert "humidity" in str(response.json()).lower()
    
    def test_missing_required_field(self, client):
        """Test sensor data with missing required field"""
        data = {
            "timestamp": datetime.utcnow().isoformat() + 'Z',
            "region_id": "ROI_A",
            # Missing inlet_temperature
            "outlet_temperature": 28.2,
            "humidity": 45.0,
            "avg_power_consumption": 8500.0
        }
        
        response = client.post("/api/sensor-data", json=data)
        
        assert response.status_code == 422  # Validation error
    
    def test_all_roi_zones(self, client):
        """Test sensor data for all valid ROI zones"""
        for region_id in ["ROI_A", "ROI_B", "ROI_C", "ROI_D"]:
            data = {
                "timestamp": datetime.utcnow().isoformat() + 'Z',
                "region_id": region_id,
                "inlet_temperature": 23.5,
                "outlet_temperature": 28.2,
                "humidity": 45.0,
                "avg_power_consumption": 8500.0
            }
            
            response = client.post("/api/sensor-data", json=data)
            
            assert response.status_code == 201
            assert response.json()["status"] == "success"


class TestPredictCoolingEndpoint:
    """Tests for POST /api/predict-cooling endpoint"""
    
    def test_valid_prediction_request(self, client):
        """Test cooling prediction with valid payload"""
        data = {
            "region_id": "ROI_A",
            "inlet_temperature": 25.0,
            "outlet_temperature": 29.5,
            "humidity": 48.0,
            "avg_power_consumption": 9200.0,
            "outside_temperature": 18.0,
            "outside_humidity": 60.0
        }
        
        response = client.post("/api/predict-cooling", json=data)
        
        assert response.status_code == 200
        result = response.json()
        assert result["region_id"] == "ROI_A"
        assert result["cooling_action"] in ["increase_cooling", "decrease_cooling", "maintain_cooling"]
        assert 0.0 <= result["prediction_confidence"] <= 1.0
        assert "timestamp" in result
    
    def test_prediction_with_hot_conditions(self, client):
        """Test prediction with hot conditions (should likely increase cooling)"""
        data = {
            "region_id": "ROI_A",
            "inlet_temperature": 26.5,  # High temperature
            "outlet_temperature": 32.0,
            "humidity": 55.0,
            "avg_power_consumption": 12000.0,  # High power
            "outside_temperature": 30.0,
            "outside_humidity": 70.0
        }
        
        response = client.post("/api/predict-cooling", json=data)
        
        assert response.status_code == 200
        result = response.json()
        # Note: We can't guarantee the action without knowing the model's training
        # but we can verify the response structure
        assert result["cooling_action"] in ["increase_cooling", "decrease_cooling", "maintain_cooling"]
    
    def test_prediction_with_cool_conditions(self, client):
        """Test prediction with cool conditions (should likely decrease cooling)"""
        data = {
            "region_id": "ROI_B",
            "inlet_temperature": 19.0,  # Low temperature
            "outlet_temperature": 22.0,
            "humidity": 42.0,
            "avg_power_consumption": 4000.0,  # Low power
            "outside_temperature": 10.0,
            "outside_humidity": 45.0
        }
        
        response = client.post("/api/predict-cooling", json=data)
        
        assert response.status_code == 200
        result = response.json()
        assert result["cooling_action"] in ["increase_cooling", "decrease_cooling", "maintain_cooling"]
    
    def test_invalid_region_id_prediction(self, client):
        """Test prediction with invalid region_id"""
        data = {
            "region_id": "INVALID",
            "inlet_temperature": 25.0,
            "outlet_temperature": 29.5,
            "humidity": 48.0,
            "avg_power_consumption": 9200.0,
            "outside_temperature": 18.0,
            "outside_humidity": 60.0
        }
        
        response = client.post("/api/predict-cooling", json=data)
        
        assert response.status_code == 422  # Validation error
    
    def test_temperature_validation_prediction(self, client):
        """Test prediction with invalid temperature"""
        data = {
            "region_id": "ROI_A",
            "inlet_temperature": 200.0,  # Out of range
            "outlet_temperature": 29.5,
            "humidity": 48.0,
            "avg_power_consumption": 9200.0,
            "outside_temperature": 18.0,
            "outside_humidity": 60.0
        }
        
        response = client.post("/api/predict-cooling", json=data)
        
        assert response.status_code == 422  # Validation error
    
    def test_humidity_validation_prediction(self, client):
        """Test prediction with invalid humidity"""
        data = {
            "region_id": "ROI_A",
            "inlet_temperature": 25.0,
            "outlet_temperature": 29.5,
            "humidity": -10.0,  # Out of range
            "avg_power_consumption": 9200.0,
            "outside_temperature": 18.0,
            "outside_humidity": 60.0
        }
        
        response = client.post("/api/predict-cooling", json=data)
        
        assert response.status_code == 422  # Validation error
    
    def test_response_time(self, client):
        """Test that prediction response time is under 1 second"""
        import time
        
        data = {
            "region_id": "ROI_A",
            "inlet_temperature": 25.0,
            "outlet_temperature": 29.5,
            "humidity": 48.0,
            "avg_power_consumption": 9200.0,
            "outside_temperature": 18.0,
            "outside_humidity": 60.0
        }
        
        start_time = time.time()
        response = client.post("/api/predict-cooling", json=data)
        elapsed_time = time.time() - start_time
        
        assert response.status_code == 200
        assert elapsed_time < 1.0, f"Response time {elapsed_time:.3f}s exceeds 1 second target"
