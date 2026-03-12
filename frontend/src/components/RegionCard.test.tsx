import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RegionCard } from './RegionCard';
import { SensorReading, Alert } from '../types';

describe('RegionCard', () => {
    const mockSensorData: SensorReading = {
        region_id: 'ROI_A',
        temperature: 25.5,
        humidity: 60.2,
        power_consumption: 5000,
        cooling_setpoint: 22.0,
        timestamp: '2024-01-15T10:30:00Z'
    };

    const mockLastUpdated = new Date('2024-01-15T10:30:00Z');

    it('renders region identifier prominently', () => {
        render(
            <RegionCard
                regionId="ROI_A"
                sensorData={mockSensorData}
                lastUpdated={mockLastUpdated}
                alerts={[]}
            />
        );

        expect(screen.getByText('ROI_A')).toBeInTheDocument();
    });

    it('displays all sensor data values', () => {
        render(
            <RegionCard
                regionId="ROI_B"
                sensorData={mockSensorData}
                lastUpdated={mockLastUpdated}
                alerts={[]}
            />
        );

        // Check temperature
        expect(screen.getByText('Temperature')).toBeInTheDocument();
        expect(screen.getByText('25.5°C')).toBeInTheDocument();

        // Check humidity
        expect(screen.getByText('Humidity')).toBeInTheDocument();
        expect(screen.getByText('60.2%')).toBeInTheDocument();

        // Check power consumption
        expect(screen.getByText('Power Consumption')).toBeInTheDocument();
        expect(screen.getByText('5000 W')).toBeInTheDocument();

        // Check cooling setpoint
        expect(screen.getByText('Cooling Setpoint')).toBeInTheDocument();
        expect(screen.getByText('22.0°C')).toBeInTheDocument();
    });

    it('displays last updated timestamp', () => {
        render(
            <RegionCard
                regionId="ROI_C"
                sensorData={mockSensorData}
                lastUpdated={mockLastUpdated}
                alerts={[]}
            />
        );

        expect(screen.getByText(/Last Updated:/)).toBeInTheDocument();
    });

    it('displays "Never" when lastUpdated is null', () => {
        render(
            <RegionCard
                regionId="ROI_D"
                sensorData={mockSensorData}
                lastUpdated={null}
                alerts={[]}
            />
        );

        expect(screen.getByText(/Never/)).toBeInTheDocument();
    });

    it('displays high temperature alert indicator', () => {
        const highTempAlert: Alert = {
            type: 'high_temperature',
            severity: 'warning',
            message: 'Temperature exceeds 30°C',
            timestamp: new Date()
        };

        render(
            <RegionCard
                regionId="ROI_A"
                sensorData={mockSensorData}
                lastUpdated={mockLastUpdated}
                alerts={[highTempAlert]}
            />
        );

        expect(screen.getByText(/HIGH TEMP/)).toBeInTheDocument();
    });

    it('displays high humidity alert indicator', () => {
        const highHumidityAlert: Alert = {
            type: 'high_humidity',
            severity: 'warning',
            message: 'Humidity exceeds 70%',
            timestamp: new Date()
        };

        render(
            <RegionCard
                regionId="ROI_B"
                sensorData={mockSensorData}
                lastUpdated={mockLastUpdated}
                alerts={[highHumidityAlert]}
            />
        );

        expect(screen.getByText(/HIGH HUMIDITY/)).toBeInTheDocument();
    });

    it('displays multiple alerts simultaneously', () => {
        const alerts: Alert[] = [
            {
                type: 'high_temperature',
                severity: 'warning',
                message: 'Temperature exceeds 30°C',
                timestamp: new Date()
            },
            {
                type: 'high_humidity',
                severity: 'warning',
                message: 'Humidity exceeds 70%',
                timestamp: new Date()
            }
        ];

        render(
            <RegionCard
                regionId="ROI_C"
                sensorData={mockSensorData}
                lastUpdated={mockLastUpdated}
                alerts={alerts}
            />
        );

        expect(screen.getByText(/HIGH TEMP/)).toBeInTheDocument();
        expect(screen.getByText(/HIGH HUMIDITY/)).toBeInTheDocument();
    });

    it('displays "No sensor data available" when sensorData is null', () => {
        render(
            <RegionCard
                regionId="ROI_D"
                sensorData={null}
                lastUpdated={null}
                alerts={[]}
            />
        );

        expect(screen.getByText('No sensor data available')).toBeInTheDocument();
    });

    it('renders with all four region IDs', () => {
        const regions: Array<'ROI_A' | 'ROI_B' | 'ROI_C' | 'ROI_D'> = ['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D'];

        regions.forEach(regionId => {
            const { unmount } = render(
                <RegionCard
                    regionId={regionId}
                    sensorData={{ ...mockSensorData, region_id: regionId }}
                    lastUpdated={mockLastUpdated}
                    alerts={[]}
                />
            );

            expect(screen.getByText(regionId)).toBeInTheDocument();
            unmount();
        });
    });

    it('formats temperature values with one decimal place', () => {
        const sensorData: SensorReading = {
            ...mockSensorData,
            temperature: 28.456
        };

        render(
            <RegionCard
                regionId="ROI_A"
                sensorData={sensorData}
                lastUpdated={mockLastUpdated}
                alerts={[]}
            />
        );

        expect(screen.getByText('28.5°C')).toBeInTheDocument();
    });

    it('formats humidity values with one decimal place', () => {
        const sensorData: SensorReading = {
            ...mockSensorData,
            humidity: 75.789
        };

        render(
            <RegionCard
                regionId="ROI_B"
                sensorData={sensorData}
                lastUpdated={mockLastUpdated}
                alerts={[]}
            />
        );

        expect(screen.getByText('75.8%')).toBeInTheDocument();
    });

    it('formats power consumption as integer watts', () => {
        const sensorData: SensorReading = {
            ...mockSensorData,
            power_consumption: 5432.789
        };

        render(
            <RegionCard
                regionId="ROI_C"
                sensorData={sensorData}
                lastUpdated={mockLastUpdated}
                alerts={[]}
            />
        );

        expect(screen.getByText('5433 W')).toBeInTheDocument();
    });
});
