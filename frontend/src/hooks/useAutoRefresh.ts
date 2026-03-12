/**
 * useAutoRefresh Hook
 * 
 * Custom React hook that manages automatic polling of backend API.
 * 
 * Features:
 * - Polls at specified interval when enabled
 * - Pauses when tab is not visible (Page Visibility API)
 * - Resumes and immediately refreshes when tab becomes visible
 * - Provides countdown timer
 * - Handles refresh errors gracefully
 * 
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.7
 */

import { useState, useEffect, useCallback, useRef } from 'react';

interface UseAutoRefreshReturn {
    secondsUntilRefresh: number;
    isRefreshing: boolean;
    manualRefresh: () => void;
}

/**
 * Hook for managing automatic data refresh with polling
 * 
 * @param enabled - Whether auto-refresh is enabled
 * @param intervalSeconds - Polling interval in seconds
 * @param onRefresh - Callback function to execute on refresh
 * @returns Object containing countdown state, loading state, and manual refresh function
 */
export function useAutoRefresh(
    enabled: boolean,
    intervalSeconds: number,
    onRefresh: () => Promise<void>
): UseAutoRefreshReturn {
    // State for countdown timer
    const [secondsUntilRefresh, setSecondsUntilRefresh] = useState<number>(intervalSeconds);

    // State for refresh loading indicator
    const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

    // Ref to track if tab is visible
    const isVisibleRef = useRef<boolean>(true);

    // Ref to store the interval timer
    const intervalRef = useRef<number | null>(null);

    // Ref to store the countdown timer
    const countdownRef = useRef<number | null>(null);

    /**
     * Execute refresh operation
     * - Sets isRefreshing to true
     * - Calls onRefresh callback
     * - Resets countdown timer
     * - Handles errors gracefully
     */
    const executeRefresh = useCallback(async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } catch (error) {
            // Error handling is delegated to the onRefresh callback
            // We just ensure the loading state is cleared
            console.error('Auto-refresh error:', error);
        } finally {
            setIsRefreshing(false);
            // Reset countdown after refresh completes
            setSecondsUntilRefresh(intervalSeconds);
        }
    }, [onRefresh, intervalSeconds]);

    /**
     * Manual refresh function for immediate refresh
     * - Clears existing timers
     * - Executes refresh immediately
     * - Restarts polling cycle
     */
    const manualRefresh = useCallback(() => {
        // Clear existing timers
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (countdownRef.current) {
            clearInterval(countdownRef.current);
            countdownRef.current = null;
        }

        // Execute refresh immediately
        executeRefresh();
    }, [executeRefresh]);

    /**
     * Start countdown timer
     * - Decrements secondsUntilRefresh every second
     * - Triggers refresh when countdown reaches 0
     */
    const startCountdown = useCallback(() => {
        // Clear existing countdown
        if (countdownRef.current) {
            clearInterval(countdownRef.current);
        }

        // Reset countdown
        setSecondsUntilRefresh(intervalSeconds);

        // Start countdown timer (1 second intervals)
        countdownRef.current = setInterval(() => {
            setSecondsUntilRefresh(prev => {
                if (prev <= 1) {
                    return intervalSeconds;
                }
                return prev - 1;
            });
        }, 1000);
    }, [intervalSeconds]);

    /**
     * Start polling interval
     * - Executes refresh at specified interval
     * - Maintains countdown timer
     */
    const startPolling = useCallback(() => {
        // Clear existing interval
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }

        // Start countdown
        startCountdown();

        // Start polling interval
        intervalRef.current = setInterval(() => {
            executeRefresh();
        }, intervalSeconds * 1000);
    }, [intervalSeconds, executeRefresh, startCountdown]);

    /**
     * Stop polling and countdown
     */
    const stopPolling = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (countdownRef.current) {
            clearInterval(countdownRef.current);
            countdownRef.current = null;
        }
    }, []);

    /**
     * Handle page visibility changes
     * - Pause polling when tab is hidden
     * - Resume and immediately refresh when tab becomes visible
     */
    useEffect(() => {
        // Initialize visibility state
        isVisibleRef.current = document.visibilityState === 'visible';

        const handleVisibilityChange = () => {
            const isVisible = document.visibilityState === 'visible';

            if (isVisible && !isVisibleRef.current && enabled) {
                // Tab became visible - resume and immediately refresh
                isVisibleRef.current = true;
                executeRefresh().then(() => {
                    // Restart polling after immediate refresh
                    if (enabled) {
                        startPolling();
                    }
                });
            } else if (!isVisible && isVisibleRef.current) {
                // Tab became hidden - pause polling
                isVisibleRef.current = false;
                stopPolling();
            }
        };

        // Add event listener for visibility changes
        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Cleanup
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [enabled, executeRefresh, startPolling, stopPolling]);

    /**
     * Handle enabled state and interval changes
     * - Start polling when enabled is true
     * - Stop polling when enabled is false
     * - Restart polling when interval changes
     */
    useEffect(() => {
        if (enabled && isVisibleRef.current) {
            // Start polling
            startPolling();
        } else {
            // Stop polling
            stopPolling();
            // Reset countdown when disabled
            setSecondsUntilRefresh(intervalSeconds);
        }

        // Cleanup on unmount or when dependencies change
        return () => {
            stopPolling();
        };
    }, [enabled, intervalSeconds, startPolling, stopPolling]);

    return {
        secondsUntilRefresh,
        isRefreshing,
        manualRefresh,
    };
}

export default useAutoRefresh;
