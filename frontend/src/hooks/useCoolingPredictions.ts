/**
 * useCoolingPredictions Hook
 * 
 * Custom React hook that manages cooling prediction state for all datacenter regions.
 * 
 * Features:
 * - Maintains state for predictions per region
 * - Tracks loading state per region
 * - Tracks errors per region
 * - Provides requestPrediction() function that calls APIService and persists to StorageService
 * 
 * Requirements: 3.1, 3.2, 3.5, 3.6, 4.2
 */

import { useState, useCallback } from 'react';
import type { SensorReading, CoolingActionRecord } from '../types';
import { apiService } from '../services/APIService';
import { storageService } from '../services/StorageService';

interface UseCoolingPredictionsReturn {
    predictions: Record<string, CoolingActionRecord | null>;
    requestPrediction: (regionId: string, reading: SensorReading) => Promise<void>;
    isLoading: Record<string, boolean>;
    errors: Record<string, string | null>;
}

/**
 * Hook for managing cooling prediction state across all regions
 * 
 * @returns Object containing prediction state, request function, loading states, and errors
 */
export function useCoolingPredictions(): UseCoolingPredictionsReturn {
    // State for predictions per region
    const [predictions, setPredictions] = useState<Record<string, CoolingActionRecord | null>>({
        ROI_A: null,
        ROI_B: null,
        ROI_C: null,
        ROI_D: null,
    });

    // State for loading status per region
    const [isLoading, setIsLoading] = useState<Record<string, boolean>>({
        ROI_A: false,
        ROI_B: false,
        ROI_C: false,
        ROI_D: false,
    });

    // State for errors per region
    const [errors, setErrors] = useState<Record<string, string | null>>({
        ROI_A: null,
        ROI_B: null,
        ROI_C: null,
        ROI_D: null,
    });

    /**
     * Request cooling prediction for a specific region
     * - Sets loading state for the region
     * - Calls APIService to request prediction
     * - Updates prediction state on success
     * - Persists prediction to StorageService
     * - Updates error state on failure
     * - Clears loading state when complete
     * 
     * @param regionId - Region identifier
     * @param reading - Current sensor reading for prediction
     */
    const requestPrediction = useCallback(async (regionId: string, reading: SensorReading) => {
        // Set loading state
        setIsLoading(prev => ({
            ...prev,
            [regionId]: true,
        }));

        // Clear previous error
        setErrors(prev => ({
            ...prev,
            [regionId]: null,
        }));

        try {
            // Request prediction from API
            const response = await apiService.requestCoolingPrediction(reading);

            if (response.success && response.data) {
                // Create cooling action record
                const actionRecord: CoolingActionRecord = {
                    region_id: regionId,
                    action: response.data.action,
                    timestamp: new Date(),
                    sensor_reading: reading,
                };

                // Update prediction state
                setPredictions(prev => ({
                    ...prev,
                    [regionId]: actionRecord,
                }));

                // Persist to storage
                storageService.saveCoolingAction(regionId, actionRecord);
            } else {
                // Handle API error response
                const errorMessage = response.error?.message || 'Failed to get cooling prediction';
                setErrors(prev => ({
                    ...prev,
                    [regionId]: errorMessage,
                }));
            }
        } catch (error) {
            // Handle unexpected errors
            const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred';
            setErrors(prev => ({
                ...prev,
                [regionId]: errorMessage,
            }));
        } finally {
            // Clear loading state
            setIsLoading(prev => ({
                ...prev,
                [regionId]: false,
            }));
        }
    }, []);

    return {
        predictions,
        requestPrediction,
        isLoading,
        errors,
    };
}

export default useCoolingPredictions;
