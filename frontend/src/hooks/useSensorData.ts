/**
 * useSensorData Hook
 * 
 * Custom React hook that manages sensor data state for all datacenter regions.
 * 
 * Features:
 * - Maintains state for sensor readings per region
 * - Tracks last updated timestamp per region
 * - Calculates and stores alerts using generateAlerts()
 * - Provides updateSensorData() function to update readings and persist to StorageService
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 4.1, 5.6, 5.7, 5.8
 */

import { useState, useCallback } from 'react';
import type { SensorReading, Alert } from '../types';
import { generateAlerts } from '../utils/alerts';
import { storageService } from '../services/StorageService';

interface UseSensorDataReturn {
    sensorData: Record<string, SensorReading | null>;
    updateSensorData: (regionId: string, reading: SensorReading) => void;
    lastUpdated: Record<string, Date | null>;
    alerts: Record<string, Alert[]>;
}

/**
 * Hook for managing sensor data state across all regions
 * 
 * @returns Object containing sensor data state and update function
 */
export function useSensorData(): UseSensorDataReturn {
    // State for sensor readings per region
    const [sensorData, setSensorData] = useState<Record<string, SensorReading | null>>({
        ROI_A: null,
        ROI_B: null,
        ROI_C: null,
        ROI_D: null,
    });

    // State for last updated timestamp per region
    const [lastUpdated, setLastUpdated] = useState<Record<string, Date | null>>({
        ROI_A: null,
        ROI_B: null,
        ROI_C: null,
        ROI_D: null,
    });

    // State for alerts per region
    const [alerts, setAlerts] = useState<Record<string, Alert[]>>({
        ROI_A: [],
        ROI_B: [],
        ROI_C: [],
        ROI_D: [],
    });

    /**
     * Update sensor data for a specific region
     * - Updates sensor reading state
     * - Updates last updated timestamp
     * - Calculates and updates alerts
     * - Persists reading to StorageService
     * 
     * @param regionId - Region identifier
     * @param reading - New sensor reading
     */
    const updateSensorData = useCallback((regionId: string, reading: SensorReading) => {
        const now = new Date();

        // Update sensor data
        setSensorData(prev => ({
            ...prev,
            [regionId]: reading,
        }));

        // Update last updated timestamp
        setLastUpdated(prev => ({
            ...prev,
            [regionId]: now,
        }));

        // Calculate and update alerts
        const newAlerts = generateAlerts(reading);
        setAlerts(prev => ({
            ...prev,
            [regionId]: newAlerts,
        }));

        // Persist to storage
        storageService.saveSensorReading(regionId, reading);
    }, []);

    return {
        sensorData,
        updateSensorData,
        lastUpdated,
        alerts,
    };
}

export default useSensorData;
