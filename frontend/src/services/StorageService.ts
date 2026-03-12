/**
 * StorageService - Manages local storage for historical data persistence
 * 
 * This service provides methods for:
 * - Storing sensor readings to localStorage
 * - Storing cooling actions to localStorage
 * - Retrieving historical data for time ranges
 * - Pruning old data to maintain performance (max 1000 points per region)
 * 
 * Handles QuotaExceededError with automatic pruning and retry
 * Handles JSON parse errors with data reset
 */

import { SensorReading, CoolingActionRecord, HistoricalDataPoint, TimeRange } from '../types';

// Storage keys for localStorage
const STORAGE_PREFIX = 'datacenter_cooling_';
const READINGS_KEY = (regionId: string) => `${STORAGE_PREFIX}readings_${regionId}`;
const ACTIONS_KEY = (regionId: string) => `${STORAGE_PREFIX}actions_${regionId}`;

// Maximum data points per region before pruning
const MAX_DATA_POINTS = 1000;

class StorageService {
    /**
     * Store sensor reading to localStorage
     * Automatically prunes old data if storage quota is exceeded
     * 
     * @param regionId - Region identifier
     * @param reading - Sensor reading to store
     */
    saveSensorReading(regionId: string, reading: SensorReading): void {
        try {
            const key = READINGS_KEY(regionId);
            const existingData = this.getStoredReadings(regionId);

            // Add new reading
            existingData.push(reading);

            // Save to localStorage
            this.saveToStorage(key, existingData);
        } catch (error) {
            if (this.isQuotaExceededError(error)) {
                console.warn('Storage quota exceeded. Pruning old data and retrying...');

                // Prune old data and retry
                this.pruneOldData(regionId, MAX_DATA_POINTS);

                // Retry save
                try {
                    const key = READINGS_KEY(regionId);
                    const existingData = this.getStoredReadings(regionId);
                    existingData.push(reading);
                    this.saveToStorage(key, existingData);
                } catch (retryError) {
                    console.error('Failed to save sensor reading after pruning:', retryError);
                }
            } else {
                console.error('Error saving sensor reading:', error);
            }
        }
    }

    /**
     * Store cooling action to localStorage
     * Automatically prunes old data if storage quota is exceeded
     * 
     * @param regionId - Region identifier
     * @param action - Cooling action record to store
     */
    saveCoolingAction(regionId: string, action: CoolingActionRecord): void {
        try {
            const key = ACTIONS_KEY(regionId);
            const existingData = this.getStoredActions(regionId);

            // Add new action (convert Date to ISO string for storage)
            const storableAction = {
                ...action,
                timestamp: action.timestamp.toISOString(),
            };
            existingData.push(storableAction);

            // Save to localStorage
            this.saveToStorage(key, existingData);
        } catch (error) {
            if (this.isQuotaExceededError(error)) {
                console.warn('Storage quota exceeded. Pruning old data and retrying...');

                // Prune old data and retry
                this.pruneOldData(regionId, MAX_DATA_POINTS);

                // Retry save
                try {
                    const key = ACTIONS_KEY(regionId);
                    const existingData = this.getStoredActions(regionId);
                    const storableAction = {
                        ...action,
                        timestamp: action.timestamp.toISOString(),
                    };
                    existingData.push(storableAction);
                    this.saveToStorage(key, existingData);
                } catch (retryError) {
                    console.error('Failed to save cooling action after pruning:', retryError);
                }
            } else {
                console.error('Error saving cooling action:', error);
            }
        }
    }

    /**
     * Retrieve historical sensor data for a region within a time range
     * 
     * @param regionId - Region identifier
     * @param timeRange - Time range to filter data
     * @returns Array of historical data points within the time range
     */
    getHistoricalData(regionId: string, timeRange: TimeRange): HistoricalDataPoint[] {
        const readings = this.getStoredReadings(regionId);

        // Filter by time range and convert to HistoricalDataPoint format
        return readings
            .map(reading => ({
                timestamp: new Date(reading.timestamp),
                temperature: reading.temperature,
                humidity: reading.humidity,
                power_consumption: reading.power_consumption,
                cooling_setpoint: reading.cooling_setpoint,
            }))
            .filter(point =>
                point.timestamp >= timeRange.start &&
                point.timestamp <= timeRange.end
            );
    }

