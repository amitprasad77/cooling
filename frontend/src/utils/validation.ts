/**
 * Input validation utilities for sensor data
 * Validates sensor readings before submission to ensure data integrity
 */

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

/**
 * Validates sensor input data according to requirements 2.6, 2.7, 2.8
 * 
 * Validation rules:
 * - temperature: must be numeric
 * - humidity: must be numeric and between 0 and 100
 * - power_consumption: must be numeric and non-negative (>= 0)
 * - cooling_setpoint: must be numeric
 * 
 * @param input - Partial sensor reading data to validate
 * @returns ValidationResult with isValid flag and array of error messages
 */
export function validateSensorInput(input: {
    temperature?: any;
    humidity?: any;
    power_consumption?: any;
    cooling_setpoint?: any;
}): ValidationResult {
    const errors: string[] = [];

    // Validate temperature (must be numeric)
    if (input.temperature === undefined || input.temperature === null || input.temperature === '') {
        errors.push('Temperature is required');
    } else if (typeof input.temperature !== 'number' || isNaN(input.temperature)) {
        errors.push('Temperature must be a number');
    }

    // Validate humidity (must be numeric and 0-100)
    if (input.humidity === undefined || input.humidity === null || input.humidity === '') {
        errors.push('Humidity is required');
    } else if (typeof input.humidity !== 'number' || isNaN(input.humidity)) {
        errors.push('Humidity must be a number');
    } else if (input.humidity < 0 || input.humidity > 100) {
        errors.push('Humidity must be between 0 and 100');
    }

    // Validate power_consumption (must be numeric and >= 0)
    if (input.power_consumption === undefined || input.power_consumption === null || input.power_consumption === '') {
        errors.push('Power consumption is required');
    } else if (typeof input.power_consumption !== 'number' || isNaN(input.power_consumption)) {
        errors.push('Power consumption must be a number');
    } else if (input.power_consumption < 0) {
        errors.push('Power consumption must be non-negative');
    }

    // Validate cooling_setpoint (must be numeric)
    if (input.cooling_setpoint === undefined || input.cooling_setpoint === null || input.cooling_setpoint === '') {
        errors.push('Cooling setpoint is required');
    } else if (typeof input.cooling_setpoint !== 'number' || isNaN(input.cooling_setpoint)) {
        errors.push('Cooling setpoint must be a number');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
}
