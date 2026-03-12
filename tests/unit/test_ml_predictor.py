"""Unit tests for ML Predictor"""
import pytest
import numpy as np
import pandas as pd
import os
import tempfile
from src.ml_predictor import MLPredictor, ModelNotFoundError
from src.ml_training_pipeline import MLTrainingPipeline
from src.dataset_generator import DatasetGenerator


@pytest.fixture
def trained_model_path():
    """Create a trained model for testing."""
    # Generate synthetic dataset
    generator = DatasetGenerator()
    dataset = generator.generate_dataset(num_records_per_roi=1000)
    
    # Train model
    pipeline = MLTrainingPipeline()
    model, metrics = pipeline.train_model(dataset, test_split=0.2, random_state=42)
    
    # Save to temporary file
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.joblib')
    temp_file.close()
    pipeline.save_model(model, temp_file.name)
    
    yield temp_file.name
    
    # Cleanup
    if os.path.exists(temp_file.name):
        os.remove(temp_file.name)


def test_predictor_initialization():
    """Test predictor can be initialized with a model path."""
    predictor = MLPredictor(model_path='test_model.joblib')
    assert predictor.model_path == 'test_model.joblib'
    assert predictor._model is None  # Lazy loading - not loaded yet
    assert predictor._scaler is None


def test_predictor_model_not_found_error():
    """Test predictor raises ModelNotFoundError when model file is missing."""
    predictor = MLPredictor(model_path='nonexistent_model.joblib')
    
    with pytest.raises(ModelNotFoundError) as exc_info:
        predictor.predict(23.0, 28.0, 45.0, 8500.0, 15.0, 55.0)
    
    assert 'nonexistent_model.joblib' in str(exc_info.value)
    assert 'not found' in str(exc_info.value).lower()


def test_predictor_with_valid_model(trained_model_path):
    """Test prediction with a valid trained model."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # Make prediction
    cooling_action, confidence = predictor.predict(
        inlet_temp=25.0,
        outlet_temp=29.5,
        humidity=48.0,
        power=9200.0,
        outside_temp=18.0,
        outside_humidity=60.0
    )
    
    # Verify output types and values
    assert isinstance(cooling_action, str)
    assert cooling_action in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']
    assert isinstance(confidence, float)
    assert 0.0 <= confidence <= 1.0


def test_predictor_lazy_loading(trained_model_path):
    """Test that model is loaded lazily on first prediction."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # Model should not be loaded initially
    assert predictor._model is None
    assert predictor._scaler is None
    
    # Make first prediction
    predictor.predict(23.0, 28.0, 45.0, 8500.0, 15.0, 55.0)
    
    # Model should now be loaded
    assert predictor._model is not None
    assert predictor._scaler is not None


def test_predictor_multiple_predictions(trained_model_path):
    """Test that predictor can make multiple predictions without reloading."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # First prediction
    action1, conf1 = predictor.predict(23.0, 28.0, 45.0, 8500.0, 15.0, 55.0)
    model_ref = predictor._model
    
    # Second prediction
    action2, conf2 = predictor.predict(26.0, 30.0, 50.0, 10000.0, 20.0, 65.0)
    
    # Model should be the same instance (not reloaded)
    assert predictor._model is model_ref
    
    # Both predictions should be valid
    assert action1 in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']
    assert action2 in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']


def test_predictor_feature_scaling(trained_model_path):
    """Test that feature scaling is applied to input features."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # Make prediction with extreme values
    action, confidence = predictor.predict(
        inlet_temp=27.0,  # High temperature
        outlet_temp=32.0,
        humidity=60.0,
        power=12000.0,  # High power
        outside_temp=35.0,
        outside_humidity=80.0
    )
    
    # Should return a valid action (scaling should handle extreme values)
    assert action in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']
    assert 0.0 <= confidence <= 1.0


def test_predictor_output_domain(trained_model_path):
    """Test that predictor always returns one of the three valid cooling actions."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # Test with various input combinations
    test_cases = [
        (18.0, 22.0, 40.0, 5000.0, 10.0, 50.0),   # Low temp, low power
        (23.0, 28.0, 45.0, 8500.0, 15.0, 55.0),   # Medium conditions
        (27.0, 32.0, 60.0, 12000.0, 30.0, 70.0),  # High temp, high power
        (20.0, 25.0, 50.0, 7000.0, 20.0, 60.0),   # Moderate conditions
    ]
    
    for inputs in test_cases:
        action, confidence = predictor.predict(*inputs)
        assert action in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']
        assert 0.0 <= confidence <= 1.0


def test_predictor_confidence_score_range(trained_model_path):
    """Test that confidence scores are always in valid range [0.0, 1.0]."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # Make multiple predictions
    for _ in range(10):
        action, confidence = predictor.predict(
            inlet_temp=np.random.uniform(18, 27),
            outlet_temp=np.random.uniform(22, 32),
            humidity=np.random.uniform(40, 60),
            power=np.random.uniform(5000, 12000),
            outside_temp=np.random.uniform(5, 40),
            outside_humidity=np.random.uniform(20, 80)
        )
        assert 0.0 <= confidence <= 1.0


def test_predictor_response_time_performance(trained_model_path):
    """Test that predictions complete within performance requirements."""
    import time
    
    predictor = MLPredictor(model_path=trained_model_path)
    
    # Warm up (first prediction includes loading time)
    predictor.predict(23.0, 28.0, 45.0, 8500.0, 15.0, 55.0)
    
    # Measure prediction times
    times = []
    for _ in range(100):
        start = time.time()
        predictor.predict(
            inlet_temp=np.random.uniform(18, 27),
            outlet_temp=np.random.uniform(22, 32),
            humidity=np.random.uniform(40, 60),
            power=np.random.uniform(5000, 12000),
            outside_temp=np.random.uniform(5, 40),
            outside_humidity=np.random.uniform(20, 80)
        )
        elapsed = (time.time() - start) * 1000  # Convert to milliseconds
        times.append(elapsed)
    
    # Calculate 95th percentile
    p95 = np.percentile(times, 95)
    avg = np.mean(times)
    
    # Verify performance requirements
    # Target: <100ms for 95th percentile, requirement: <500ms
    assert p95 < 500, f"95th percentile ({p95:.2f}ms) exceeds 500ms requirement"
    
    # Print performance metrics for visibility
    print(f"\nPrediction Performance:")
    print(f"  Average: {avg:.2f}ms")
    print(f"  95th percentile: {p95:.2f}ms")
    print(f"  Max: {max(times):.2f}ms")


def test_predictor_accepts_six_features(trained_model_path):
    """Test that predictor accepts all six required environmental features."""
    predictor = MLPredictor(model_path=trained_model_path)
    
    # All six features should be accepted
    action, confidence = predictor.predict(
        inlet_temp=23.0,           # Feature 1
        outlet_temp=28.0,          # Feature 2
        humidity=45.0,             # Feature 3
        power=8500.0,              # Feature 4
        outside_temp=15.0,         # Feature 5
        outside_humidity=55.0      # Feature 6
    )
    
    assert action in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']
    assert 0.0 <= confidence <= 1.0
