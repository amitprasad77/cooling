import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { SensorInputForm } from './SensorInputForm';

describe('SensorInputForm', () => {
    let mockOnSubmit: ReturnType<typeof vi.fn<[any], Promise<void>>>;

    beforeEach(() => {
        mockOnSubmit = vi.fn<[any], Promise<void>>().mockResolvedValue(undefined);
    });

    it('renders all input fields and region selector', () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        expect(screen.getByLabelText(/region/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/temperature/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/humidity/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/power consumption/i)).toBeInTheDocument();
        expect(screen.getByLabelText(/cooling setpoint/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /submit reading/i })).toBeInTheDocument();
    });

    it('has all region options in the dropdown', () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        const regionSelect = screen.getByLabelText(/region/i) as HTMLSelectElement;
        const options = Array.from(regionSelect.options).map(opt => opt.value);

        expect(options).toEqual(['ROI_A', 'ROI_B', 'ROI_C', 'ROI_D']);
    });

    it('disables submit button when form is invalid', () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        const submitButton = screen.getByRole('button', { name: /submit reading/i });
        expect(submitButton).toBeDisabled();
    });

    it('disables submit button when isSubmitting is true', () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={true} />);

        const submitButton = screen.getByRole('button', { name: /submitting/i });
        expect(submitButton).toBeDisabled();
    });

    it('shows validation errors when invalid data is entered', async () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        const humidityInput = screen.getByLabelText(/humidity/i);

        // Enter invalid humidity (> 100)
        fireEvent.change(humidityInput, { target: { value: '150' } });
        fireEvent.blur(humidityInput);

        await waitFor(() => {
            expect(screen.getByText(/humidity must be between 0 and 100/i)).toBeInTheDocument();
        });
    });

    it('submits form with valid data', async () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        // Fill in all fields with valid data
        fireEvent.change(screen.getByLabelText(/region/i), { target: { value: 'ROI_B' } });
        fireEvent.change(screen.getByLabelText(/temperature/i), { target: { value: '25.5' } });
        fireEvent.change(screen.getByLabelText(/humidity/i), { target: { value: '60' } });
        fireEvent.change(screen.getByLabelText(/power consumption/i), { target: { value: '5000' } });
        fireEvent.change(screen.getByLabelText(/cooling setpoint/i), { target: { value: '22' } });

        const submitButton = screen.getByRole('button', { name: /submit reading/i });

        await waitFor(() => {
            expect(submitButton).not.toBeDisabled();
        });

        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(mockOnSubmit).toHaveBeenCalledWith(
                expect.objectContaining({
                    region_id: 'ROI_B',
                    temperature: 25.5,
                    humidity: 60,
                    power_consumption: 5000,
                    cooling_setpoint: 22
                })
            );
        });
    });

    it('clears form after successful submission', async () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        // Fill in all fields
        fireEvent.change(screen.getByLabelText(/temperature/i), { target: { value: '25' } });
        fireEvent.change(screen.getByLabelText(/humidity/i), { target: { value: '60' } });
        fireEvent.change(screen.getByLabelText(/power consumption/i), { target: { value: '5000' } });
        fireEvent.change(screen.getByLabelText(/cooling setpoint/i), { target: { value: '22' } });

        const submitButton = screen.getByRole('button', { name: /submit reading/i });

        await waitFor(() => {
            expect(submitButton).not.toBeDisabled();
        });

        fireEvent.click(submitButton);

        await waitFor(() => {
            expect(mockOnSubmit).toHaveBeenCalled();
        });

        // Check that form fields are cleared
        expect((screen.getByLabelText(/temperature/i) as HTMLInputElement).value).toBe('');
        expect((screen.getByLabelText(/humidity/i) as HTMLInputElement).value).toBe('');
        expect((screen.getByLabelText(/power consumption/i) as HTMLInputElement).value).toBe('');
        expect((screen.getByLabelText(/cooling setpoint/i) as HTMLInputElement).value).toBe('');
    });

    it('validates negative power consumption', async () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={false} />);

        const powerInput = screen.getByLabelText(/power consumption/i);

        fireEvent.change(powerInput, { target: { value: '-100' } });
        fireEvent.blur(powerInput);

        await waitFor(() => {
            expect(screen.getByText(/power consumption must be non-negative/i)).toBeInTheDocument();
        });
    });

    it('disables all inputs when isSubmitting is true', () => {
        render(<SensorInputForm onSubmit={mockOnSubmit} isSubmitting={true} />);

        expect(screen.getByLabelText(/region/i)).toBeDisabled();
        expect(screen.getByLabelText(/temperature/i)).toBeDisabled();
        expect(screen.getByLabelText(/humidity/i)).toBeDisabled();
        expect(screen.getByLabelText(/power consumption/i)).toBeDisabled();
        expect(screen.getByLabelText(/cooling setpoint/i)).toBeDisabled();
    });
});
