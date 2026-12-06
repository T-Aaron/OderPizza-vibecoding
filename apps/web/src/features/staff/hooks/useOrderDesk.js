import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../../../lib/api.js';
import { usePollingResource } from '../../../hooks/usePollingResource.js';

const EMPTY_LIST = { orders: [], total: 0 };

export function useOrderDesk(onExpired) {
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState(null);
  const mutationInFlight = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadList = useCallback(
    (signal) => api(`/staff/orders?status=${filter}&page=${page}`, { signal }),
    [filter, page],
  );
  const loadDetail = useCallback(
    (signal) => api(`/staff/orders/${selectedId}`, { signal }),
    [selectedId],
  );
  const list = usePollingResource(loadList, {
    key: `${filter}:${page}`,
    enabled: !busy,
  });
  const detail = usePollingResource(loadDetail, {
    key: selectedId,
    enabled: Boolean(selectedId) && !busy,
  });
  const error = mutationError || list.error || detail.error;

  useEffect(() => {
    if (error?.status === 401) onExpired();
  }, [error, onExpired]);

  function refresh() {
    list.refresh();
    detail.refresh();
  }

  async function update(status, reason) {
    const order = detail.data;
    if (!order || mutationInFlight.current) return false;
    mutationInFlight.current = true;
    setBusy(true);
    setMutationError(null);
    try {
      const updated = await api(`/staff/orders/${order.id}/status`, {
        method: 'PATCH',
        body: { status, expectedStatus: order.status, reason },
      });
      if (mounted.current) {
        detail.replaceData(updated);
        refresh();
      }
      return true;
    } catch (error) {
      if (mounted.current) {
        setMutationError(error);
        // Reconcile even after a network error: the update may have committed.
        refresh();
      }
      return false;
    } finally {
      mutationInFlight.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return {
    list: list.data || EMPTY_LIST,
    loading: list.loading,
    selected: detail.data,
    error: error?.message || '',
    busy,
    filter,
    setFilter,
    page,
    setPage,
    selectedId,
    setSelectedId,
    update,
    refresh,
  };
}
