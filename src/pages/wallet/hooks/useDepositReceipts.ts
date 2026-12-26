import { useCallback, useEffect, useRef, useState } from 'react';
import apiService from '../../../services/api';
import { DepositReceiptItem, ListDepositReceiptsResponse } from '../../../types/payments';

export const useDepositReceipts = (accessToken?: string | null, lang?: string) => {
  const [items, setItems] = useState<DepositReceiptItem[]>([]);
  const [pagination, setPagination] = useState<ListDepositReceiptsResponse['pagination']>();
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const fetchingMore = useRef(false);

  const fetchPage = useCallback(async (page: number, append: boolean, overrideLang?: string) => {
    if (!accessToken || (append && fetchingMore.current)) return;
    const id = ++requestId.current;
    fetchingMore.current = append;
    setLoading(!append);
    setLoadingMore(append);
    setError(null);
    if (!append) {
      setItems([]);
      setPagination(undefined);
    }
    apiService.setAccessToken(accessToken);
    try {
      const response = await apiService.listDepositReceipts(overrideLang || lang, page, pageSize);
      if (id !== requestId.current) return;
      if (!response.success || !response.data) throw new Error(response.message || 'Failed to load deposit receipts');
      const data = response.data;
      setItems(current => append ? [...current, ...(data.items || [])] : (data.items || []));
      setPagination(data.pagination);
    } catch (e) {
      if (id === requestId.current) setError(e instanceof Error ? e.message : 'Network error');
    } finally {
      if (id === requestId.current) {
        fetchingMore.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, [accessToken, lang, pageSize]);

  useEffect(() => {
    if (accessToken) void fetchPage(1, false);
    else { setItems([]); setPagination(undefined); setLoading(false); setLoadingMore(false); }
    return () => { requestId.current++; fetchingMore.current = false; };
  }, [accessToken, fetchPage]);

  const refresh = useCallback((overrideLang?: string) => fetchPage(1, false, overrideLang), [fetchPage]);
  const hasMore = !!pagination && pagination.page < pagination.total_pages;
  const loadNextPage = useCallback(() => {
    if (hasMore && pagination) return fetchPage(pagination.page + 1, true);
  }, [fetchPage, hasMore, pagination]);
  return { items, loading, loadingMore, error, refresh, pagination, pageSize, setPageSize, hasMore, loadNextPage };
};

export type UseDepositReceiptsReturn = ReturnType<typeof useDepositReceipts>;
