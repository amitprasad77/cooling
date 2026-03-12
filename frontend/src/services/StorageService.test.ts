/**
 * Tests for StorageService
 * 
 * Tests cover:
 * - Saving and retrieving sensor readings
 * - Saving and retrieving cooling actions
 * - Time range filtering
 * - Data pruning at 1000 points threshold
 * - QuotaExceededError handling with automatic pruning
 * - JSON parse error handling with data reset
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { storageService } from './StorageService';
import { SensorReading, CoolingActionRecord, TimeRange } from '../types';

describe('StorageService', () => {
    // Clear localStorage before each test
    beforeEach(() => {
        localStorage.clear();
        vi.clearAllMocks();
    });

    describe('saveSensorReading and getHistoricalData', () => {
        it('should save and retrieve a sensor reading', () => {
            const reading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: '2024-01-15T10:00:00Z',
            };

            storageService.saveSensorReading('ROI_A', reading);

            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            expect(retrieved).toHaveLength(1);
            expect(retrieved[0].temperature).toBe(25.5);
            expect(retrieved[0].humidity).toBe(60);
            expect(retrieved[0].power_consumption).toBe(5000);
            expect(retrieved[0].cooling_setpoint).toBe(22);
        });

        it('should save multiple readings and retrieve them all', () => {
            const readings: SensorReading[] = [
                {
                    region_id: 'ROI_A',
                    temperature: 25.5,
                    humidity: 60,
                    power_consumption: 5000,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T10:00:00Z',
                },
                {
                    region_id: 'ROI_A',
                    temperature: 26.0,
                    humidity: 62,
                    power_consumption: 5100,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T11:00:00Z',
                },
                {
                    region_id: 'ROI_A',
                    temperature: 24.8,
                    humidity: 58,
                    power_consumption: 4900,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T12:00:00Z',
                },
            ];

            readings.forEach(reading => {
                storageService.saveSensorReading('ROI_A', reading);
            });

            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            expect(retrieved).toHaveLength(3);
            expect(retrieved[0].temperature).toBe(25.5);
            expect(retrieved[1].temperature).toBe(26.0);
            expect(retrieved[2].temperature).toBe(24.8);
        });

        it('should filter readings by time range', () => {
            const readings: SensorReading[] = [
                {
                    region_id: 'ROI_A',
                    temperature: 25.5,
                    humidity: 60,
                    power_consumption: 5000,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T10:00:00Z',
                },
                {
                    region_id: 'ROI_A',
                    temperature: 26.0,
                    humidity: 62,
                    power_consumption: 5100,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T11:00:00Z',
                },
                {
                    region_id: 'ROI_A',
                    temperature: 24.8,
                    humidity: 58,
                    power_consumption: 4900,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T12:00:00Z',
                },
            ];

            readings.forEach(reading => {
                storageService.saveSensorReading('ROI_A', reading);
            });

            // Filter to only get readings between 10:30 and 11:30
            const timeRange: TimeRange = {
                start: new Date('2024-01-15T10:30:00Z'),
                end: new Date('2024-01-15T11:30:00Z'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            expect(retrieved).toHaveLength(1);
            expect(retrieved[0].temperature).toBe(26.0);
        });

        it('should return empty array for region with no data', () => {
            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            const retrieved = storageService.getHistoricalData('ROI_B', timeRange);

            expect(retrieved).toHaveLength(0);
        });

        it('should isolate data between different regions', () => {
            const readingA: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: '2024-01-15T10:00:00Z',
            };

            const readingB: SensorReading = {
                region_id: 'ROI_B',
                temperature: 28.0,
                humidity: 65,
                power_consumption: 5500,
                cooling_setpoint: 23,
                timestamp: '2024-01-15T10:00:00Z',
            };

            storageService.saveSensorReading('ROI_A', readingA);
            storageService.saveSensorReading('ROI_B', readingB);

            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            const retrievedA = storageService.getHistoricalData('ROI_A', timeRange);
            const retrievedB = storageService.getHistoricalData('ROI_B', timeRange);

            expect(retrievedA).toHaveLength(1);
            expect(retrievedB).toHaveLength(1);
            expect(retrievedA[0].temperature).toBe(25.5);
            expect(retrievedB[0].temperature).toBe(28.0);
        });
    });

    describe('saveCoolingAction and getCoolingActions', () => {
        it('should save and retrieve a cooling action', () => {
            const action: CoolingActionRecord = {
                region_id: 'ROI_A',
                action: 'increase_cooling',
                timestamp: new Date('2024-01-15T10:00:00Z'),
                sensor_reading: {
                    region_id: 'ROI_A',
                    temperature: 31.0,
                    humidity: 75,
                    power_consumption: 6000,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T10:00:00Z',
                },
            };

            storageService.saveCoolingAction('ROI_A', action);

            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            const retrieved = storageService.getCoolingActions('ROI_A', timeRange);

            expect(retrieved).toHaveLength(1);
            expect(retrieved[0].action).toBe('increase_cooling');
            expect(retrieved[0].region_id).toBe('ROI_A');
            expect(retrieved[0].timestamp).toBeInstanceOf(Date);
        });

        it('should filter actions by time range', () => {
            const actions: CoolingActionRecord[] = [
                {
                    region_id: 'ROI_A',
                    action: 'increase_cooling',
                    timestamp: new Date('2024-01-15T10:00:00Z'),
                    sensor_reading: {
                        region_id: 'ROI_A',
                        temperature: 31.0,
                        humidity: 75,
                        power_consumption: 6000,
                        cooling_setpoint: 22,
                        timestamp: '2024-01-15T10:00:00Z',
                    },
                },
                {
                    region_id: 'ROI_A',
                    action: 'maintain_cooling',
                    timestamp: new Date('2024-01-15T11:00:00Z'),
                    sensor_reading: {
                        region_id: 'ROI_A',
                        temperature: 25.0,
                        humidity: 60,
                        power_consumption: 5000,
                        cooling_setpoint: 22,
                        timestamp: '2024-01-15T11:00:00Z',
                    },
                },
            ];

            actions.forEach(action => {
                storageService.saveCoolingAction('ROI_A', action);
            });

            // Filter to only get actions after 10:30
            const timeRange: TimeRange = {
                start: new Date('2024-01-15T10:30:00Z'),
                end: new Date('2024-01-15T12:00:00Z'),
            };

            const retrieved = storageService.getCoolingActions('ROI_A', timeRange);

            expect(retrieved).toHaveLength(1);
            expect(retrieved[0].action).toBe('maintain_cooling');
        });
    });

    describe('pruneOldData', () => {
        it('should prune sensor readings when exceeding max points', () => {
            // Add 1200 readings
            for (let i = 0; i < 1200; i++) {
                const reading: SensorReading = {
                    region_id: 'ROI_A',
                    temperature: 25.0 + i * 0.01,
                    humidity: 60,
                    power_consumption: 5000,
                    cooling_setpoint: 22,
                    timestamp: new Date(Date.now() + i * 1000).toISOString(),
                };
                storageService.saveSensorReading('ROI_A', reading);
            }

            // Prune to 1000 points
            storageService.pruneOldData('ROI_A', 1000);

            const timeRange: TimeRange = {
                start: new Date('2020-01-01'),
                end: new Date('2030-12-31'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            // Should have exactly 1000 readings (the most recent ones)
            expect(retrieved).toHaveLength(1000);

            // Verify we kept the most recent readings (higher temperature values)
            expect(retrieved[0].temperature).toBeGreaterThanOrEqual(27.0);
        });

        it('should prune cooling actions when exceeding max points', () => {
            // Add 1200 actions
            for (let i = 0; i < 1200; i++) {
                const action: CoolingActionRecord = {
                    region_id: 'ROI_A',
                    action: 'maintain_cooling',
                    timestamp: new Date(Date.now() + i * 1000),
                    sensor_reading: {
                        region_id: 'ROI_A',
                        temperature: 25.0,
                        humidity: 60,
                        power_consumption: 5000,
                        cooling_setpoint: 22,
                        timestamp: new Date(Date.now() + i * 1000).toISOString(),
                    },
                };
                storageService.saveCoolingAction('ROI_A', action);
            }

            // Prune to 1000 points
            storageService.pruneOldData('ROI_A', 1000);

            const timeRange: TimeRange = {
                start: new Date('2020-01-01'),
                end: new Date('2030-12-31'),
            };

            const retrieved = storageService.getCoolingActions('ROI_A', timeRange);

            // Should have exactly 1000 actions
            expect(retrieved).toHaveLength(1000);
        });

        it('should not prune when data is below threshold', () => {
            // Add only 500 readings
            for (let i = 0; i < 500; i++) {
                const reading: SensorReading = {
                    region_id: 'ROI_A',
                    temperature: 25.0,
                    humidity: 60,
                    power_consumption: 5000,
                    cooling_setpoint: 22,
                    timestamp: new Date(Date.now() + i * 1000).toISOString(),
                };
                storageService.saveSensorReading('ROI_A', reading);
            }

            // Prune to 1000 points
            storageService.pruneOldData('ROI_A', 1000);

            const timeRange: TimeRange = {
                start: new Date('2020-01-01'),
                end: new Date('2030-12-31'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            // Should still have all 500 readings
            expect(retrieved).toHaveLength(500);
        });
    });

    describe('QuotaExceededError handling', () => {
        it('should handle QuotaExceededError by pruning and retrying', () => {
            // Mock localStorage.setItem to throw QuotaExceededError on first call
            let callCount = 0;
            const originalSetItem = localStorage.setItem;

            vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
                callCount++;
                if (callCount === 1) {
                    const error = new DOMException('QuotaExceededError', 'QuotaExceededError');
                    throw error;
                }
                // On retry, use original implementation
                originalSetItem.call(localStorage, key, value);
            });

            const reading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: '2024-01-15T10:00:00Z',
            };

            // Should not throw error - should handle it gracefully
            expect(() => {
                storageService.saveSensorReading('ROI_A', reading);
            }).not.toThrow();

            // Should have called setItem twice (initial + retry)
            expect(callCount).toBe(2);
        });
    });

    describe('JSON parse error handling', () => {
        it('should handle corrupted data by resetting', () => {
            // Manually corrupt the data in localStorage
            localStorage.setItem('datacenter_cooling_readings_ROI_A', 'invalid json {{{');

            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            // Should not throw error - should return empty array
            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            expect(retrieved).toHaveLength(0);

            // Corrupted data should be removed
            expect(localStorage.getItem('datacenter_cooling_readings_ROI_A')).toBeNull();
        });

        it('should handle corrupted cooling actions by resetting', () => {
            // Manually corrupt the data in localStorage
            localStorage.setItem('datacenter_cooling_actions_ROI_A', 'invalid json {{{');

            const timeRange: TimeRange = {
                start: new Date('2024-01-01'),
                end: new Date('2024-12-31'),
            };

            // Should not throw error - should return empty array
            const retrieved = storageService.getCoolingActions('ROI_A', timeRange);

            expect(retrieved).toHaveLength(0);

            // Corrupted data should be removed
            expect(localStorage.getItem('datacenter_cooling_actions_ROI_A')).toBeNull();
        });
    });

    describe('edge cases', () => {
        it('should handle readings at exact time range boundaries', () => {
            const readings: SensorReading[] = [
                {
                    region_id: 'ROI_A',
                    temperature: 25.5,
                    humidity: 60,
                    power_consumption: 5000,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T10:00:00Z', // Exactly at start
                },
                {
                    region_id: 'ROI_A',
                    temperature: 26.0,
                    humidity: 62,
                    power_consumption: 5100,
                    cooling_setpoint: 22,
                    timestamp: '2024-01-15T12:00:00Z', // Exactly at end
                },
            ];

            readings.forEach(reading => {
                storageService.saveSensorReading('ROI_A', reading);
            });

            const timeRange: TimeRange = {
                start: new Date('2024-01-15T10:00:00Z'),
                end: new Date('2024-01-15T12:00:00Z'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            // Both boundary readings should be included
            expect(retrieved).toHaveLength(2);
        });

        it('should handle empty time range (start equals end)', () => {
            const reading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: '2024-01-15T10:00:00Z',
            };

            storageService.saveSensorReading('ROI_A', reading);

            const timeRange: TimeRange = {
                start: new Date('2024-01-15T10:00:00Z'),
                end: new Date('2024-01-15T10:00:00Z'),
            };

            const retrieved = storageService.getHistoricalData('ROI_A', timeRange);

            // Should include the reading at the exact timestamp
            expect(retrieved).toHaveLength(1);
        });
    });
});
