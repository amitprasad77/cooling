"""ML Training Pipeline for Smart Data Center Cooling System"""
import pandas as pd
import numpy as np
from typing import Tuple, Dict
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, VotingClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score
import joblib


class MLTrainingPipeline:
    """
    ML Training Pipeline for ensemble classifier training.
    
    Trains an ensemble model combining SVC, RandomForestClassifier, and 
    GradientBoostingClassifier using soft voting for cooling action prediction.
    """
    
    def __init__(self):
        """Initialize the ML training pipeline."""
        self.scaler = StandardScaler()
        self.model = None
        
    def train_model(
        self,
        training_data: pd.DataFrame,
        test_split: float = 0.2,
        random_state: int = 42
    ) -> Tuple[VotingClassifier, Dict[str, float]]:
        """
        Train ensemble model and return trained classifier with metrics.
        
        Args:
            training_data: DataFrame with features and cooling_requirement labels
            test_split: Fraction of data for testing (default 0.2 for 80/20 split)
            random_state: Random seed for reproducibility
            
        Returns:
            Tuple of (trained_model, metrics_dict)
            metrics_dict contains: accuracy, precision, recall, f1_score per class
            
        Raises:
            ValueError: If accuracy is below 85% threshold
        """
        # Define feature columns
        feature_columns = [
            'inlet_temperature',
            'outlet_temperature', 
            'humidity',
            'avg_power_consumption',
            'outside_temperature',
            'outside_humidity'
        ]
        
        # Extract features and target
        X = training_data[feature_columns].copy()
        y = training_data['cooling_requirement']
        
        # Add derived features to help the model
        X['temp_delta'] = X['outlet_temperature'] - X['inlet_temperature']
        X['power_per_degree'] = X['avg_power_consumption'] / (X['temp_delta'] + 1e-6)  # Avoid division by zero
        
        # Split data 80/20 for training/testing
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=test_split, random_state=random_state, stratify=y
        )
        
        # Apply StandardScaler for feature normalization
        X_train_scaled = self.scaler.fit_transform(X_train)
        X_test_scaled = self.scaler.transform(X_test)
        
        # Create ensemble components with optimized hyperparameters
        svc = SVC(kernel='rbf', probability=True, C=10.0, gamma='scale', random_state=random_state)
        rfc = RandomForestClassifier(n_estimators=300, max_depth=20, min_samples_split=3, min_samples_leaf=1, random_state=random_state)
        gbc = GradientBoostingClassifier(n_estimators=200, learning_rate=0.15, max_depth=8, min_samples_split=3, random_state=random_state)
        
        # Configure VotingClassifier with soft voting
        self.model = VotingClassifier(
            estimators=[
                ('svc', svc),
                ('rfc', rfc),
                ('gbc', gbc)
            ],
            voting='soft'
        )
        
        # Train the ensemble model
        self.model.fit(X_train_scaled, y_train)
        
        # Make predictions on test set
        y_pred = self.model.predict(X_test_scaled)
        
        # Calculate metrics
        accuracy = accuracy_score(y_test, y_pred)
        precision = precision_score(y_test, y_pred, average='weighted', zero_division=0)
        recall = recall_score(y_test, y_pred, average='weighted', zero_division=0)
        f1 = f1_score(y_test, y_pred, average='weighted', zero_division=0)
        
        # Validate minimum 85% accuracy threshold
        if accuracy < 0.85:
            raise ValueError(
                f"Model accuracy {accuracy:.2%} is below the minimum threshold of 85%. "
                f"Please review the training data or model configuration."
            )
        
        # Prepare metrics dictionary
        metrics = {
            'accuracy': accuracy,
            'precision': precision,
            'recall': recall,
            'f1_score': f1
        }
        
        # Add per-class metrics
        classes = sorted(y.unique())
        for i, cls in enumerate(classes):
            precision_per_class = precision_score(y_test, y_pred, labels=[cls], average=None, zero_division=0)
            recall_per_class = recall_score(y_test, y_pred, labels=[cls], average=None, zero_division=0)
            f1_per_class = f1_score(y_test, y_pred, labels=[cls], average=None, zero_division=0)
            
            metrics[f'precision_{cls}'] = precision_per_class[0] if len(precision_per_class) > 0 else 0.0
            metrics[f'recall_{cls}'] = recall_per_class[0] if len(recall_per_class) > 0 else 0.0
            metrics[f'f1_score_{cls}'] = f1_per_class[0] if len(f1_per_class) > 0 else 0.0
        
        return self.model, metrics
    
    def save_model(self, model: VotingClassifier, filepath: str) -> None:
        """
        Save trained model and scaler to disk using joblib.
        
        Args:
            model: Trained VotingClassifier model
            filepath: Path where model should be saved
        """
        # Bundle model and scaler together
        model_bundle = {
            'model': model,
            'scaler': self.scaler
        }
        joblib.dump(model_bundle, filepath)
    
    def load_model(self, filepath: str) -> VotingClassifier:
        """
        Load trained model from disk.
        
        Args:
            filepath: Path to saved model file
            
        Returns:
            Loaded VotingClassifier model
        """
        model_bundle = joblib.load(filepath)
        self.model = model_bundle['model']
        self.scaler = model_bundle['scaler']
        return self.model
