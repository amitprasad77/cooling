/**
 * Core TypeScript interfaces for the Datacenter Cooling Dashboard
 */

// Region identifiers for datacenter zones
export type RegionId = 'ROI_A' | 'ROI_B' | 'ROI_C' | 'ROI_D';

// Cooling action types from ML predictions
export type CoolingActionType = 'increase_cooling' | 'decrease_cooling' | 'maintain_cooling';

/**
 * Represents a single sensor data snapshot for a region
 */
export interface SensorReading {
    region_id: RegionId;
    temperature: number;          // Celsius
    humidity: number;             // Percentage (0-100)
    power_consumption: number;    // Watts (non-negative)
    cooling_setpoint: number;     // Celsius
    timestamp: string;            // ISO 8601 format
}

/**
 * Represents an ML prediction for cooling adjustment
 */
export interface CoolingAction {
    action: CoolingActionType;
    confidence?: number;          // Optional confidence score
}

/**
 * Extended cooling action with metadata for storage and display
 */
export interface CoolingActionRecord {
    region_id: string;
    action: CoolingActionType;
    timestamp: Date;
    sensor_reading: SensorReading;  // The reading that triggered this prediction
}

/**
 * Time-series data point for trend visualization
 */
export interface HistoricalDataPoint {
    timestamp: Date;
    temperature: number;
    humidity: number;
    power_consumption: number;
    cooling_setpoint: number;
}

/**
 * Represents a system alert for a region
 */
export interface Alert {
    type: 'high_temperature' | 'high_humidity';
    severity: 'warning' | 'critical';
    message: string;
    timestamp: Date;
}

/**
 * System-wide aggregate calculations
 */
export interface AggregateMetrics {
    averageTemperature: number;
    averageHumidity: number;
    totalPowerConsumption: number;
    activeAlertCount: number;
}

/**
 * Specifies a time window for historical data queries
 */
export interface TimeRange {
    start: Date;
    end: Date;
}

// Predefined time range options
export type TimeRangePreset = '1h' | '6h' | '24h' | '7d' | '30d' | 'custom';

/**
 * Generic wrapper for API responses with error handling
 */
export interface APIResponse<T> {
    success: boolean;
    data?: T;
    error?: {
        type: 'network_error' | 'validation_error' | 'server_error' | 'timeout_error';
        message: string;
        details?: any;
    };
}

/**
 * Combined sensor data and metadata for a region
 */
export interface RegionSensorData {
    region_id: string;
    current_reading: SensorReading | null;
    last_updated: Date | null;
    alerts: Alert[];
    latest_prediction: CoolingActionRecord | null;
}
