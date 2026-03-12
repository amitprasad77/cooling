/**
 * Unit tests for alert generation utilities
 */

import { describe, it, expect } from 'vitest';
import { generateAlerts } from './alerts';
import type { SensorReading } from '../types';

describe('generateAlerts', () => {
    it('should return empty array when no thresholds are exceeded', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toEqual([]);
    });

    it('should generate high temperature alert when temperature > 30°C', () => {
        const reading: SensorReading = {
            region_id: 'ROI_B',
            temperature: 35,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].type).toBe('high_temperature');
        expect(alerts[0].severity).toBe('warning');
        expect(alerts[0].message).toContain('ROI_B');
        expect(alerts[0].message).toContain('35');
        expect(alerts[0].timestamp).toBeInstanceOf(Date);
    });

    it('should generate high humidity alert when humidity > 70%', () => {
        const reading: SensorReading = {
            region_id: 'ROI_C',
            temperature: 25,
            humidity: 75,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].type).toBe('high_humidity');
        expect(alerts[0].severity).toBe('warning');
        expect(alerts[0].message).toContain('ROI_C');
        expect(alerts[0].message).toContain('75');
        expect(alerts[0].timestamp).toBeInstanceOf(Date);
    });

    it('should generate both alerts when both thresholds are exceeded', () => {
        const reading: SensorReading = {
            region_id: 'ROI_D',
            temperature: 32,
            humidity: 80,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(2);

        const tempAlert = alerts.find(a => a.type === 'high_temperature');
        const humidityAlert = alerts.find(a => a.type === 'high_humidity');

        expect(tempAlert).toBeDefined();
        expect(humidityAlert).toBeDefined();
        expect(tempAlert?.message).toContain('32');
        expect(humidityAlert?.message).toContain('80');
    });

    it('should handle boundary condition: temperature exactly at 30°C', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 30,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toEqual([]);
    });

    it('should handle boundary condition: humidity exactly at 70%', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25,
            humidity: 70,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toEqual([]);
    });

    it('should handle boundary condition: temperature just above 30°C', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 30.1,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].type).toBe('high_temperature');
    });

    it('should handle boundary condition: humidity just above 70%', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25,
            humidity: 70.1,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].type).toBe('high_humidity');
    });

    it('should handle extreme temperature values', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 100,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].type).toBe('high_temperature');
        expect(alerts[0].message).toContain('100');
    });

    it('should handle extreme humidity values', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25,
            humidity: 95,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString()
        };

        const alerts = generateAlerts(reading);
        expect(alerts).toHaveLength(1);
        expect(alerts[0].type).toBe('high_humidity');
        expect(alerts[0].message).toContain('95');
    });
});
