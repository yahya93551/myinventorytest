import { useState, useEffect, useCallback } from 'react';
import { apiGet } from '@/lib/apiClient';
import { Subscription } from '@/types';

interface UseSubscriptionReturn {
  subscription: Subscription | null;
  loading: boolean;
  error: string | null;
  isActive: boolean;
  refetch: () => Promise<void>;
}

export function useSubscription(): UseSubscriptionReturn {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSubscription = useCallback(async () => {
    try {
      const result = await apiGet<Subscription>('/api/subscriptions');
      return { data: result.data ?? null, error: null };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch subscription';
      return { data: null, error: errorMessage };
    }
  }, []);

  const fetchSubscription = useCallback(async () => {
    setLoading(true);
    setError(null);

    const result = await loadSubscription();
    setSubscription(result.data);
    setError(result.error);
    setLoading(false);
  }, [loadSubscription]);

  useEffect(() => {
    let active = true;

    void loadSubscription().then((result) => {
      if (!active) return;
      setSubscription(result.data);
      setError(result.error);
      setLoading(false);
    });

    return () => {
      active = false;
    };
  }, [loadSubscription]);

  const isActive = typeof subscription?.status === 'string' && subscription.status.toLowerCase() === 'active';

  return {
    subscription,
    loading,
    error,
    isActive,
    refetch: fetchSubscription,
  };
}