    /**
     * Retrieve cooling actions for a region within a time range
     * 
     * @param regionId - Region identifier
     * @param timeRange - Time range to filter actions
     * @returns Array of cooling action records within the time range
     */
    getCoolingActions(regionId: string, timeRange: TimeRange): CoolingActionRecord[] {
        const actions = this.getStoredActions(regionId);

        // Filter by time range and convert timestamp strings back to Date objects
        return actions
            .map(action => ({
                ...action,
                timestamp: new Date(action.timestamp),
            }))
            .filter(action =>
                action.timestamp >= timeRange.start &&
                action.timestamp <= timeRange.end
            );
    }

    /**
     * Prune old data to limit data points per region
     * Keeps the most recent maxPoints data points
     * 
     * @param regionId - Region identifier
     * @param maxPoints - Maximum number of data points to keep
     */
    pruneOldData(regionId: string, maxPoints: number): void {
        try {
            // Prune sensor readings
            const readingsKey = READINGS_KEY(regionId);
            const readings = this.getStoredReadings(regionId);

            if (readings.length > maxPoints) {
                // Keep only the most recent maxPoints readings
                const prunedReadings = readings.slice(-maxPoints);
                this.saveToStorage(readingsKey, prunedReadings);
                console.log(`Pruned ${readings.length - maxPoints} old sensor readings for ${regionId}`);
            }

            // Prune cooling actions
            const actionsKey = ACTIONS_KEY(regionId);
            const actions = this.getStoredActions(regionId);

            if (actions.length > maxPoints) {
                // Keep only the most recent maxPoints actions
                const prunedActions = actions.slice(-maxPoints);
                this.saveToStorage(actionsKey, prunedActions);
                console.log(`Pruned ${actions.length - maxPoints} old cooling actions for ${regionId}`);
            }
        } catch (error) {
            console.error('Error pruning old data:', error);
        }
    }

    /**
     * Get stored sensor readings for a region
     * Handles JSON parse errors by resetting data
     * 
     * @param regionId - Region identifier
     * @returns Array of sensor readings
     */
    private getStoredReadings(regionId: string): SensorReading[] {
        const key = READINGS_KEY(regionId);
        try {
            const data = localStorage.getItem(key);
            if (!data) {
                return [];
            }
            return JSON.parse(data) as SensorReading[];
        } catch (error) {
            console.error('Error parsing stored readings. Resetting data.', error);
            // Reset corrupted data
            localStorage.removeItem(key);
            return [];
        }
    }

    /**
     * Get stored cooling actions for a region
     * Handles JSON parse errors by resetting data
     * 
     * @param regionId - Region identifier
     * @returns Array of cooling action records
     */
    private getStoredActions(regionId: string): any[] {
        const key = ACTIONS_KEY(regionId);
        try {
            const data = localStorage.getItem(key);
            if (!data) {
                return [];
            }
            return JSON.parse(data) as any[];
        } catch (error) {
            console.error('Error parsing stored actions. Resetting data.', error);
            // Reset corrupted data
            localStorage.removeItem(key);
            return [];
        }
    }

    /**
     * Save data to localStorage
     * 
     * @param key - Storage key
     * @param data - Data to store
     */
    private saveToStorage(key: string, data: any): void {
        localStorage.setItem(key, JSON.stringify(data));
    }

    /**
     * Check if error is a QuotaExceededError
     * 
     * @param error - Error to check
     * @returns true if error is QuotaExceededError
     */
    private isQuotaExceededError(error: unknown): boolean {
        return (
            error instanceof DOMException &&
            (error.name === 'QuotaExceededError' ||
                error.name === 'NS_ERROR_DOM_QUOTA_REACHED')
        );
    }
}

// Export singleton instance
export const storageService = new StorageService();
export default storageService;
