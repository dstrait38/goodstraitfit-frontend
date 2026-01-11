import { useState, useCallback, useEffect, useRef } from 'react';
import { AxiosError } from 'axios';

interface FormMessages {
  success: string | null;
  error: string | null;
}

interface UseFormMessagesOptions {
  /** Auto-dismiss timeout in milliseconds (default: 5000, 0 to disable) */
  autoDismissMs?: number;
}

interface UseFormMessagesReturn extends FormMessages {
  setSuccess: (message: string) => void;
  setError: (message: string) => void;
  clearMessages: () => void;
  /** Helper to extract error message from Axios error or unknown error */
  handleError: (error: unknown, fallbackMessage: string) => void;
}

/**
 * Custom hook for managing form success/error messages with auto-dismiss.
 *
 * Features:
 * - Success and error message state management
 * - Auto-dismiss after configurable timeout
 * - Axios error extraction helper
 * - Clears opposite message type when setting new message
 *
 * @param options Configuration options
 * @returns Object with message state and setter functions
 */
export function useFormMessages(
  options: UseFormMessagesOptions = {}
): UseFormMessagesReturn {
  const { autoDismissMs = 5000 } = options;

  const [success, setSuccessState] = useState<string | null>(null);
  const [error, setErrorState] = useState<string | null>(null);

  const successTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear timeouts on unmount
  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
    };
  }, []);

  const clearMessages = useCallback(() => {
    setSuccessState(null);
    setErrorState(null);
    if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
    if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
  }, []);

  const setSuccess = useCallback(
    (message: string) => {
      // Clear any existing error
      setErrorState(null);
      if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);

      setSuccessState(message);

      // Auto-dismiss
      if (autoDismissMs > 0) {
        if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);
        successTimeoutRef.current = setTimeout(() => {
          setSuccessState(null);
        }, autoDismissMs);
      }
    },
    [autoDismissMs]
  );

  const setError = useCallback(
    (message: string) => {
      // Clear any existing success
      setSuccessState(null);
      if (successTimeoutRef.current) clearTimeout(successTimeoutRef.current);

      setErrorState(message);

      // Auto-dismiss errors too (optional - remove if you want errors to persist)
      if (autoDismissMs > 0) {
        if (errorTimeoutRef.current) clearTimeout(errorTimeoutRef.current);
        errorTimeoutRef.current = setTimeout(() => {
          setErrorState(null);
        }, autoDismissMs);
      }
    },
    [autoDismissMs]
  );

  const handleError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      if (err instanceof AxiosError) {
        setError(err.response?.data?.error || fallbackMessage);
      } else if (err instanceof Error) {
        setError(err.message || fallbackMessage);
      } else {
        setError(fallbackMessage);
      }
    },
    [setError]
  );

  return {
    success,
    error,
    setSuccess,
    setError,
    clearMessages,
    handleError,
  };
}
