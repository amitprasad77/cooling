/**
 * Unit tests for APIService
 * 
 * Tests cover:
 * - Successful API requests
 * - Error handling for network errors, HTTP 400/500, and timeouts
 * - Health check functionality
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import type { SensorReading, CoolingAction } from '../types';

// Mock axios
vi.mock('axios');

describe('APIService', () => {
    let mockPost: any;
    let mockGet: any;
    let mockCreate: any;
    let consoleErrorSpy: any;

    beforeEach(async () => {
        vi.clearAllMocks();
        vi.resetModules();

        // Spy on console.error
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });

        // Setup mocks
        mockPost = vi.fn();
        mockGet = vi.fn();

        mockCreate = vi.fn(() => ({
            post: mockPost,
            get: mockGet,
            interceptors: {
                response: {
                    use: vi.fn(),
                },
            },
        }));

        (axios.create as any) = mockCreate;
        (axios.isAxiosError as any) = vi.fn((error: any) => error && error.isAxiosError === true);
    });

    describe('submitSensorReading', () => {
        it('should successfully submit sensor reading', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            mockPost.mockResolvedValue({ data: {} });

            const { apiService } = await import('./APIService');
            const result = await apiService.submitSensorReading(mockReading);

            expect(result.success).toBe(true);
            expect(result.error).toBeUndefined();
            expect(mockPost).toHaveBeenCalledWith('/api/sensor-data', mockReading);
        });

        it('should handle network error', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            const networkError = {
                isAxiosError: true,
                message: 'Network Error',
                code: 'ERR_NETWORK',
            };

            mockPost.mockRejectedValue(networkError);

            const { apiService } = await import('./APIService');
            const result = await apiService.submitSensorReading(mockReading);

            expect(result.success).toBe(false);
            expect(result.error?.type).toBe('network_error');
            expect(result.error?.message).toContain('Unable to connect');
        });

        it('should handle HTTP 400 validation error', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 150, // Invalid humidity
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            const validationError = {
                isAxiosError: true,
                message: 'Request failed with status code 400',
                response: {
                    status: 400,
                    data: {
                        detail: 'Humidity must be between 0 and 100',
                    },
                },
            };

            mockPost.mockRejectedValue(validationError);

            const { apiService } = await import('./APIService');
            const result = await apiService.submitSensorReading(mockReading);

            expect(result.success).toBe(false);
            expect(result.error?.type).toBe('validation_error');
            expect(result.error?.message).toContain('Humidity must be between 0 and 100');
        });

        it('should handle HTTP 500 server error', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            const serverError = {
                isAxiosError: true,
                message: 'Request failed with status code 500',
                response: {
                    status: 500,
                    data: {
                        error: 'Internal server error',
                    },
                },
            };

            mockPost.mockRejectedValue(serverError);

            const { apiService } = await import('./APIService');
            const result = await apiService.submitSensorReading(mockReading);

            expect(result.success).toBe(false);
            expect(result.error?.type).toBe('server_error');
            expect(result.error?.message).toContain('Server error occurred');
        });

        it('should handle timeout error', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 25.5,
                humidity: 60,
                power_consumption: 5000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            const timeoutError = {
                isAxiosError: true,
                message: 'timeout of 10000ms exceeded',
                code: 'ECONNABORTED',
            };

            mockPost.mockRejectedValue(timeoutError);

            const { apiService } = await import('./APIService');
            const result = await apiService.submitSensorReading(mockReading);

            expect(result.success).toBe(false);
            expect(result.error?.type).toBe('timeout_error');
            expect(result.error?.message).toContain('timed out');
        });
    });

    describe('requestCoolingPrediction', () => {
        it('should successfully request cooling prediction', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 28.5,
                humidity: 65,
                power_consumption: 6000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            const mockPrediction: CoolingAction = {
                action: 'increase_cooling',
                confidence: 0.85,
            };

            mockPost.mockResolvedValue({ data: mockPrediction });

            const { apiService } = await import('./APIService');
            const result = await apiService.requestCoolingPrediction(mockReading);

            expect(result.success).toBe(true);
            expect(result.data).toEqual(mockPrediction);
            expect(mockPost).toHaveBeenCalledWith('/api/predict-cooling', mockReading);
        });

        it('should handle error when requesting prediction', async () => {
            const mockReading: SensorReading = {
                region_id: 'ROI_A',
                temperature: 28.5,
                humidity: 65,
                power_consumption: 6000,
                cooling_setpoint: 22,
                timestamp: new Date().toISOString(),
            };

            const networkError = {
                isAxiosError: true,
                message: 'Network Error',
            };

            mockPost.mockRejectedValue(networkError);

            const { apiService } = await import('./APIService');
            const result = await apiService.requestCoolingPrediction(mockReading);

            expect(result.success).toBe(false);
            expect(result.error?.type).toBe('network_error');
        });
    });

    describe('checkHealth', () => {
        it('should return true when API is healthy', async () => {
            mockGet.mockResolvedValue({ data: { status: 'ok' } });

            const { apiService } = await import('./APIService');
            const result = await apiService.checkHealth();

            expect(result).toBe(true);
            expect(mockGet).toHaveBeenCalledWith('/', { timeout: 5000 });
        });

        it('should return false when API is unreachable', async () => {
            mockGet.mockRejectedValue(new Error('Network Error'));

            const { apiService } = await import('./APIService');
            const result = await apiService.checkHealth();

            expect(result).toBe(false);
            expect(consoleErrorSpy).toHaveBeenCalled();
        });
    });
});
