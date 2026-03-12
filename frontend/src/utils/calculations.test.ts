/**
 * Unit tests for calculation utilities
 */

import { describe, it, expect } from 'vitest';
import { calculateAggregateMetrics } from './calculations';
import type { SensorReading } from '../types';

describe('calculateAggregateMetrics', () => {
    it('should calculate correct averages and total with valid readings', () => {
        const readings: SensorReading[] = [
            {
                region_id: 'ROI_A',
                temperature: 20,
                humidity: 50,
                power_consumption: 1000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_B',
                temperature: 30,
                humidity: 60,
                power_consumption: 2000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_C',
                temperature: 25,
                humidity: 55,
                power_consumption: 1500,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(25); // (20 + 30 + 25) / 3
        expect(metrics.averageHumidity).toBe(55); // (50 + 60 + 55) / 3
        expect(metrics.totalPowerConsumption).toBe(4500); // 1000 + 2000 + 1500
        expect(metrics.activeAlertCount).toBe(0);
    });

    it('should handle empty array', () => {
        const readings: SensorReading[] = [];
        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(0);
        expect(metrics.averageHumidity).toBe(0);
        expect(metrics.totalPowerConsumption).toBe(0);
        expect(metrics.activeAlertCount).toBe(0);
    });

    it('should handle array with all null values', () => {
        const readings = [null, null, null];
        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(0);
        expect(metrics.averageHumidity).toBe(0);
        expect(metrics.totalPowerConsumption).toBe(0);
        expect(metrics.activeAlertCount).toBe(0);
    });

    it('should handle array with all undefined values', () => {
        const readings = [undefined, undefined, undefined];
        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(0);
        expect(metrics.averageHumidity).toBe(0);
        expect(metrics.totalPowerConsumption).toBe(0);
        expect(metrics.activeAlertCount).toBe(0);
    });

    it('should filter out null values and calculate from valid readings only', () => {
        const readings: (SensorReading | null)[] = [
            {
                region_id: 'ROI_A',
                temperature: 20,
                humidity: 40,
                power_consumption: 1000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            null,
            {
                region_id: 'ROI_C',
                temperature: 30,
                humidity: 60,
                power_consumption: 2000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            null
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(25); // (20 + 30) / 2
        expect(metrics.averageHumidity).toBe(50); // (40 + 60) / 2
        expect(metrics.totalPowerConsumption).toBe(3000); // 1000 + 2000
    });

    it('should filter out undefined values and calculate from valid readings only', () => {
        const readings: (SensorReading | undefined)[] = [
            {
                region_id: 'ROI_A',
                temperature: 10,
                humidity: 30,
                power_consumption: 500,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            undefined,
            {
                region_id: 'ROI_C',
                temperature: 20,
                humidity: 50,
                power_consumption: 1500,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(15); // (10 + 20) / 2
        expect(metrics.averageHumidity).toBe(40); // (30 + 50) / 2
        expect(metrics.totalPowerConsumption).toBe(2000); // 500 + 1500
    });

    it('should handle single valid reading', () => {
        const readings: SensorReading[] = [
            {
                region_id: 'ROI_A',
                temperature: 22.5,
                humidity: 45.5,
                power_consumption: 1234.56,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(22.5);
        expect(metrics.averageHumidity).toBe(45.5);
        expect(metrics.totalPowerConsumption).toBe(1234.56);
    });

    it('should handle decimal values correctly', () => {
        const readings: SensorReading[] = [
            {
                region_id: 'ROI_A',
                temperature: 20.5,
                humidity: 50.25,
                power_consumption: 1000.75,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_B',
                temperature: 30.5,
                humidity: 60.75,
                power_consumption: 2000.25,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(25.5); // (20.5 + 30.5) / 2
        expect(metrics.averageHumidity).toBe(55.5); // (50.25 + 60.75) / 2
        expect(metrics.totalPowerConsumption).toBe(3001); // 1000.75 + 2000.25
    });

    it('should handle zero values correctly', () => {
        const readings: SensorReading[] = [
            {
                region_id: 'ROI_A',
                temperature: 0,
                humidity: 0,
                power_consumption: 0,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_B',
                temperature: 20,
                humidity: 40,
                power_consumption: 1000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(10); // (0 + 20) / 2
        expect(metrics.averageHumidity).toBe(20); // (0 + 40) / 2
        expect(metrics.totalPowerConsumption).toBe(1000); // 0 + 1000
    });

    it('should handle all four regions', () => {
        const readings: SensorReading[] = [
            {
                region_id: 'ROI_A',
                temperature: 20,
                humidity: 40,
                power_consumption: 1000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_B',
                temperature: 25,
                humidity: 50,
                power_consumption: 1500,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_C',
                temperature: 30,
                humidity: 60,
                power_consumption: 2000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_D',
                temperature: 35,
                humidity: 70,
                power_consumption: 2500,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(27.5); // (20 + 25 + 30 + 35) / 4
        expect(metrics.averageHumidity).toBe(55); // (40 + 50 + 60 + 70) / 4
        expect(metrics.totalPowerConsumption).toBe(7000); // 1000 + 1500 + 2000 + 2500
    });

    it('should handle extreme values', () => {
        const readings: SensorReading[] = [
            {
                region_id: 'ROI_A',
                temperature: -50,
                humidity: 0,
                power_consumption: 0,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            },
            {
                region_id: 'ROI_B',
                temperature: 100,
                humidity: 100,
                power_consumption: 100000,
                cooling_setpoint: 18,
                timestamp: '2024-01-01T00:00:00Z'
            }
        ];

        const metrics = calculateAggregateMetrics(readings);

        expect(metrics.averageTemperature).toBe(25); // (-50 + 100) / 2
        expect(metrics.averageHumidity).toBe(50); // (0 + 100) / 2
        expect(metrics.totalPowerConsumption).toBe(100000); // 0 + 100000
    });
});
