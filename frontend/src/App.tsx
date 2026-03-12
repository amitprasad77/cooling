/**
 * Main App Component
 * 
 * Orchestrates the entire Datacenter Cooling Dashboard application.
 * 
 * Features:
 * - Manages sensor data state across all regions using useSensorData hook
 * - Manages cooling predictions using useCoolingPredictions hook
 * - Implements auto-refresh with 30-second interval using useAutoRefresh hook
 * - Handles sensor reading submission with API integration
 * - Handles cooling prediction requests
 * - Displays toast notifications for success/error feedback
 * - Provides manual refresh functionality
 * 
 * Requirements: 1.5, 2.3, 2.4, 2.5, 3.1, 3.2, 3.5, 5.1, 5.2, 7.6, 8.1, 8.4
 */

import { useState, useCallback } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import { RegionCard, SensorInputForm } from './components';
import { useSensorData, useCoolingPredictions, useAutoRefresh } from './hooks';
import { apiService } from './services';
import { SensorReading, RegionId } from './types';
import { calculateAggregateMetrics } from './utils';

const REGIONS: RegionId[] = ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D'];
const AUTO_REFRESH_INTERVAL = 30; // seconds

function App() {
    // Initialize custom hooks for state management
    const { sensorData, updateSensorData, lastUpdated, alerts } = useSensorData();
    const { predictions, requestPrediction, isLoading: predictionLoading, errors: predictionErrors } = useCoolingPredictions();

    // Local state
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [autoRefreshEnabled, setAutoRefreshEnabled] = useState(true);
    const [apiHealthy, setApiHealthy] = useState(true);

    /**
     * Handle refresh operation
     * - Checks API health
     * - Fetches latest data (in a real implementation, this would fetch from an endpoint)
     * - Updates state
     */
    const handleRefresh = useCallback(async () => {
        try {
            // Check API health
            const healthy = await apiService.checkHealth();
            setApiHealthy(healthy);

            if (!healthy) {
                toast.error('Unable to connect to the API server', {
                    duration: 4000,
                    icon: '⚠️',
                });
            } else {
                toast.success('Dashboard refreshed', {
                    duration: 2000,
                    icon: '✓',
                });
            }
        } catch (error) {
            console.error('Refresh error:', error);
            setApiHealthy(false);
            toast.error('Failed to refresh dashboard', {
                duration: 4000,
            });
        }
    }, []);

    // Initialize auto-refresh hook
    const { secondsUntilRefresh, isRefreshing, manualRefresh } = useAutoRefresh(
        autoRefreshEnabled,
        AUTO_REFRESH_INTERVAL,
        handleRefresh
    );

    /**
     * Handle sensor reading submission
     * - Calls APIService.submitSensorReading()
     * - Updates local state on success
     * - Displays success/error toast notifications
     */
    const handleSubmitReading = useCallback(async (reading: SensorReading) => {
        setIsSubmitting(true);

        try {
            // Submit to API
            const response = await apiService.submitSensorReading(reading);

            if (response.success) {
                // Update local state
                updateSensorData(reading.region_id, reading);

                // Show success notification
                toast.success(`Sensor reading submitted successfully for ${reading.region_id}`, {
                    duration: 3000,
                    icon: '✓',
                });
            } else {
                // Show error notification with specific message
                const errorMessage = response.error?.message || 'Failed to submit sensor reading';
                toast.error(errorMessage, {
                    duration: 5000,
                    icon: '✗',
                });
            }
        } catch (error) {
            // Handle unexpected errors
            console.error('Submit reading error:', error);
            toast.error('An unexpected error occurred while submitting the reading', {
                duration: 5000,
            });
        } finally {
            // Always reset submitting state
            setTimeout(() => {
                setIsSubmitting(false);
            }, 100);
        }
    }, [updateSensorData]);

    /**
     * Handle cooling prediction request
     * - Calls useCoolingPredictions.requestPrediction()
     * - Displays success/error toast notifications
     */
    const handleRequestPrediction = useCallback(async (regionId: RegionId) => {
        const reading = sensorData[regionId];

        if (!reading) {
            toast.error(`No sensor data available for ${regionId}`, {
                duration: 3000,
            });
            return;
        }

        try {
            await requestPrediction(regionId, reading);

            // Check if prediction was successful
            if (predictionErrors[regionId]) {
                toast.error(`Failed to get prediction for ${regionId}: ${predictionErrors[regionId]}`, {
                    duration: 5000,
                    icon: '✗',
                });
            } else {
                toast.success(`Cooling prediction received for ${regionId}`, {
                    duration: 3000,
                    icon: '✓',
                });
            }
        } catch (error) {
            console.error('Request prediction error:', error);
            toast.error(`Failed to request prediction for ${regionId}`, {
                duration: 5000,
            });
        }
    }, [sensorData, requestPrediction, predictionErrors]);

    /**
     * Handle manual refresh button click
     */
    const handleManualRefreshClick = useCallback(() => {
        manualRefresh();
    }, [manualRefresh]);

    /**
     * Toggle auto-refresh
     */
    const handleToggleAutoRefresh = useCallback(() => {
        setAutoRefreshEnabled(prev => !prev);
        toast.success(autoRefreshEnabled ? 'Auto-refresh disabled' : 'Auto-refresh enabled', {
            duration: 2000,
        });
    }, [autoRefreshEnabled]);

    // Calculate aggregate metrics
    const aggregateMetrics = calculateAggregateMetrics(Object.values(sensorData).filter(Boolean) as SensorReading[]);

    return (
        <div className="min-h-screen bg-gray-100">
            {/* Toast Notifications Container */}
            <Toaster
                position="top-right"
                toastOptions={{
                    className: '',
                    style: {
                        padding: '16px',
                        fontSize: '14px',
                    },
                    success: {
                        style: {
                            background: '#10b981',
                            color: 'white',
                        },
                    },
                    error: {
                        style: {
                            background: '#ef4444',
                            color: 'white',
                        },
                    },
                }}
            />

            {/* Header */}
            <header className="bg-blue-600 text-white shadow-lg">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <h1 className="text-2xl sm:text-3xl font-bold">
                            Datacenter Cooling Dashboard
                        </h1>

                        {/* System Status and Controls */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                            {/* API Status Indicator */}
                            <div className="flex items-center gap-2">
                                <div className={`w-3 h-3 rounded-full ${apiHealthy ? 'bg-green-400' : 'bg-red-400'}`} />
                                <span className="text-sm">
                                    {apiHealthy ? 'API Connected' : 'API Disconnected'}
                                </span>
                            </div>

                            {/* Auto-Refresh Control */}
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={handleToggleAutoRefresh}
                                    className={`px-3 py-1 text-sm rounded-md transition-colors ${autoRefreshEnabled
                                        ? 'bg-green-500 hover:bg-green-600'
                                        : 'bg-gray-500 hover:bg-gray-600'
                                        }`}
                                >
                                    Auto-refresh: {autoRefreshEnabled ? 'ON' : 'OFF'}
                                </button>

                                {autoRefreshEnabled && (
                                    <span className="text-sm">
                                        Next refresh: {secondsUntilRefresh}s
                                    </span>
                                )}

                                <button
                                    onClick={handleManualRefreshClick}
                                    disabled={isRefreshing}
                                    className="px-3 py-1 text-sm bg-blue-500 hover:bg-blue-700 rounded-md transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                                >
                                    {isRefreshing ? 'Refreshing...' : 'Refresh Now'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Aggregate Metrics */}
                    {aggregateMetrics && (
                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                            <div className="bg-blue-700 rounded-md px-3 py-2">
                                <div className="text-blue-200">Avg Temperature</div>
                                <div className="text-xl font-semibold">
                                    {aggregateMetrics.averageTemperature.toFixed(1)}°C
                                </div>
                            </div>
                            <div className="bg-blue-700 rounded-md px-3 py-2">
                                <div className="text-blue-200">Avg Humidity</div>
                                <div className="text-xl font-semibold">
                                    {aggregateMetrics.averageHumidity.toFixed(1)}%
                                </div>
                            </div>
                            <div className="bg-blue-700 rounded-md px-3 py-2">
                                <div className="text-blue-200">Total Power</div>
                                <div className="text-xl font-semibold">
                                    {aggregateMetrics.totalPowerConsumption.toFixed(0)}W
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </header>

            {/* Main Content */}
            <main className="container mx-auto px-4 py-6">
                {/* API Warning */}
                {!apiHealthy && (
                    <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-md">
                        <div className="flex items-center">
                            <div className="flex-shrink-0">
                                <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                </svg>
                            </div>
                            <div className="ml-3">
                                <p className="text-sm text-yellow-700">
                                    Unable to connect to the backend API. Please ensure the API server is running at http://localhost:8000
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Region Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                    {REGIONS.map((regionId) => (
                        <div key={regionId} className="relative">
                            <RegionCard
                                regionId={regionId}
                                sensorData={sensorData[regionId]}
                                lastUpdated={lastUpdated[regionId]}
                                alerts={alerts[regionId]}
                            />

                            {/* Prediction Button */}
                            {sensorData[regionId] && (
                                <div className="mt-2">
                                    <button
                                        onClick={() => handleRequestPrediction(regionId)}
                                        disabled={predictionLoading[regionId]}
                                        className="w-full px-3 py-2 text-sm bg-purple-600 text-white rounded-md hover:bg-purple-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                                    >
                                        {predictionLoading[regionId] ? 'Requesting...' : 'Request Prediction'}
                                    </button>

                                    {/* Display Prediction */}
                                    {predictions[regionId] && (
                                        <div className="mt-2 p-2 bg-white rounded-md border border-gray-200 text-sm">
                                            <div className="font-semibold text-gray-700">Cooling Action:</div>
                                            <div className={`mt-1 font-medium ${predictions[regionId]!.action === 'increase_cooling' ? 'text-red-600' :
                                                predictions[regionId]!.action === 'decrease_cooling' ? 'text-blue-600' :
                                                    'text-green-600'
                                                }`}>
                                                {predictions[regionId]!.action.replace('_', ' ').toUpperCase()}
                                            </div>
                                            <div className="mt-1 text-xs text-gray-500">
                                                {predictions[regionId]!.timestamp.toLocaleTimeString()}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>

                {/* Sensor Input Form */}
                <div className="max-w-2xl mx-auto">
                    <SensorInputForm
                        onSubmit={handleSubmitReading}
                        isSubmitting={isSubmitting}
                    />
                </div>
            </main>
        </div>
    );
}

export default App;
