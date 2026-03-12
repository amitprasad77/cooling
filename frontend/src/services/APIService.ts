/**
 * APIService - Handles all communication with the backend API
 * 
 * This service provides methods for:
 * - Submitting sensor readings
 * - Requesting cooling predictions
 * - Checking API health/connectivity
 * 
 * All methods return structured APIResponse<T> with success/error information
 * and include comprehensive error handling for network errors, HTTP 400/500, and timeouts.
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { SensorReading, CoolingAction, APIResponse } from '../types';

// API base URL - defaults to localhost:8000
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

// Timeout threshold in milliseconds (10 seconds)
const TIMEOUT_MS = 10000;

class APIService {
    private axiosInstance: AxiosInstance;

    constructor() {
        // Create axios instance with default configuration
        this.axiosInstance = axios.create({
            baseURL: API_BASE_URL,
            timeout: TIMEOUT_MS,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // Add response interceptor for error logging
        this.axiosInstance.interceptors.response.use(
            (response) => response,
            (error: AxiosError) => {
                // Log all errors to console for debugging
                console.error('API Error:', {
                    message: error.message,
                    code: error.code,
                    status: error.response?.status,
                    data: error.response?.data,
                    url: error.config?.url,
                });
                return Promise.reject(error);
            }
        );
    }

    /**
     * Submit sensor reading to backend
     * POST /api/sensor-data
     * 
     * @param reading - SensorReading object to submit
     * @returns APIResponse<void> with success/error information
     */
    async submitSensorReading(reading: SensorReading): Promise<APIResponse<void>> {
        try {
            // Map frontend data model to backend API format
            const apiPayload = {
                timestamp: reading.timestamp,
                region_id: reading.region_id,
                inlet_temperature: reading.temperature,
                outlet_temperature: reading.temperature, // Use same temperature for both
                humidity: reading.humidity,
                avg_power_consumption: reading.power_consumption,
                outside_temperature: 25.0, // Default outside temperature
                outside_humidity: 50.0     // Default outside humidity
            };

            await this.axiosInstance.post('/api/sensor-data', apiPayload);

            return {
                success: true,
            };
        } catch (error) {
            return this.handleError(error);
        }
    }

    /**
     * Request cooling prediction from backend
     * POST /api/predict-cooling
     * 
     * @param reading - Current sensor reading for prediction
     * @returns APIResponse<CoolingAction> with prediction or error
     */
    async requestCoolingPrediction(reading: SensorReading): Promise<APIResponse<CoolingAction>> {
        try {
            // Map frontend data model to backend API format
            const apiPayload = {
                region_id: reading.region_id,
                inlet_temperature: reading.temperature,
                outlet_temperature: reading.temperature, // Use same temperature for both
                humidity: reading.humidity,
                avg_power_consumption: reading.power_consumption,
                outside_temperature: 25.0, // Default outside temperature
                outside_humidity: 50.0     // Default outside humidity
            };

            const response = await this.axiosInstance.post<CoolingAction>(
                '/api/predict-cooling',
                apiPayload
            );

            return {
                success: true,
                data: response.data,
            };
        } catch (error) {
            return this.handleError(error);
        }
    }

    /**
     * Check API health/connectivity
     * Tries to reach the API root endpoint
     * 
     * @returns Promise<boolean> - true if API is reachable and healthy
     */
    async checkHealth(): Promise<boolean> {
        try {
            // Try to reach the API with a simple GET request to root
            // Using a short timeout for health checks
            await this.axiosInstance.get('/', {
                timeout: 5000,
            });
            return true;
        } catch (error) {
            // API might not have a root endpoint, so also try a known endpoint
            try {
                // Try OPTIONS request which should work even without a health endpoint
                await this.axiosInstance.options('/api/sensor-data', {
                    timeout: 5000,
                });
                return true;
            } catch (secondError) {
                console.error('Health check failed:', error);
                return false;
            }
        }
    }

    /**
     * Handle errors and convert them to structured APIResponse format
     * 
     * @param error - Error from axios request
     * @returns APIResponse with error information
     */
    private handleError<T>(error: unknown): APIResponse<T> {
        if (axios.isAxiosError(error)) {
            const axiosError = error as AxiosError;

            // Network error (no response received)
            if (!axiosError.response) {
                if (axiosError.code === 'ECONNABORTED' || axiosError.message.includes('timeout')) {
                    return {
                        success: false,
                        error: {
                            type: 'timeout_error',
                            message: 'Request timed out. The server is taking too long to respond.',
                            details: axiosError.message,
                        },
                    };
                }

                return {
                    success: false,
                    error: {
                        type: 'network_error',
                        message: 'Unable to connect to the server. Please check your network connection.',
                        details: axiosError.message,
                    },
                };
            }

            // HTTP 400 - Validation error
            if (axiosError.response.status === 400) {
                const errorData = axiosError.response.data as any;
                return {
                    success: false,
                    error: {
                        type: 'validation_error',
                        message: errorData?.message || errorData?.detail || 'Invalid data submitted.',
                        details: errorData,
                    },
                };
            }

            // HTTP 500 - Server error
            if (axiosError.response.status >= 500) {
                return {
                    success: false,
                    error: {
                        type: 'server_error',
                        message: 'Server error occurred. Please try again later.',
                        details: axiosError.response.data,
                    },
                };
            }

            // Other HTTP errors
            return {
                success: false,
                error: {
                    type: 'network_error',
                    message: `HTTP ${axiosError.response.status}: ${axiosError.message}`,
                    details: axiosError.response.data,
                },
            };
        }

        // Unknown error type
        return {
            success: false,
            error: {
                type: 'network_error',
                message: 'An unexpected error occurred.',
                details: error,
            },
        };
    }
}

// Export singleton instance
export const apiService = new APIService();
export default apiService;
