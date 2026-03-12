"""ML Predictor for Real-Time Cooling Action Predictions"""
import numpy as np
from typing import Tuple, Optional
import joblib
import os


class ModelNotFoundError(Exception):
    """Raised when the ML model file is not found."""
    pass


class MLPredictor:
    """
    ML Predictor for real-time cooling action predictions.
    
    Provides real-time cooling action predictions based on current environmental
    conditions using a pre-trained ensemble classifier. Implements lazy loading
    for optimal startup performance.
    """
    
    def __init__(self, model_path: str):
        """
        Initialize predictor with trained model path.
        
        Args:
            model_path: Path to the trained model file (.joblib)
        """
        self.model_path = model_path
        self._model = None
        self._scaler = None
        
    def _load_model(self) -> None:
        """
        Lazy load the model and scaler from disk.
        
        Raises:
            ModelNotFoundError: If model file is not found at the specified path
        """
        if not os.path.exists(self.model_path):
            raise ModelNotFoundError(
                f"Model file not found at '{self.model_path}'. "
                f"Please train a model first using MLTrainingPipeline.train_model() "
                f"and save it using MLTrainingPipeline.save_model()."
            )
        
        try:
            model_bundle = joblib.load(self.model_path)
            self._model = model_bundle['model']
            self._scaler = model_bundle['scaler']
        except Exception as e:
            raise ModelNotFoundError(
                f"Failed to load model from '{self.model_path}': {str(e)}"
            )
    
    def predict(
        self,
        inlet_temp: float,
        outlet_temp: float,
        humidity: float,
        power: float,
        outside_temp: float,
        outside_humidity: float
    ) -> Tuple[str, float]:
        """
        Predict cooling action for given environmental conditions.
        
        Args:
            inlet_temp: Inlet temperature in Celsius
            outlet_temp: Outlet temperature in Celsius
            humidity: Humidity percentage
            power: Average power consumption in Watts
            outside_temp: Outside temperature in Celsius
            outside_humidity: Outside humidity percentage
            
        Returns:
            Tuple of (cooling_action, confidence)
            cooling_action: One of 'increase_cooling', 'decrease_cooling', 'maintain_cooling'
            confidence: Probability score [0.0, 1.0]
            
        Raises:
            ModelNotFoundError: If model file is missing
        """
        # Lazy load model on first prediction
        if self._model is None:
            self._load_model()
        
        # Prepare input features in the same order as training
        # Order: inlet_temperature, outlet_temperature, humidity, 
        #        avg_power_consumption, outside_temperature, outside_humidity
        features = np.array([[
            inlet_temp,
            outlet_temp,
            humidity,
            power,
            outside_temp,
            outside_humidity
        ]])
        
        # Add derived features (same as training)
        temp_delta = outlet_temp - inlet_temp
        power_per_degree = power / (temp_delta + 1e-6)
        
        # Append derived features
        derived_features = np.array([[temp_delta, power_per_degree]])
        features = np.hstack([features, derived_features])
        
        # Apply StandardScaler transformation (same as training)
        features_scaled = self._scaler.transform(features)
        
        # Get prediction
        prediction = self._model.predict(features_scaled)[0]
        
        # Get confidence score (probability of predicted class)
        probabilities = self._model.predict_proba(features_scaled)[0]
        
        # Find the index of the predicted class
        classes = self._model.classes_
        predicted_class_idx = np.where(classes == prediction)[0][0]
        confidence = probabilities[predicted_class_idx]
        
        return prediction, float(confidence)
