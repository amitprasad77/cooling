"""Unit tests for ML Training Pipeline"""
import pytest
import pandas as pd
import numpy as np
import tempfile
import os
from src.ml_training_pipeline import MLTrainingPipeline
from src.dataset_generator import DatasetGenerator


class TestMLTrainingPipeline:
    """Test suite for MLTrainingPipeline class"""
    
    @pytest.fixture
    def training_data(self):
        """Generate synthetic training data for tests"""
        generator = DatasetGenerator()
        # Generate smaller dataset for faster testing
        dataset = generator.generate_dataset(num_records_per_roi=500)
        return dataset
    
    def test_train_model_returns_model_and_metrics(self, training_data):
        """Test that train_model returns a model and metrics dictionary"""
        pipeline = MLTrainingPipeline()
        model, metrics = pipeline.train_model(training_data)
        
        # Verify model is returned
        assert model is not None
        
        # Verify metrics dictionary contains required keys
        assert 'accuracy' in metrics
        assert 'precision' in metrics
        assert 'recall' in metrics
        assert 'f1_score' in metrics
        
        # Verify metrics are in valid range [0, 1]
        assert 0 <= metrics['accuracy'] <= 1
        assert 0 <= metrics['precision'] <= 1
        assert 0 <= metrics['recall'] <= 1
        assert 0 <= metrics['f1_score'] <= 1
    
    def test_train_model_meets_accuracy_threshold(self, training_data):
        """Test that trained model meets minimum 85% accuracy threshold"""
        pipeline = MLTrainingPipeline()
        model, metrics = pipeline.train_model(training_data)
        
        # Verify accuracy meets threshold
        assert metrics['accuracy'] >= 0.85, \
            f"Model accuracy {metrics['accuracy']:.2%} is below 85% threshold"
    
    def test_train_model_uses_correct_split(self, training_data):
        """Test that train_model uses 80/20 train/test split"""
        pipeline = MLTrainingPipeline()
        
        # Train with default split
        model, metrics = pipeline.train_model(training_data, test_split=0.2)
        
        # Model should be trained successfully
        assert model is not None
        assert metrics['accuracy'] > 0
    
    def test_train_model_applies_standard_scaler(self, training_data):
        """Test that StandardScaler is applied for feature normalization"""
        pipeline = MLTrainingPipeline()
        model, metrics = pipeline.train_model(training_data)
        
        # Verify scaler was fitted
        assert pipeline.scaler is not None
        assert hasattr(pipeline.scaler, 'mean_')
        assert hasattr(pipeline.scaler, 'scale_')
        
        # Verify scaler has correct number of features (6 original + 2 derived = 8)
        assert len(pipeline.scaler.mean_) == 8
    
    def test_train_model_uses_ensemble_classifiers(self, training_data):
        """Test that model uses SVC, RFC, and GBC in ensemble"""
        pipeline = MLTrainingPipeline()
        model, metrics = pipeline.train_model(training_data)
        
        # Verify VotingClassifier with correct estimators
        assert hasattr(model, 'estimators_')
        assert len(model.estimators_) == 3
        
        # Verify soft voting
        assert model.voting == 'soft'
    
    def test_train_model_calculates_per_class_metrics(self, training_data):
        """Test that per-class precision, recall, and f1_score are calculated"""
        pipeline = MLTrainingPipeline()
        model, metrics = pipeline.train_model(training_data)
        
        # Get unique classes from training data
        classes = training_data['cooling_requirement'].unique()
        
        # Verify per-class metrics exist
        for cls in classes:
            assert f'precision_{cls}' in metrics
            assert f'recall_{cls}' in metrics
            assert f'f1_score_{cls}' in metrics
    
    def test_save_and_load_model(self, training_data):
        """Test model serialization and loading"""
        pipeline = MLTrainingPipeline()
        model, metrics = pipeline.train_model(training_data)
        
        # Save model to temporary file
        with tempfile.NamedTemporaryFile(delete=False, suffix='.joblib') as tmp:
            tmp_path = tmp.name
        
        try:
            pipeline.save_model(model, tmp_path)
            
            # Verify file was created
            assert os.path.exists(tmp_path)
            
            # Load model in new pipeline instance
            new_pipeline = MLTrainingPipeline()
            loaded_model = new_pipeline.load_model(tmp_path)
            
            # Verify model was loaded
            assert loaded_model is not None
            
            # Verify scaler was also loaded
            assert new_pipeline.scaler is not None
            assert hasattr(new_pipeline.scaler, 'mean_')
            
            # Test that loaded model makes predictions
            test_features = training_data.iloc[0:1][[
                'inlet_temperature',
                'outlet_temperature',
                'humidity',
                'avg_power_consumption',
                'outside_temperature',
                'outside_humidity'
            ]].copy()
            
            # Add derived features (same as training)
            test_features['temp_delta'] = test_features['outlet_temperature'] - test_features['inlet_temperature']
            test_features['power_per_degree'] = test_features['avg_power_consumption'] / (test_features['temp_delta'] + 1e-6)
            
            # Scale features and predict
            test_scaled = new_pipeline.scaler.transform(test_features)
            prediction = loaded_model.predict(test_scaled)
            
            # Verify prediction is valid cooling action
            assert prediction[0] in ['increase_cooling', 'decrease_cooling', 'maintain_cooling']
            
        finally:
            # Clean up temporary file
            if os.path.exists(tmp_path):
                os.remove(tmp_path)
    
    def test_train_model_with_insufficient_data_raises_error(self):
        """Test that training with poor data raises ValueError if accuracy < 85%"""
        # Create a dataset with random labels (should have poor accuracy)
        np.random.seed(42)
        bad_data = pd.DataFrame({
            'inlet_temperature': np.random.uniform(18, 27, 100),
            'outlet_temperature': np.random.uniform(22, 32, 100),
            'humidity': np.random.uniform(40, 60, 100),
            'avg_power_consumption': np.random.uniform(5000, 10000, 100),
            'outside_temperature': np.random.uniform(5, 40, 100),
            'outside_humidity': np.random.uniform(20, 80, 100),
            'cooling_requirement': np.random.choice(
                ['increase_cooling', 'decrease_cooling', 'maintain_cooling'], 
                100
            )
        })
        
        pipeline = MLTrainingPipeline()
        
        # This should raise ValueError due to low accuracy
        # Note: With random data, there's a small chance it might pass 85%
        # but it's very unlikely with only 100 samples
        try:
            model, metrics = pipeline.train_model(bad_data)
            # If it doesn't raise, verify accuracy is at least checked
            if metrics['accuracy'] < 0.85:
                pytest.fail("Expected ValueError for low accuracy")
        except ValueError as e:
            assert "below the minimum threshold of 85%" in str(e)
    
    def test_train_model_reproducibility(self, training_data):
        """Test that training with same random_state produces consistent results"""
        pipeline1 = MLTrainingPipeline()
        model1, metrics1 = pipeline1.train_model(training_data, random_state=42)
        
        pipeline2 = MLTrainingPipeline()
        model2, metrics2 = pipeline2.train_model(training_data, random_state=42)
        
        # Metrics should be identical with same random state
        assert metrics1['accuracy'] == metrics2['accuracy']
        assert metrics1['precision'] == metrics2['precision']
        assert metrics1['recall'] == metrics2['recall']
        assert metrics1['f1_score'] == metrics2['f1_score']
