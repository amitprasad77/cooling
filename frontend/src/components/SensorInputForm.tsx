import { useState, FormEvent } from 'react';
import { RegionId, SensorReading } from '../types';

export interface SensorInputFormProps {
    onSubmit: (reading: SensorReading) => Promise<void>;
    isSubmitting: boolean;
}

export function SensorInputForm({ onSubmit, isSubmitting }: SensorInputFormProps) {
    const [formData, setFormData] = useState({
        regionId: 'ROI_A' as RegionId,
        temperature: '',
        humidity: '',
        powerConsumption: '',
        coolingSetpoint: ''
    });

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();

        // Validate all fields are filled
        if (!formData.temperature || !formData.humidity || !formData.powerConsumption || !formData.coolingSetpoint) {
            alert('Please fill in all fields');
            return;
        }

        const reading: SensorReading = {
            region_id: formData.regionId,
            temperature: parseFloat(formData.temperature),
            humidity: parseFloat(formData.humidity),
            power_consumption: parseFloat(formData.powerConsumption),
            cooling_setpoint: parseFloat(formData.coolingSetpoint),
            timestamp: new Date().toISOString()
        };

        try {
            await onSubmit(reading);
            // Clear form on success
            setFormData({
                regionId: 'ROI_A',
                temperature: '',
                humidity: '',
                powerConsumption: '',
                coolingSetpoint: ''
            });
        } catch (error) {
            console.error('Form submission error:', error);
        }
    };

    return (
        <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
                Submit Sensor Reading
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
                {/* Region Selector */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Region
                    </label>
                    <select
                        value={formData.regionId}
                        onChange={(e) => handleInputChange('regionId', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                        <option value="ROI_A">ROI_A</option>
                        <option value="ROI_B">ROI_B</option>
                        <option value="ROI_C">ROI_C</option>
                        <option value="ROI_D">ROI_D</option>
                    </select>
                </div>

                {/* Temperature Input */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Temperature (°C)
                    </label>
                    <input
                        type="number"
                        step="0.1"
                        value={formData.temperature}
                        onChange={(e) => handleInputChange('temperature', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter temperature (e.g., 25.5)"
                        required
                    />
                </div>

                {/* Humidity Input */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Humidity (%)
                    </label>
                    <input
                        type="number"
                        step="0.1"
                        min="0"
                        max="100"
                        value={formData.humidity}
                        onChange={(e) => handleInputChange('humidity', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter humidity (0-100)"
                        required
                    />
                </div>

                {/* Power Consumption Input */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Power Consumption (W)
                    </label>
                    <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={formData.powerConsumption}
                        onChange={(e) => handleInputChange('powerConsumption', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter power consumption (e.g., 5000)"
                        required
                    />
                </div>

                {/* Cooling Setpoint Input */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                        Cooling Setpoint (°C)
                    </label>
                    <input
                        type="number"
                        step="0.1"
                        value={formData.coolingSetpoint}
                        onChange={(e) => handleInputChange('coolingSetpoint', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter cooling setpoint (e.g., 22)"
                        required
                    />
                </div>

                {/* Debug Info */}
                <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                    Debug: Region={formData.regionId}, Temp={formData.temperature}, Humidity={formData.humidity}, Power={formData.powerConsumption}, Setpoint={formData.coolingSetpoint}
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-2 px-4 bg-blue-600 text-white font-semibold rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? 'Submitting...' : 'Submit Reading'}
                </button>
            </form>
        </div>
    );
}