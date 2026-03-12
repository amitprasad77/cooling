/**
 * Alert generation utilities for datacenter monitoring
 * Creates alerts based on sensor reading thresholds
 */

import type { SensorReading, Alert } from '../types';

/**
 * Generates alerts for a sensor reading based on threshold violations
 * 
 * Alert Thresholds:
 * - High temperature: temperature > 30°C
 * - High humidity: humidity > 70%
 * 
 * Requirements: 5.6, 5.7
 * 
 * @param reading - Sensor reading to check for threshold violations
 * @returns Array of Alert objects (may be empty if no thresholds exceeded)
 */
export function generateAlerts(reading: SensorReading): Alert[] {
    const alerts: Alert[] = [];
    const now = new Date();

    // Check for high temperature (> 30°C)
    if (reading.temperature > 30) {
        alerts.push({
            type: 'high_temperature',
            severity: 'warning',
            message: `High temperature detected in ${reading.region_id}: ${reading.temperature.toFixed(1)}°C (threshold: 30°C)`,
            timestamp: now
        });
    }

    // Check for high humidity (> 70%)
    if (reading.humidity > 70) {
        alerts.push({
            type: 'high_humidity',
            severity: 'warning',
            message: `High humidity detected in ${reading.region_id}: ${reading.humidity.toFixed(1)}% (threshold: 70%)`,
            timestamp: now
        });
    }

    return alerts;
}
