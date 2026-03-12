/**
 * Unit tests for useAutoRefresh hook
 * 
 * Tests:
 * - Initial state is correct
 * - Polling starts when enabled is true
 * - Polling stops when enabled is false
 * - Manual refresh triggers immediate refresh
 * - Countdown timer decrements correctly
 * - Page visibility pauses and resumes polling
 * - Refresh errors are handled gracefully
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAutoRefresh } from './useAutoRefresh';

describe('useAutoRefresh', () => {
    let mockOnRefresh: ReturnType<typeof vi.fn<[], Promise<void>>>;

    beforeEach(() => {
        vi.useFakeTimers();
        mockOnRefresh = vi.fn<[], Promise<void>>().mockResolvedValue(undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('should initialize with correct countdown value', () => {
        const { result } = renderHook(() =>
            useAutoRefresh(false, 30, mockOnRefresh)
        );

        expect(result.current.secondsUntilRefresh).toBe(30);
        expect(result.current.isRefreshing).toBe(false);
    });

    it('should not start polling when enabled is false', () => {
        renderHook(() => useAutoRefresh(false, 30, mockOnRefresh));

        act(() => {
            vi.advanceTimersByTime(35000); // Advance past interval
        });

        expect(mockOnRefresh).not.toHaveBeenCalled();
    });

    it('should start polling when enabled is true', async () => {
        renderHook(() => useAutoRefresh(true, 5, mockOnRefresh));

        // Advance time to trigger first refresh
        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });

        expect(mockOnRefresh).toHaveBeenCalledTimes(1);
    });

    it('should decrement countdown timer every second', () => {
        const { result } = renderHook(() =>
            useAutoRefresh(true, 10, mockOnRefresh)
        );

        expect(result.current.secondsUntilRefresh).toBe(10);

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current.secondsUntilRefresh).toBe(9);

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current.secondsUntilRefresh).toBe(8);
    });

    it('should reset countdown after reaching zero', () => {
        const { result } = renderHook(() =>
            useAutoRefresh(true, 5, mockOnRefresh)
        );

        act(() => {
            vi.advanceTimersByTime(5000);
        });

        // Countdown should reset to interval value
        expect(result.current.secondsUntilRefresh).toBe(5);
    });

    it('should set isRefreshing to true during refresh', async () => {
        let resolveRefresh!: () => void;
        const refreshPromise = new Promise<void>((resolve) => {
            resolveRefresh = resolve;
        });
        mockOnRefresh.mockReturnValue(refreshPromise);

        const { result } = renderHook(() =>
            useAutoRefresh(true, 5, mockOnRefresh)
        );

        await act(async () => {
            vi.advanceTimersByTime(5000);
        });

        // Should be refreshing
        expect(result.current.isRefreshing).toBe(true);

        // Resolve the refresh
        await act(async () => {
            resolveRefresh();
            await refreshPromise;
        });

        // Should no longer be refreshing
        expect(result.current.isRefreshing).toBe(false);
    });

    it('should call manualRefresh immediately when invoked', async () => {
        const { result } = renderHook(() =>
            useAutoRefresh(true, 30, mockOnRefresh)
        );

        await act(async () => {
            result.current.manualRefresh();
            await Promise.resolve();
        });

        expect(mockOnRefresh).toHaveBeenCalledTimes(1);
    });

    it('should reset countdown after manual refresh', async () => {
        const { result } = renderHook(() =>
            useAutoRefresh(true, 30, mockOnRefresh)
        );

        // Advance time to decrement countdown
        act(() => {
            vi.advanceTimersByTime(10000);
        });

        expect(result.current.secondsUntilRefresh).toBe(20);

        // Manual refresh
        await act(async () => {
            result.current.manualRefresh();
            await Promise.resolve();
        });

        // Countdown should reset
        expect(result.current.secondsUntilRefresh).toBe(30);
    });

    it('should handle refresh errors gracefully', async () => {
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => { });
        mockOnRefresh.mockRejectedValue(new Error('Refresh failed'));

        const { result } = renderHook(() =>
            useAutoRefresh(true, 5, mockOnRefresh)
        );

        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });

        expect(mockOnRefresh).toHaveBeenCalled();

        // Should log error
        expect(consoleErrorSpy).toHaveBeenCalled();

        // Should clear loading state
        expect(result.current.isRefreshing).toBe(false);

        consoleErrorSpy.mockRestore();
    });

    it('should pause polling when tab becomes hidden', async () => {
        // Mock document.visibilityState
        Object.defineProperty(document, 'visibilityState', {
            writable: true,
            configurable: true,
            value: 'visible',
        });

        renderHook(() => useAutoRefresh(true, 5, mockOnRefresh));

        // Simulate tab becoming hidden
        await act(async () => {
            Object.defineProperty(document, 'visibilityState', {
                writable: true,
                configurable: true,
                value: 'hidden',
            });
            document.dispatchEvent(new Event('visibilitychange'));
        });

        // Advance time - should not trigger refresh while hidden
        await act(async () => {
            vi.advanceTimersByTime(10000);
        });

        // Should not have called refresh while hidden
        expect(mockOnRefresh).not.toHaveBeenCalled();
    });

    it('should resume and immediately refresh when tab becomes visible', async () => {
        // Start with hidden tab
        Object.defineProperty(document, 'visibilityState', {
            writable: true,
            configurable: true,
            value: 'hidden',
        });

        renderHook(() => useAutoRefresh(true, 30, mockOnRefresh));

        // Simulate tab becoming visible
        await act(async () => {
            Object.defineProperty(document, 'visibilityState', {
                writable: true,
                configurable: true,
                value: 'visible',
            });
            document.dispatchEvent(new Event('visibilitychange'));
            await Promise.resolve();
        });

        // Should immediately trigger refresh
        expect(mockOnRefresh).toHaveBeenCalledTimes(1);
    });

    it('should stop polling when enabled changes to false', async () => {
        const { rerender } = renderHook(
            ({ enabled }) => useAutoRefresh(enabled, 5, mockOnRefresh),
            { initialProps: { enabled: true } }
        );

        // Wait for first refresh
        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });

        expect(mockOnRefresh).toHaveBeenCalledTimes(1);

        // Disable auto-refresh
        rerender({ enabled: false });

        // Advance time - should not trigger more refreshes
        await act(async () => {
            vi.advanceTimersByTime(10000);
        });

        // Should still only have been called once
        expect(mockOnRefresh).toHaveBeenCalledTimes(1);
    });

    it('should restart polling when interval changes', async () => {
        const { rerender } = renderHook(
            ({ interval }) => useAutoRefresh(true, interval, mockOnRefresh),
            { initialProps: { interval: 10 } }
        );

        // Change interval
        rerender({ interval: 5 });

        // Advance time by new interval
        await act(async () => {
            vi.advanceTimersByTime(5000);
            await Promise.resolve();
        });

        expect(mockOnRefresh).toHaveBeenCalled();
    });

    it('should reset countdown to new interval when interval changes', () => {
        const { result, rerender } = renderHook(
            ({ interval }) => useAutoRefresh(true, interval, mockOnRefresh),
            { initialProps: { interval: 10 } }
        );

        expect(result.current.secondsUntilRefresh).toBe(10);

        // Change interval
        rerender({ interval: 30 });

        // Countdown should reset to new interval
        expect(result.current.secondsUntilRefresh).toBe(30);
    });

    it('should clean up timers on unmount', () => {
        const { unmount } = renderHook(() =>
            useAutoRefresh(true, 5, mockOnRefresh)
        );

        unmount();

        // Advance time after unmount
        act(() => {
            vi.advanceTimersByTime(10000);
        });

        // Should not call refresh after unmount
        expect(mockOnRefresh).not.toHaveBeenCalled();
    });

    it('should handle multiple manual refreshes in quick succession', async () => {
        const { result } = renderHook(() =>
            useAutoRefresh(true, 30, mockOnRefresh)
        );

        // Trigger multiple manual refreshes
        await act(async () => {
            result.current.manualRefresh();
            await Promise.resolve();
            result.current.manualRefresh();
            await Promise.resolve();
            result.current.manualRefresh();
            await Promise.resolve();
        });

        // Should handle gracefully (exact count may vary due to timing)
        expect(mockOnRefresh).toHaveBeenCalled();
    });

    it('should maintain countdown when disabled', () => {
        const { result } = renderHook(() =>
            useAutoRefresh(false, 30, mockOnRefresh)
        );

        expect(result.current.secondsUntilRefresh).toBe(30);

        act(() => {
            vi.advanceTimersByTime(5000);
        });

        // Countdown should not change when disabled
        expect(result.current.secondsUntilRefresh).toBe(30);
    });
});
