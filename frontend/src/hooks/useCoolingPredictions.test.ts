/**
 * Unit tests for useCoolingPredictions hook
 * 
 * Tests:
 * - Initial state is correct
 * - requestPrediction sets loading state
 * - requestPrediction calls APIService
 * - requestPrediction updates prediction state on success
 * - requestPrediction persists to StorageService
 * - requestPrediction handles API errors
 * - requestPrediction clears loading state after completion
 * - Multiple regions can request predictions independently
 * - Errors are tracked per region
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useCoolingPredictions } from './useCoolingPredictions';
import type { SensorReading, CoolingAction, APIResponse } from '../types';
import * as apiModule from '../services/APIService';
import * as storageModule from '../services/StorageService';

// Mock the dependencies
vi.mock('../services/APIService');
vi.mock('../services/StorageService');

describe('useCoolingPredictions', () => {
    const mockApiService = vi.mocked(apiModule.apiService);
    const mockStorageService = vi.mocked(storageModule.storageService);

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should initialize with null predictions for all regions', () => {
        const { result } = renderHook(() => useCoolingPredictions());

        expect(result.current.predictions).toEqual({
            ROI_A: null,
            ROI_B: null,
            ROI_C: null,
            ROI_D: null,
        });
    });

    it('should initialize with false loading state for all regions', () => {
        const { result } = renderHook(() => useCoolingPredictions());

        expect(result.current.isLoading).toEqual({
            ROI_A: false,
            ROI_B: false,
            ROI_C: false,
            ROI_D: false,
        });
    });

    it('should initialize with null errors for all regions', () => {
        const { result } = renderHook(() => useCoolingPredictions());

        expect(result.current.errors).toEqual({
            ROI_A: null,
            ROI_B: null,
            ROI_C: null,
            ROI_D: null,
        });
    });

    it('should set loading state when requestPrediction is called', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        // Mock API to delay response
        mockApiService.requestCoolingPrediction.mockImplementation(
            () => new Promise(resolve => setTimeout(() => resolve({
                success: true,
                data: { action: 'maintain_cooling' },
            }), 100))
        );

        act(() => {
            result.current.requestPrediction('ROI_A', reading);
        });

        // Should be loading immediately after call
        expect(result.current.isLoading.ROI_A).toBe(true);

        // Wait for completion
        await waitFor(() => {
            expect(result.current.isLoading.ROI_A).toBe(false);
        });
    });

    it('should call APIService.requestCoolingPrediction with correct parameters', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: true,
            data: { action: 'maintain_cooling' },
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(mockApiService.requestCoolingPrediction).toHaveBeenCalledWith(reading);
    });

    it('should update prediction state on successful API response', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: true,
            data: { action: 'increase_cooling' },
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.predictions.ROI_A).not.toBeNull();
        expect(result.current.predictions.ROI_A?.action).toBe('increase_cooling');
        expect(result.current.predictions.ROI_A?.region_id).toBe('ROI_A');
        expect(result.current.predictions.ROI_A?.sensor_reading).toEqual(reading);
        expect(result.current.predictions.ROI_A?.timestamp).toBeInstanceOf(Date);
    });

    it('should persist prediction to StorageService on success', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: true,
            data: { action: 'decrease_cooling' },
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(mockStorageService.saveCoolingAction).toHaveBeenCalledWith(
            'ROI_A',
            expect.objectContaining({
                region_id: 'ROI_A',
                action: 'decrease_cooling',
                sensor_reading: reading,
            })
        );
    });

    it('should handle API error response', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: false,
            error: {
                type: 'server_error',
                message: 'Server error occurred',
            },
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.errors.ROI_A).toBe('Server error occurred');
        expect(result.current.predictions.ROI_A).toBeNull();
        expect(mockStorageService.saveCoolingAction).not.toHaveBeenCalled();
    });

    it('should handle network error', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: false,
            error: {
                type: 'network_error',
                message: 'Unable to connect to the server',
            },
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.errors.ROI_A).toBe('Unable to connect to the server');
        expect(result.current.predictions.ROI_A).toBeNull();
    });

    it('should handle unexpected errors', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        mockApiService.requestCoolingPrediction.mockRejectedValue(
            new Error('Unexpected error')
        );

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.errors.ROI_A).toBe('Unexpected error');
        expect(result.current.predictions.ROI_A).toBeNull();
    });

    it('should clear loading state after completion', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: true,
            data: { action: 'maintain_cooling' },
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.isLoading.ROI_A).toBe(false);
    });

    it('should clear loading state even on error', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        mockApiService.requestCoolingPrediction.mockRejectedValue(
            new Error('Test error')
        );

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.isLoading.ROI_A).toBe(false);
    });

    it('should handle multiple regions independently', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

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

        mockApiService.requestCoolingPrediction
            .mockResolvedValueOnce({
                success: true,
                data: { action: 'increase_cooling' },
            })
            .mockResolvedValueOnce({
                success: true,
                data: { action: 'decrease_cooling' },
            });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', readingA);
            await result.current.requestPrediction('ROI_B', readingB);
        });

        expect(result.current.predictions.ROI_A?.action).toBe('increase_cooling');
        expect(result.current.predictions.ROI_B?.action).toBe('decrease_cooling');
        expect(result.current.predictions.ROI_C).toBeNull();
        expect(result.current.predictions.ROI_D).toBeNull();
    });

    it('should not affect other regions when one region has an error', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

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

        // First request succeeds
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: true,
            data: { action: 'maintain_cooling' },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', readingA);
        });

        expect(result.current.predictions.ROI_A?.action).toBe('maintain_cooling');
        expect(result.current.errors.ROI_A).toBeNull();

        // Second request fails
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: false,
            error: {
                type: 'server_error',
                message: 'Server error',
            },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_B', readingB);
        });

        // ROI_A should remain unchanged
        expect(result.current.predictions.ROI_A?.action).toBe('maintain_cooling');
        expect(result.current.errors.ROI_A).toBeNull();

        // ROI_B should have error
        expect(result.current.predictions.ROI_B).toBeNull();
        expect(result.current.errors.ROI_B).toBe('Server error');
    });

    it('should clear previous error when making new request', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        // First request fails
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: false,
            error: {
                type: 'network_error',
                message: 'Network error',
            },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.errors.ROI_A).toBe('Network error');

        // Second request succeeds
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: true,
            data: { action: 'maintain_cooling' },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.errors.ROI_A).toBeNull();
        expect(result.current.predictions.ROI_A?.action).toBe('maintain_cooling');
    });

    it('should handle all three cooling action types', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        // Test increase_cooling
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: true,
            data: { action: 'increase_cooling' },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.predictions.ROI_A?.action).toBe('increase_cooling');

        // Test decrease_cooling
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: true,
            data: { action: 'decrease_cooling' },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.predictions.ROI_A?.action).toBe('decrease_cooling');

        // Test maintain_cooling
        mockApiService.requestCoolingPrediction.mockResolvedValueOnce({
            success: true,
            data: { action: 'maintain_cooling' },
        });

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.predictions.ROI_A?.action).toBe('maintain_cooling');
    });

    it('should handle API response without error message', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

        const reading: SensorReading = {
            region_id: 'ROI_A',
            temperature: 25.5,
            humidity: 60,
            power_consumption: 5000,
            cooling_setpoint: 22,
            timestamp: new Date().toISOString(),
        };

        const mockResponse: APIResponse<CoolingAction> = {
            success: false,
        };

        mockApiService.requestCoolingPrediction.mockResolvedValue(mockResponse);

        await act(async () => {
            await result.current.requestPrediction('ROI_A', reading);
        });

        expect(result.current.errors.ROI_A).toBe('Failed to get cooling prediction');
    });

    it('should track loading state per region independently', async () => {
        const { result } = renderHook(() => useCoolingPredictions());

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

        // Mock API with delays
        mockApiService.requestCoolingPrediction
            .mockImplementationOnce(
                () => new Promise(resolve => setTimeout(() => resolve({
                    success: true,
                    data: { action: 'maintain_cooling' },
                }), 100))
            )
            .mockImplementationOnce(
                () => new Promise(resolve => setTimeout(() => resolve({
                    success: true,
                    data: { action: 'increase_cooling' },
                }), 50))
            );

        // Start both requests
        act(() => {
            result.current.requestPrediction('ROI_A', readingA);
            result.current.requestPrediction('ROI_B', readingB);
        });

        // Both should be loading
        expect(result.current.isLoading.ROI_A).toBe(true);
        expect(result.current.isLoading.ROI_B).toBe(true);

        // Wait for both to complete
        await waitFor(() => {
            expect(result.current.isLoading.ROI_A).toBe(false);
            expect(result.current.isLoading.ROI_B).toBe(false);
        });
    });
});
