/**
 * Unit tests for input validation functions
 */

import { describe, it, expect } from 'vitest';
import { validateSensorInput } from './validation';

describe('validateSensorInput', () => {
    describe('valid inputs', () => {
        it('should validate correct sensor input', () => {
            const result = validateSensorInput({
                temperature: 25.5,
                humidity: 60,
                power_consumption: 1500,
                cooling_setpoint: 22
            });

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should accept humidity at boundary values (0 and 100)', () => {
            const result1 = validateSensorInput({
                temperature: 20,
                humidity: 0,
                power_consumption: 1000,
                cooling_setpoint: 18
            });

            expect(result1.isValid).toBe(true);
            expect(result1.errors).toHaveLength(0);

            const result2 = validateSensorInput({
                temperature: 20,
                humidity: 100,
                power_consumption: 1000,
                cooling_setpoint: 18
            });

            expect(result2.isValid).toBe(true);
            expect(result2.errors).toHaveLength(0);
        });

        it('should accept power_consumption of 0', () => {
            const result = validateSensorInput({
                temperature: 20,
                humidity: 50,
                power_consumption: 0,
                cooling_setpoint: 18
            });

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });

        it('should accept negative temperature values', () => {
            const result = validateSensorInput({
                temperature: -10,
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 15
            });

            expect(result.isValid).toBe(true);
            expect(result.errors).toHaveLength(0);
        });
    });

    describe('invalid temperature', () => {
        it('should reject non-numeric temperature', () => {
            const result = validateSensorInput({
                temperature: 'not a number',
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Temperature must be a number');
        });

        it('should reject missing temperature', () => {
            const result = validateSensorInput({
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Temperature is required');
        });

        it('should reject null temperature', () => {
            const result = validateSensorInput({
                temperature: null,
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Temperature is required');
        });

        it('should reject empty string temperature', () => {
            const result = validateSensorInput({
                temperature: '',
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Temperature is required');
        });
    });

    describe('invalid humidity', () => {
        it('should reject non-numeric humidity', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 'fifty',
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Humidity must be a number');
        });

        it('should reject humidity below 0', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: -5,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Humidity must be between 0 and 100');
        });

        it('should reject humidity above 100', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 150,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Humidity must be between 0 and 100');
        });

        it('should reject missing humidity', () => {
            const result = validateSensorInput({
                temperature: 25,
                power_consumption: 1000,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Humidity is required');
        });
    });

    describe('invalid power_consumption', () => {
        it('should reject non-numeric power_consumption', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 50,
                power_consumption: 'high',
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Power consumption must be a number');
        });

        it('should reject negative power_consumption', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 50,
                power_consumption: -100,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Power consumption must be non-negative');
        });

        it('should reject missing power_consumption', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 50,
                cooling_setpoint: 20
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Power consumption is required');
        });
    });

    describe('invalid cooling_setpoint', () => {
        it('should reject non-numeric cooling_setpoint', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 'cold'
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Cooling setpoint must be a number');
        });

        it('should reject missing cooling_setpoint', () => {
            const result = validateSensorInput({
                temperature: 25,
                humidity: 50,
                power_consumption: 1000
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toContain('Cooling setpoint is required');
        });
    });

    describe('multiple validation errors', () => {
        it('should return all validation errors', () => {
            const result = validateSensorInput({
                temperature: 'hot',
                humidity: 150,
                power_consumption: -500,
                cooling_setpoint: null
            });

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(4);
            expect(result.errors).toContain('Temperature must be a number');
            expect(result.errors).toContain('Humidity must be between 0 and 100');
            expect(result.errors).toContain('Power consumption must be non-negative');
            expect(result.errors).toContain('Cooling setpoint is required');
        });

        it('should return all errors when all fields are missing', () => {
            const result = validateSensorInput({});

            expect(result.isValid).toBe(false);
            expect(result.errors).toHaveLength(4);
            expect(result.errors).toContain('Temperature is required');
            expect(result.errors).toContain('Humidity is required');
            expect(result.errors).toContain('Power consumption is required');
            expect(result.errors).toContain('Cooling setpoint is required');
        });
    });
});
