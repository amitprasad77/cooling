/**
 * Calculation utilities for aggregate metrics
 * Computes system-wide statistics across all datacenter regions
 */

import type { SensorReading, AggregateMetrics } from '../types';

/**
 * Calculates aggregate metrics across all regions
 * 
 * Computes:
 * - Average temperature across all regions
 * - Average humidity across all regions
 * - Total power consumption across all regions
 * 
 * Handles cases with missing or null sensor data by:
 * - Filtering out null/undefined readings
 * - Returning 0 for averages if no valid readings exist
 * - Returning 0 for total power if no valid readings exist
 * 
 * Requirements: 5.3, 5.4, 5.5
 * 
 * @param readings - Array of sensor readings from all regions (may contain null values)
 * @returns AggregateMetrics with calculated averages and totals
 */
export function calculateAggregateMetrics(
    readings: (SensorReading | null | undefined)[]
): AggregateMetrics {
    // Filter out null and undefined readings
    const validReadings = readings.filter(
        (reading): reading is SensorReading => reading !== null && reading !== undefined
    );

    // Handle case with no valid readings
    if (validReadings.length === 0) {
        return {
            averageTemperature: 0,
            averageHumidity: 0,
            totalPowerConsumption: 0,
            activeAlertCount: 0
        };
    }

    // Calculate average temperature
    const totalTemperature = validReadings.reduce(
        (sum, reading) => sum + reading.temperature,
        0
    );
    const averageTemperature = totalTemperature / validReadings.length;

    // Calculate average humidity
    const totalHumidity = validReadings.reduce(
        (sum, reading) => sum + reading.humidity,
        0
    );
    const averageHumidity = totalHumidity / validReadings.length;

    // Calculate total power consumption
    const totalPowerConsumption = validReadings.reduce(
        (sum, reading) => sum + reading.power_consumption,
        0
    );

    return {
        averageTemperature,
        averageHumidity,
        totalPowerConsumption,
        activeAlertCount: 0 // Will be calculated by alert generation logic
    };
}
