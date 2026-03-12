/**
 * Unit tests for useSensorData hook
 * 
 * Tests:
 * - Initial state is correct
 * - updateSensorData updates sensor reading
 * - updateSensorData updates last updated timestamp
 * - updateSensorData calculates alerts correctly
 * - updateSensorData persists to StorageService
 * - Multiple regions can be updated independently
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useSensorData } from './useSensorData';
import type { SensorReading } from '../types';
import * as alertsModule from '../utils/alerts';
import * as storageModule from '../services/StorageService';

// Mock the dependencies
vi.mock('../utils/alerts');
vi.mock('../services/StorageService');

describe('useSensorData', () => {
    const mockGenerateAlerts = vi.mocked(alertsModule.generateAlerts);
    const mockStorageService = vi.mocked(storageModule.storageService);

    beforeEach(() => {
        vi.clearAllMocks();
        mockGenerateAlerts.mockReturnValue([]);
    });

    it('should initialize with null sensor data for all regions', () => {
        const { result } = renderHook(() => useSensorData());

        expect(result.current.sensorData).toEqual({
            ROI_A: null,
            ROI_B: null,
            ROI_C: null,
            ROI_D: null,
        });
    });

    it('should initialize with null last updated timestamps for all regions', () => {
        const { result } = renderHook(() => useSensorData());

        expect(result.current.lastUpdated).toEqual({
            ROI_A: null,
            ROI_B: null,
            ROI_C: null,
            ROI_D: null,
        });
    });

    it('should initialize with empty alerts for all regions', () => {
        const { result } = renderHook(() => useSensorData());

        expect(result.current.alerts).toEqual({
            ROI_A: [],
            ROI_B: [],
            ROI_C: [],
            ROI_D: [],
        });
    });

    it('should update sensor data when updateSensorData is called', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        expect(result.current.sensorData.ROI_A).toEqual(reading);
    });

    it('should update last updated timestamp when updateSensorData is called', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const beforeUpdate = Date.now();

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        const afterUpdate = Date.now();

        expect(result.current.lastUpdated.ROI_A).toBeInstanceOf(Date);
        expect(result.current.lastUpdated.ROI_A!.getTime()).toBeGreaterThanOrEqual(beforeUpdate);
        expect(result.current.lastUpdated.ROI_A!.getTime()).toBeLessThanOrEqual(afterUpdate);
    });

    it('should calculate alerts using generateAlerts', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 35, // High temperature
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockAlerts = [
            {
                type: 'high_temperature' as const,
                severity: 'warning' as const,
                message: 'High temperature detected',
                timestamp: new Date(),
            },
        ];

        mockGenerateAlerts.mockReturnValue(mockAlerts);

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        expect(mockGenerateAlerts).toHaveBeenCalledWith(reading);
        expect(result.current.alerts.ROI_A).toEqual(mockAlerts);
    });

    it('should persist sensor reading to StorageService', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        expect(mockStorageService.saveSensorReading).toHaveBeenCalledWith('ROI_A', reading);
    });

    it('should update multiple regions independently', () => {
        const { result } = renderHook(() => useSensorData());

        const readingA: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const readingB: SensorReading = {
            region_id: 'ROI_B',
            temperature: 28.0,
            humidity: 65,
            power_consumption: 5500,
            cooling_setpoint: 23,
            timestamp: new Date().toISOString(),
        };

        act(() => {
            result.current.updateSensorData('ROI_A', readingA);
            result.current.updateSensorData('ROI_B', readingB);
        });

        expect(result.current.sensorData.ROI_A).toEqual(readingA);
        expect(result.current.sensorData.ROI_B).toEqual(readingB);
        expect(result.current.sensorData.ROI_C).toBeNull();
        expect(result.current.sensorData.ROI_D).toBeNull();
    });

    it('should not affect other regions when updating one region', () => {
        const { result } = renderHook(() => useSensorData());

        const readingA: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const readingB: SensorReading = {
            region_id: 'ROI_B',
            temperature: 28.0,
            humidity: 65,
            power_consumption: 5500,
            cooling_setpoint: 23,
            timestamp: new Date().toISOString(),
        };

        act(() => {
            result.current.updateSensorData('ROI_A', readingA);
        });

        act(() => {
            result.current.updateSensorData('ROI_B', readingB);
        });

        // ROI_A should remain unchanged
        expect(result.current.sensorData.ROI_A).toEqual(readingA);
        // ROI_B should be updated
        expect(result.current.sensorData.ROI_B).toEqual(readingB);
    });

    it('should handle high temperature alerts', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 35, // Above 30°C threshold
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockAlerts = [
            {
                type: 'high_temperature' as const,
                severity: 'warning' as const,
                message: 'High temperature detected in ROI_A: 35.0°C (threshold: 30°C)',
                timestamp: new Date(),
            },
        ];

        mockGenerateAlerts.mockReturnValue(mockAlerts);

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        expect(result.current.alerts.ROI_A).toHaveLength(1);
        expect(result.current.alerts.ROI_A[0].type).toBe('high_temperature');
    });

    it('should handle high humidity alerts', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25,
            humidity: 75, // Above 70% threshold
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockAlerts = [
            {
                type: 'high_humidity' as const,
                severity: 'warning' as const,
                message: 'High humidity detected in ROI_A: 75.0% (threshold: 70%)',
                timestamp: new Date(),
            },
        ];

        mockGenerateAlerts.mockReturnValue(mockAlerts);

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        expect(result.current.alerts.ROI_A).toHaveLength(1);
        expect(result.current.alerts.ROI_A[0].type).toBe('high_humidity');
    });

    it('should handle multiple alerts for the same region', () => {
        const { result } = renderHook(() => useSensorData());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 35, // High temperature
            humidity: 75, // High humidity
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockAlerts = [
            {
                type: 'high_temperature' as const,
                severity: 'warning' as const,
                message: 'High temperature detected',
                timestamp: new Date(),
            },
            {
                type: 'high_humidity' as const,
                severity: 'warning' as const,
                message: 'High humidity detected',
                timestamp: new Date(),
            },
        ];

        mockGenerateAlerts.mockReturnValue(mockAlerts);

        act(() => {
            result.current.updateSensorData('ROI_A', reading);
        });

        expect(result.current.alerts.ROI_A).toHaveLength(2);
    });

    it('should clear alerts when sensor reading returns to normal', () => {
        const { result } = renderHook(() => useSensorData());

        // First update with high temperature
        const highTempReading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 35,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        mockGenerateAlerts.mockReturnValue([
            {
                type: 'high_temperature' as const,
                severity: 'warning' as const,
                message: 'High temperature detected',
                timestamp: new Date(),
            },
        ]);

        act(() => {
            result.current.updateSensorData('ROI_A', highTempReading);
        });

        expect(result.current.alerts.ROI_A).toHaveLength(1);

        // Second update with normal temperature
        const normalReading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        mockGenerateAlerts.mockReturnValue([]);

        act(() => {
            result.current.updateSensorData('ROI_A', normalReading);
        });

        expect(result.current.alerts.ROI_A).toHaveLength(0);
    });
});
