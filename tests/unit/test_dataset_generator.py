"""Unit tests for DatasetGenerator"""
import pytest
import pandas as pd
from datetime import datetime
from src.dataset_generator import DatasetGenerator


class TestDatasetGenerator:
    """Test suite for DatasetGenerator class"""
    
    def test_generate_dataset_default_parameters(self):
        """Test dataset generation with default parameters"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset()
        
        # Verify it returns a DataFrame
        assert isinstance(dataset, pd.DataFrame)
        
        # Verify total number of records (10000 per ROI * 4 ROIs)
        assert len(dataset) == 40000
    
    def test_generate_dataset_custom_records_per_roi(self):
        """Test dataset generation with custom number of records"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        # Verify total number of records (1000 per ROI * 4 ROIs)
        assert len(dataset) == 4000
    
    def test_dataset_contains_all_roi_zones(self):
        """Verify dataset contains records for all four ROI zones"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        # Check all ROIs are present
        roi_values = dataset['region_id'].unique()
        assert set(roi_values) == {'ROI_A', 'ROI_B', 'ROI_C', 'ROI_D'}
    
    def test_dataset_has_correct_columns(self):
        """Verify dataset has all required columns"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=100)
        
        expected_columns = [
            'timestamp', 'region_id', 'inlet_temperature', 'outlet_temperature',
            'humidity', 'avg_power_consumption', 'outside_temperature',
            'outside_humidity', 'cooling_requirement'
        ]
        
        for col in expected_columns:
            assert col in dataset.columns, f"Missing column: {col}"
    
    def test_minimum_records_per_roi(self):
        """Verify generator produces at least specified records per ROI"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=10000)
        
        for roi in ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D']:
            roi_records = dataset[dataset['region_id'] == roi]
            assert len(roi_records) >= 10000, f"{roi} has fewer than 10000 records"
    
    def test_workload_profile_assignment(self):
        """Test that workload profiles affect power consumption"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        # ROI_A (high workload) should have higher average power than ROI_B (low workload)
        roi_a_power = dataset[dataset['region_id'] == 'ROI_A']['avg_power_consumption'].mean()
        roi_b_power = dataset[dataset['region_id'] == 'ROI_B']['avg_power_consumption'].mean()
        
        assert roi_a_power > roi_b_power, "High workload should have higher power than low workload"
    
    def test_custom_workload_profiles(self):
        """Test dataset generation with custom workload profiles"""
        generator = DatasetGenerator(random_seed=42)
        custom_profiles = {
            'ROI_A': 'low',
            'ROI_B': 'high',
            'ROI_C': 'moderate',
            'ROI_D': 'high'
        }
        dataset = generator.generate_dataset(
            num_records_per_roi=1000,
            workload_profiles=custom_profiles
        )
        
        # ROI_B should now have higher power than ROI_A
        roi_a_power = dataset[dataset['region_id'] == 'ROI_A']['avg_power_consumption'].mean()
        roi_b_power = dataset[dataset['region_id'] == 'ROI_B']['avg_power_consumption'].mean()
        
        assert roi_b_power > roi_a_power
    
    def test_temperature_ranges(self):
        """Test that generated temperatures are within valid ranges"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        # Inlet temperature should be in [18, 27]
        assert dataset['inlet_temperature'].min() >= 18
        assert dataset['inlet_temperature'].max() <= 27
        
        # Outlet temperature should be in [22, 32]
        assert dataset['outlet_temperature'].min() >= 22
        assert dataset['outlet_temperature'].max() <= 32
        
        # Outside temperature should be in [5, 40]
        assert dataset['outside_temperature'].min() >= 5
        assert dataset['outside_temperature'].max() <= 40
    
    def test_humidity_ranges(self):
        """Test that generated humidity values are within valid ranges"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        # Indoor humidity should be in [40, 60]
        assert dataset['humidity'].min() >= 40
        assert dataset['humidity'].max() <= 60
        
        # Outside humidity should be in [20, 80]
        assert dataset['outside_humidity'].min() >= 20
        assert dataset['outside_humidity'].max() <= 80
    
    def test_outlet_temperature_higher_than_inlet(self):
        """Test that outlet temperature is always higher than inlet"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        # Outlet should always be higher than inlet
        assert (dataset['outlet_temperature'] > dataset['inlet_temperature']).all()
    
    def test_cooling_requirement_labels(self):
        """Test that cooling requirement labels are valid"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=1000)
        
        valid_labels = {'increase_cooling', 'decrease_cooling', 'maintain_cooling'}
        actual_labels = set(dataset['cooling_requirement'].unique())
        
        assert actual_labels.issubset(valid_labels), f"Invalid labels found: {actual_labels - valid_labels}"
    
    def test_cooling_label_logic_increase(self):
        """Test cooling label logic for increase_cooling conditions"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=5000)
        
        # Filter records with high inlet temperature (>24°C)
        high_temp_records = dataset[dataset['inlet_temperature'] > 24.0]
        
        # Most should have increase_cooling label
        increase_count = (high_temp_records['cooling_requirement'] == 'increase_cooling').sum()
        assert increase_count > len(high_temp_records) * 0.5, "High temperature should trigger increase_cooling"
    
    def test_cooling_label_logic_decrease(self):
        """Test cooling label logic for decrease_cooling conditions"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=5000)
        
        # Filter records with low inlet temperature (<20°C) and low power
        low_temp_records = dataset[dataset['inlet_temperature'] < 20.0]
        
        # Some should have decrease_cooling label
        decrease_count = (low_temp_records['cooling_requirement'] == 'decrease_cooling').sum()
        assert decrease_count > 0, "Low temperature and power should trigger decrease_cooling"
    
    def test_timestamp_generation(self):
        """Test that timestamps are generated correctly"""
        generator = DatasetGenerator(random_seed=42)
        dataset = generator.generate_dataset(num_records_per_roi=100)
        
        # Check that timestamps are datetime objects
        assert dataset['timestamp'].dtype == 'datetime64[ns]' or isinstance(dataset['timestamp'].iloc[0], datetime)
        
        # Check that timestamps are unique (or mostly unique given multiple ROIs)
        assert len(dataset['timestamp'].unique()) > 50
    
    def test_reproducibility_with_seed(self):
        """Test that same seed produces same dataset"""
        generator1 = DatasetGenerator(random_seed=42)
        dataset1 = generator1.generate_dataset(num_records_per_roi=100)
        
        generator2 = DatasetGenerator(random_seed=42)
        dataset2 = generator2.generate_dataset(num_records_per_roi=100)
        
        # Datasets should be identical
        pd.testing.assert_frame_equal(dataset1.reset_index(drop=True), dataset2.reset_index(drop=True))
    
    def test_different_seeds_produce_different_data(self):
        """Test that different seeds produce different datasets"""
        generator1 = DatasetGenerator(random_seed=42)
        dataset1 = generator1.generate_dataset(num_records_per_roi=100)
        
        generator2 = DatasetGenerator(random_seed=123)
        dataset2 = generator2.generate_dataset(num_records_per_roi=100)
        
        # Datasets should be different
        assert not dataset1['avg_power_consumption'].equals(dataset2['avg_power_consumption'])
