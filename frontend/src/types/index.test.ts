import { describe, it, expect } from 'vitest';
import type { SensorReading, CoolingAction, Alert, AggregateMetrics } from './index';

describe('Type definitions', () => {
    it('should allow valid SensorReading objects', () => {
        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        expect(reading.region_id).toBe('ROI_A');
        expect(reading.temperature).toBe(25.5);
        expect(reading.humidity).toBe(60);
    });

    it('should allow valid CoolingAction objects', () => {
        const action: CoolingAction = {
            action: 'increase_cooling',
            confidence: 0.95,
        };

        expect(action.action).toBe('increase_cooling');
        expect(action.confidence).toBe(0.95);
    });

    it('should allow valid Alert objects', () => {
        const alert: Alert = {
            type: 'high_temperature',
            severity: 'warning',
            message: 'Temperature exceeds 30°C',
            timestamp: new Date(),
        };

        expect(alert.type).toBe('high_temperature');
        expect(alert.severity).toBe('warning');
    });

    it('should allow valid AggregateMetrics objects', () => {
        const metrics: AggregateMetrics = {
            averageTemperature: 26.5,
            averageHumidity: 55,
            totalPowerConsumption: 20000,
            activeAlertCount: 2,
        };

        expect(metrics.averageTemperature).toBe(26.5);
        expect(metrics.totalPowerConsumption).toBe(20000);
    });
});
