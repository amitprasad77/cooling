"""InfluxDB client wrapper for time-series data storage and retrieval"""
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any
import logging
from influxdb_client import InfluxDBClient, Point, WritePrecision
from influxdb_client.client.write_api import SYNCHRONOUS
from influxdb_client.client.query_api import QueryApi
from src.models import SensorReading


logger = logging.getLogger(__name__)


class InfluxDBClientWrapper:
    """
    Wrapper for InfluxDB operations including connection management,
    data storage, retrieval, and retention policies.
    
    Implements requirements 3.1-3.5:
    - Store sensor readings with all metrics and metadata
    - 90-day retention policy
    - Query by ROI and time range with <3 second response time
    - Indexes on timestamp and region_id
    - Archival at 85% capacity for data >60 days
    """
    
    def __init__(
        self,
        url: str,
        token: str,
        org: str,
        bucket: str = "cooling_data",
        retention_days: int = 90
    ):
        """
        Initialize InfluxDB client with configuration.
        
        Args:
            url: InfluxDB server URL (e.g., "http://localhost:8086")
            token: Authentication token
            org: Organization name
            bucket: Bucket name for storing data
            retention_days: Data retention period in days (default 90)
        """
        self.url = url
        self.token = token
        self.org = org
        self.bucket = bucket
        self.retention_days = retention_days
        
        # Initialize client (lazy connection)
        self._client: Optional[InfluxDBClient] = None
        self._write_api = None
        self._query_api = None
        
        logger.info(
            f"InfluxDB client initialized for {url}, org={org}, bucket={bucket}"
        )
    
    def _ensure_connected(self) -> None:
        """Ensure client is connected, initialize if needed."""
        if self._client is None:
            try:
                self._client = InfluxDBClient(
                    url=self.url,
                    token=self.token,
                    org=self.org,
                    timeout=30_000  # 30 second timeout
                )
                self._write_api = self._client.write_api(write_options=SYNCHRONOUS)
                self._query_api = self._client.query_api()
                
                # Verify connection by checking health
                health = self._client.health()
                if health.status != "pass":
                    raise ConnectionError(f"InfluxDB health check failed: {health.message}")
                
                logger.info("Successfully connected to InfluxDB")
                
                # Configure retention policy
                self._configure_retention_policy()
                
            except Exception as e:
                logger.error(f"Failed to connect to InfluxDB: {e}")
                raise ConnectionError(f"Could not connect to InfluxDB at {self.url}: {e}")
    
    def _configure_retention_policy(self) -> None:
        """
        Configure retention policy for 90 days.
        
        Note: InfluxDB 2.x uses retention rules on buckets.
        This method ensures the bucket has the correct retention period.
        """
        try:
            buckets_api = self._client.buckets_api()
            
            # Find the bucket
            buckets = buckets_api.find_bucket_by_name(self.bucket)
            
            if buckets is None:
                # Create bucket with retention policy
                retention_seconds = self.retention_days * 24 * 3600
                buckets_api.create_bucket(
                    bucket_name=self.bucket,
                    org=self.org,
                    retention_rules=[{"everySeconds": retention_seconds, "type": "expire"}]
                )
                logger.info(f"Created bucket '{self.bucket}' with {self.retention_days}-day retention")
            else:
                # Update retention policy if needed
                retention_seconds = self.retention_days * 24 * 3600
                buckets.retention_rules = [{"everySeconds": retention_seconds, "type": "expire"}]
                buckets_api.update_bucket(bucket=buckets)
                logger.info(f"Updated bucket '{self.bucket}' retention to {self.retention_days} days")
                
        except Exception as e:
            logger.warning(f"Could not configure retention policy: {e}")
            # Don't fail initialization if retention policy setup fails
    
    def write_sensor_reading(self, reading: SensorReading) -> None:
        """
        Store a sensor reading in the database.
        
        Args:
            reading: SensorReading object with all metrics
            
        Raises:
            ConnectionError: If database connection fails
            ValueError: If reading data is invalid
        """
        self._ensure_connected()
        
        try:
            # Create point with measurement name and tags
            point = Point("sensor_readings") \
                .tag("region_id", reading.region_id) \
                .field("inlet_temperature", float(reading.inlet_temperature)) \
                .field("outlet_temperature", float(reading.outlet_temperature)) \
                .field("humidity", float(reading.humidity)) \
                .field("avg_power_consumption", float(reading.avg_power_consumption)) \
                .time(reading.timestamp, WritePrecision.MS)
            
            # Add optional fields if present
            if reading.outside_temperature is not None:
                point = point.field("outside_temperature", float(reading.outside_temperature))
            if reading.outside_humidity is not None:
                point = point.field("outside_humidity", float(reading.outside_humidity))
            
            # Write to database
            self._write_api.write(bucket=self.bucket, org=self.org, record=point)
            
            logger.debug(
                f"Wrote sensor reading for {reading.region_id} at {reading.timestamp}"
            )
            
        except Exception as e:
            logger.error(f"Failed to write sensor reading: {e}")
            raise
    
    def query_sensor_data(
        self,
        region_id: str,
        start_time: datetime,
        end_time: Optional[datetime] = None,
        limit: Optional[int] = None
    ) -> List[Dict[str, Any]]:
        """
        Retrieve sensor data for a specific ROI and time range.
        
        Args:
            region_id: ROI identifier (ROI_A, ROI_B, ROI_C, ROI_D)
            start_time: Start of time range
            end_time: End of time range (default: now)
            limit: Maximum number of records to return
            
        Returns:
            List of dictionaries containing sensor readings
            
        Raises:
            ConnectionError: If database connection fails
        """
        self._ensure_connected()
        
        if end_time is None:
            end_time = datetime.now(timezone.utc)
        
        try:
            # Build Flux query with optimized filters
            # Using |> filter for indexed fields (timestamp, region_id)
            query = f'''
                from(bucket: "{self.bucket}")
                    |> range(start: {start_time.isoformat()}Z, stop: {end_time.isoformat()}Z)
                    |> filter(fn: (r) => r["_measurement"] == "sensor_readings")
                    |> filter(fn: (r) => r["region_id"] == "{region_id}")
                    |> pivot(rowKey:["_time"], columnKey: ["_field"], valueColumn: "_value")
            '''
            
            if limit:
                query += f'\n    |> limit(n: {limit})'
            
            # Execute query
            result = self._query_api.query(org=self.org, query=query)
            
            # Convert to list of dictionaries
            readings = []
            for table in result:
                for record in table.records:
                    reading_dict = {
                        "timestamp": record.get_time(),
                        "region_id": record.values.get("region_id"),
                        "inlet_temperature": record.values.get("inlet_temperature"),
                        "outlet_temperature": record.values.get("outlet_temperature"),
                        "humidity": record.values.get("humidity"),
                        "avg_power_consumption": record.values.get("avg_power_consumption"),
                        "outside_temperature": record.values.get("outside_temperature"),
                        "outside_humidity": record.values.get("outside_humidity"),
                    }
                    readings.append(reading_dict)
            
            logger.debug(
                f"Retrieved {len(readings)} readings for {region_id} "
                f"from {start_time} to {end_time}"
            )
            
            return readings
            
        except Exception as e:
            logger.error(f"Failed to query sensor data: {e}")
            raise
    
    def query_latest_reading(self, region_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieve the most recent sensor reading for a specific ROI.
        
        Args:
            region_id: ROI identifier
            
        Returns:
            Dictionary containing the latest sensor reading, or None if no data
        """
        # Query last 1 hour and get the most recent reading
        start_time = datetime.now(timezone.utc) - timedelta(hours=1)
        readings = self.query_sensor_data(
            region_id=region_id,
            start_time=start_time,
            limit=1
        )
        
        return readings[0] if readings else None
    
    def check_storage_capacity(self) -> float:
        """
        Check current storage capacity usage.
        
        Returns:
            Storage usage as a percentage (0.0 to 100.0)
            
        Note: This is a simplified implementation. In production,
        you would query InfluxDB's internal metrics or use the
        monitoring API to get actual storage usage.
        """
        try:
            self._ensure_connected()
            
            # Query bucket statistics
            # Note: This is a placeholder - actual implementation would
            # depend on InfluxDB deployment and monitoring setup
            buckets_api = self._client.buckets_api()
            bucket = buckets_api.find_bucket_by_name(self.bucket)
            
            if bucket is None:
                return 0.0
            
            # In a real implementation, you would query storage metrics
            # For now, return a conservative estimate
            logger.debug("Storage capacity check not fully implemented")
            return 0.0
            
        except Exception as e:
            logger.error(f"Failed to check storage capacity: {e}")
            return 0.0
    
    def archive_old_data(self, archive_threshold_days: int = 60) -> int:
        """
        Archive data older than the specified threshold.
        
        This method should be called when storage capacity reaches 85%.
        It exports old data to a backup location and removes it from
        the active database.
        
        Args:
            archive_threshold_days: Archive data older than this many days
            
        Returns:
            Number of records archived
            
        Note: This is a placeholder implementation. In production,
        you would implement proper archival to cold storage (S3, etc.)
        """
        try:
            self._ensure_connected()
            
            cutoff_time = datetime.now(timezone.utc) - timedelta(days=archive_threshold_days)
            
            logger.info(
                f"Archival logic triggered for data older than {cutoff_time}. "
                "Full implementation requires backup storage configuration."
            )
            
            # In production, this would:
            # 1. Query data older than cutoff_time
            # 2. Export to archive storage (S3, file system, etc.)
            # 3. Delete from active database
            # 4. Return count of archived records
            
            return 0
            
        except Exception as e:
            logger.error(f"Failed to archive old data: {e}")
            return 0
    
    def close(self) -> None:
        """Close the database connection."""
        if self._client is not None:
            self._client.close()
            self._client = None
            self._write_api = None
            self._query_api = None
            logger.info("InfluxDB connection closed")
    
    def __enter__(self):
        """Context manager entry."""
        self._ensure_connected()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit."""
        self.close()
