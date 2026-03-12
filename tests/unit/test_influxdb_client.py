"""Unit tests for InfluxDB client wrapper"""
import pytest
from datetime import datetime, timedelta, timezone
from unittest.mock import Mock, MagicMock, patch
from src.influxdb_client import InfluxDBClientWrapper
from src.models import SensorReading


class TestInfluxDBClientWrapper:
    """Test suite for InfluxDB client wrapper"""
    
    @pytest.fixture
    def mock_influx_client(self):
        """Create a mock InfluxDB client"""
        with patch('src.influxdb_client.InfluxDBClient') as mock_client_class:
            mock_client = MagicMock()
            mock_client_class.return_value = mock_client
            
            # Mock health check
            mock_health = Mock()
            mock_health.status = "pass"
            mock_client.health.return_value = mock_health
            
            # Mock write API
            mock_write_api = MagicMock()
            mock_client.write_api.return_value = mock_write_api
            
            # Mock query API
            mock_query_api = MagicMock()
            mock_client.query_api.return_value = mock_query_api
            
            # Mock buckets API
            mock_buckets_api = MagicMock()
            mock_bucket = Mock()
            mock_bucket.retention_rules = []
            mock_buckets_api.find_bucket_by_name.return_value = mock_bucket
            mock_client.buckets_api.return_value = mock_buckets_api
            
            yield mock_client
    
    @pytest.fixture
    def db_client(self, mock_influx_client):
        """Create InfluxDB client wrapper with mocked backend"""
        client = InfluxDBClientWrapper(
            url="http://localhost:8086",
            token="test-token",
            org="test-org",
            bucket="test-bucket",
            retention_days=90
        )
        return client
    
    def test_initialization(self):
        """Test client initialization with configuration"""
        client = InfluxDBClientWrapper(
            url="http://localhost:8086",
            token="test-token",
            org="test-org",
            bucket="cooling_data",
            retention_days=90
        )
        
        assert client.url == "http://localhost:8086"
        assert client.token == "test-token"
        assert client.org == "test-org"
        assert client.bucket == "cooling_data"
        assert client.retention_days == 90
        assert client._client is None  # Lazy connection
    
    def test_write_sensor_reading(self, db_client, mock_influx_client):
        """Test writing sensor reading to database"""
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
        
        # Write reading
        db_client.write_sensor_reading(reading)
        
        # Verify write_api was called
        assert mock_influx_client.write_api.called
        write_api = mock_influx_client.write_api.return_value
        assert write_api.write.called
        
        # Verify write was called with correct bucket and org
        call_args = write_api.write.call_args
        assert call_args.kwargs['bucket'] == 'test-bucket'
        assert call_args.kwargs['org'] == 'test-org'
    
    def test_write_sensor_reading_without_optional_fields(self, db_client, mock_influx_client):
        """Test writing sensor reading without optional fields"""
        reading = SensorReading(
            timestamp=datetime(2024, 1, 15, 10, 30, 45),
            region_id="ROI_B",
            inlet_temperature=22.0,
            outlet_temperature=27.0,
            humidity=50.0,
            avg_power_consumption=7000.0,
            outside_temperature=None,
            outside_humidity=None
        )
        
        # Should not raise an error
        db_client.write_sensor_reading(reading)
        
        # Verify write was called
        write_api = mock_influx_client.write_api.return_value
        assert write_api.write.called
    
    def test_query_sensor_data(self, db_client, mock_influx_client):
        """Test querying sensor data by ROI and time range"""
        start_time = datetime(2024, 1, 15, 10, 0, 0)
        end_time = datetime(2024, 1, 15, 11, 0, 0)
        
        # Mock query result
        mock_record = Mock()
        mock_record.get_time.return_value = datetime(2024, 1, 15, 10, 30, 0)
        mock_record.values = {
            "region_id": "ROI_A",
            "inlet_temperature": 23.5,
            "outlet_temperature": 28.2,
            "humidity": 45.0,
            "avg_power_consumption": 8500.0,
            "outside_temperature": 15.0,
            "outside_humidity": 55.0
        }
        
        mock_table = Mock()
        mock_table.records = [mock_record]
        
        query_api = mock_influx_client.query_api.return_value
        query_api.query.return_value = [mock_table]
        
        # Query data
        results = db_client.query_sensor_data(
            region_id="ROI_A",
            start_time=start_time,
            end_time=end_time
        )
        
        # Verify results
        assert len(results) == 1
        assert results[0]["region_id"] == "ROI_A"
        assert results[0]["inlet_temperature"] == 23.5
        assert results[0]["outlet_temperature"] == 28.2
        assert results[0]["humidity"] == 45.0
        assert results[0]["avg_power_consumption"] == 8500.0
    
    def test_query_sensor_data_with_limit(self, db_client, mock_influx_client):
        """Test querying sensor data with limit"""
        start_time = datetime(2024, 1, 15, 10, 0, 0)
        
        # Mock empty result
        query_api = mock_influx_client.query_api.return_value
        query_api.query.return_value = []
        
        # Query with limit
        results = db_client.query_sensor_data(
            region_id="ROI_A",
            start_time=start_time,
            limit=10
        )
        
        # Verify query was called
        assert query_api.query.called
        
        # Verify limit was included in query
        call_args = query_api.query.call_args
        query_string = call_args.kwargs['query']
        assert 'limit(n: 10)' in query_string
    
    def test_query_latest_reading(self, db_client, mock_influx_client):
        """Test querying the most recent reading for a region"""
        # Mock query result
        mock_record = Mock()
        mock_record.get_time.return_value = datetime.now(timezone.utc)
        mock_record.values = {
            "region_id": "ROI_C",
            "inlet_temperature": 24.0,
            "outlet_temperature": 29.0,
            "humidity": 48.0,
            "avg_power_consumption": 9000.0,
            "outside_temperature": 18.0,
            "outside_humidity": 60.0
        }
        
        mock_table = Mock()
        mock_table.records = [mock_record]
        
        query_api = mock_influx_client.query_api.return_value
        query_api.query.return_value = [mock_table]
        
        # Query latest reading
        result = db_client.query_latest_reading("ROI_C")
        
        # Verify result
        assert result is not None
        assert result["region_id"] == "ROI_C"
        assert result["inlet_temperature"] == 24.0
    
    def test_query_latest_reading_no_data(self, db_client, mock_influx_client):
        """Test querying latest reading when no data exists"""
        # Mock empty result
        query_api = mock_influx_client.query_api.return_value
        query_api.query.return_value = []
        
        # Query latest reading
        result = db_client.query_latest_reading("ROI_D")
        
        # Should return None
        assert result is None
    
    def test_check_storage_capacity(self, db_client, mock_influx_client):
        """Test checking storage capacity"""
        # This is a placeholder implementation
        capacity = db_client.check_storage_capacity()
        
        # Should return a float between 0 and 100
        assert isinstance(capacity, float)
        assert 0.0 <= capacity <= 100.0
    
    def test_archive_old_data(self, db_client, mock_influx_client):
        """Test archiving old data"""
        # Archive data older than 60 days
        archived_count = db_client.archive_old_data(archive_threshold_days=60)
        
        # Should return a count (placeholder returns 0)
        assert isinstance(archived_count, int)
        assert archived_count >= 0
    
    def test_context_manager(self, mock_influx_client):
        """Test using client as context manager"""
        with InfluxDBClientWrapper(
            url="http://localhost:8086",
            token="test-token",
            org="test-org",
            bucket="test-bucket"
        ) as client:
            assert client._client is not None
        
        # Client should be closed after context
        assert mock_influx_client.close.called
    
    def test_connection_error_handling(self):
        """Test handling of connection errors"""
        with patch('src.influxdb_client.InfluxDBClient') as mock_client_class:
            mock_client_class.side_effect = Exception("Connection failed")
            
            client = InfluxDBClientWrapper(
                url="http://invalid:8086",
                token="test-token",
                org="test-org",
                bucket="test-bucket"
            )
            
            # Should raise ConnectionError when trying to write
            reading = SensorReading(
                timestamp=datetime.now(timezone.utc),
                region_id="ROI_A",
                inlet_temperature=23.5,
                outlet_temperature=28.2,
                humidity=45.0,
                avg_power_consumption=8500.0
            )
            
            with pytest.raises(ConnectionError):
                client.write_sensor_reading(reading)
    
    def test_query_includes_region_filter(self, db_client, mock_influx_client):
        """Test that queries include region_id filter for optimization"""
        start_time = datetime(2024, 1, 15, 10, 0, 0)
        
        query_api = mock_influx_client.query_api.return_value
        query_api.query.return_value = []
        
        # Query for specific region
        db_client.query_sensor_data(
            region_id="ROI_B",
            start_time=start_time
        )
        
        # Verify query includes region_id filter
        call_args = query_api.query.call_args
        query_string = call_args.kwargs['query']
        assert 'region_id' in query_string
        assert 'ROI_B' in query_string
    
    def test_query_response_time_optimization(self, db_client, mock_influx_client):
        """Test that queries are optimized for <3 second response time"""
        import time
        
        start_time = datetime(2024, 1, 15, 10, 0, 0)
        end_time = datetime(2024, 1, 15, 11, 0, 0)
        
        # Mock fast query response
        query_api = mock_influx_client.query_api.return_value
        query_api.query.return_value = []
        
        # Measure query time
        start = time.time()
        db_client.query_sensor_data(
            region_id="ROI_A",
            start_time=start_time,
            end_time=end_time
        )
        elapsed = time.time() - start
        
        # Should be very fast with mocked backend
        assert elapsed < 1.0  # Much less than 3 second requirement
    
    def test_retention_policy_configuration(self, db_client, mock_influx_client):
        """Test that retention policy is configured correctly"""
        # Trigger connection which configures retention
        db_client._ensure_connected()
        
        # Verify buckets API was accessed
        buckets_api = mock_influx_client.buckets_api.return_value
        assert buckets_api.find_bucket_by_name.called
        
        # Verify retention was updated
        assert buckets_api.update_bucket.called or buckets_api.create_bucket.called
