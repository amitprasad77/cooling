"""Dataset generation module for synthetic training data"""
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, Optional


class DatasetGenerator:
    """Generates synthetic sensor data for ML model training"""
    
    # Default workload profiles
    DEFAULT_WORKLOAD_PROFILES = {
        'ROI_A': 'high',
        'ROI_B': 'low',
        'ROI_C': 'low',
        'ROI_D': 'moderate'
    }
    
    # Workload characteristics
    WORKLOAD_POWER_RANGES = {
        'high': (8000, 12000),      # Watts
        'moderate': (5000, 8000),   # Watts
        'low': (2000, 5000)         # Watts
    }
    
    def __init__(self, random_seed: Optional[int] = 42):
        """
        Initialize the dataset generator.
        
        Args:
            random_seed: Random seed for reproducibility
        """
        self.random_seed = random_seed
        if random_seed is not None:
            np.random.seed(random_seed)
    
    def generate_dataset(
        self,
        num_records_per_roi: int = 10000,
        workload_profiles: Optional[Dict[str, str]] = None
    ) -> pd.DataFrame:
        """
        Generate synthetic sensor data with appropriate labels.
        
        Args:
            num_records_per_roi: Number of records to generate per ROI
            workload_profiles: Dict mapping ROI to workload level (high/moderate/low)
            
        Returns:
            DataFrame with columns: timestamp, region_id, inlet_temperature,
            outlet_temperature, humidity, avg_power_consumption,
            outside_temperature, outside_humidity, cooling_requirement
        """
        if workload_profiles is None:
            workload_profiles = self.DEFAULT_WORKLOAD_PROFILES
        
        all_records = []
        base_timestamp = datetime(2024, 1, 1, 0, 0, 0)
        
        for roi in ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D']:
            workload = workload_profiles.get(roi, 'moderate')
            roi_records = self._generate_roi_records(
                roi=roi,
                workload=workload,
                num_records=num_records_per_roi,
                base_timestamp=base_timestamp
            )
            all_records.extend(roi_records)
        
        # Create DataFrame
        df = pd.DataFrame(all_records)
        
        # Shuffle records to mix ROIs
        df = df.sample(frac=1, random_state=self.random_seed).reset_index(drop=True)
        
        return df
    
    def _generate_roi_records(
        self,
        roi: str,
        workload: str,
        num_records: int,
        base_timestamp: datetime
    ) -> list:
        """
        Generate records for a single ROI.
        
        Args:
            roi: ROI identifier (ROI_A, ROI_B, ROI_C, ROI_D)
            workload: Workload level (high, moderate, low)
            num_records: Number of records to generate
            base_timestamp: Starting timestamp
            
        Returns:
            List of record dictionaries
        """
        records = []
        power_min, power_max = self.WORKLOAD_POWER_RANGES[workload]
        
        for i in range(num_records):
            # Generate timestamp (30 second intervals)
            timestamp = base_timestamp + timedelta(seconds=30 * i)
            
            # Generate power consumption based on workload profile
            # Add some correlation with time of day (higher during business hours)
            hour = timestamp.hour
            time_factor = 1.0
            if 8 <= hour <= 18:  # Business hours
                time_factor = 1.2
            elif 0 <= hour <= 6:  # Night hours
                time_factor = 0.8
            
            avg_power = np.random.uniform(power_min, power_max) * time_factor
            
            # Generate outside conditions
            # Outside temperature varies by time of day and season
            day_of_year = timestamp.timetuple().tm_yday
            seasonal_temp = 20 + 15 * np.sin(2 * np.pi * day_of_year / 365)  # Seasonal variation
            daily_temp = 5 * np.sin(2 * np.pi * hour / 24)  # Daily variation
            outside_temperature = seasonal_temp + daily_temp + np.random.normal(0, 2)
            outside_temperature = np.clip(outside_temperature, 5, 40)
            
            outside_humidity = np.random.uniform(20, 80)
            
            # Generate inlet temperature
            # Influenced by outside temperature and power consumption
            base_inlet = 20 + (avg_power - 5000) / 1000 * 0.5  # Power influence
            base_inlet += (outside_temperature - 20) * 0.1  # Outside temp influence
            inlet_temperature = base_inlet + np.random.normal(0, 1)
            inlet_temperature = np.clip(inlet_temperature, 18, 27)
            
            # Generate outlet temperature (always higher than inlet)
            temp_delta = 3 + (avg_power / 10000) * 2  # Higher power = larger delta
            outlet_temperature = inlet_temperature + temp_delta + np.random.normal(0, 0.5)
            outlet_temperature = np.clip(outlet_temperature, 22, 32)
            
            # Generate humidity (indoor)
            humidity = np.random.uniform(40, 60)
            
            # Determine cooling requirement based on conditions
            cooling_requirement = self._determine_cooling_requirement(
                inlet_temperature=inlet_temperature,
                avg_power=avg_power,
                workload=workload
            )
            
            record = {
                'timestamp': timestamp,
                'region_id': roi,
                'inlet_temperature': round(inlet_temperature, 2),
                'outlet_temperature': round(outlet_temperature, 2),
                'humidity': round(humidity, 2),
                'avg_power_consumption': round(avg_power, 2),
                'outside_temperature': round(outside_temperature, 2),
                'outside_humidity': round(outside_humidity, 2),
                'cooling_requirement': cooling_requirement
            }
            
            records.append(record)
        
        return records
    
    def _determine_cooling_requirement(
        self,
        inlet_temperature: float,
        avg_power: float,
        workload: str
    ) -> str:
        """
        Determine cooling requirement label based on conditions.
        
        Logic:
        - increase_cooling: inlet > 23.5°C OR power > high threshold
        - decrease_cooling: inlet < 20.5°C AND power < low threshold
        - maintain_cooling: otherwise
        
        Args:
            inlet_temperature: Inlet temperature in Celsius
            avg_power: Average power consumption in Watts
            workload: Workload level (high, moderate, low)
            
        Returns:
            Cooling action: 'increase_cooling', 'decrease_cooling', 'maintain_cooling'
        """
        # Define power thresholds based on workload
        power_thresholds = {
            'high': {'high': 9500, 'low': 7500},
            'moderate': {'high': 6500, 'low': 4500},
            'low': {'high': 3800, 'low': 2800}
        }
        
        high_threshold = power_thresholds[workload]['high']
        low_threshold = power_thresholds[workload]['low']
        
        # Determine cooling requirement with clearer boundaries
        if inlet_temperature > 23.5 or avg_power > high_threshold:
            return 'increase_cooling'
        elif inlet_temperature < 20.5 and avg_power < low_threshold:
            return 'decrease_cooling'
        else:
            return 'maintain_cooling'
