import { RegionId, SensorReading, Alert } from '../types';

/**
 * Props for the RegionCard component
 */
export interface RegionCardProps {
    regionId: RegionId;
    sensorData: SensorReading | null;
    lastUpdated: Date | null;
    alerts: Alert[];
}

/**
 * RegionCard component displays real-time sensor data for a single datacenter region
 * 
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 5.6, 5.7, 5.8
 */
export function RegionCard({ regionId, sensorData, lastUpdated, alerts }: RegionCardProps) {
    // Format timestamp for display
    const formatTimestamp = (date: Date | null): string => {
        if (!date) return 'Never';
        return date.toLocaleString();
    };

    // Format numeric values with units
    const formatTemperature = (temp: number): string => `${temp.toFixed(1)}°C`;
    const formatHumidity = (humidity: number): string => `${humidity.toFixed(1)}%`;
    const formatPower = (power: number): string => `${power.toFixed(0)} W`;

    return (
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 hover:shadow-lg transition-shadow">
            {/* Region Header */}
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
                    {regionId}
                </h2>

                {/* Alert Indicators */}
                {alerts.length > 0 && (
                    <div className="flex gap-2">
                        {alerts.map((alert, index) => (
                            <div
                                key={index}
                                className={`px-2 py-1 rounded text-xs font-semibold ${alert.type === 'high_temperature'
                                        ? 'bg-red-100 text-red-800'
                                        : 'bg-yellow-100 text-yellow-800'
                                    }`}
                                title={alert.message}
                            >
                                {alert.type === 'high_temperature' ? '🌡️ HIGH TEMP' : '💧 HIGH HUMIDITY'}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Sensor Data Display */}
            {sensorData ? (
                <div className="space-y-3">
                    {/* Temperature */}
                    <div className="flex justify-between items-center py-2 border-b border-gray-200">
                        <span className="text-sm sm:text-base text-gray-600 font-medium">Temperature</span>
                        <span className="text-base sm:text-lg font-semibold text-gray-900">
                            {formatTemperature(sensorData.temperature)}
                        </span>
                    </div>

                    {/* Humidity */}
                    <div className="flex justify-between items-center py-2 border-b border-gray-200">
                        <span className="text-sm sm:text-base text-gray-600 font-medium">Humidity</span>
                        <span className="text-base sm:text-lg font-semibold text-gray-900">
                            {formatHumidity(sensorData.humidity)}
                        </span>
                    </div>

                    {/* Power Consumption */}
                    <div className="flex justify-between items-center py-2 border-b border-gray-200">
                        <span className="text-sm sm:text-base text-gray-600 font-medium">Power Consumption</span>
                        <span className="text-base sm:text-lg font-semibold text-gray-900">
                            {formatPower(sensorData.power_consumption)}
                        </span>
                    </div>

                    {/* Cooling Setpoint */}
                    <div className="flex justify-between items-center py-2 border-b border-gray-200">
                        <span className="text-sm sm:text-base text-gray-600 font-medium">Cooling Setpoint</span>
                        <span className="text-base sm:text-lg font-semibold text-gray-900">
                            {formatTemperature(sensorData.cooling_setpoint)}
                        </span>
                    </div>
                </div>
            ) : (
                <div className="text-center py-8 text-gray-500">
                    <p>No sensor data available</p>
                </div>
            )}

            {/* Last Updated Timestamp */}
            <div className="mt-4 pt-3 border-t border-gray-200">
                <p className="text-xs sm:text-sm text-gray-500">
                    Last Updated: <span className="font-medium">{formatTimestamp(lastUpdated)}</span>
                </p>
            </div>
        </div>
    );
}
