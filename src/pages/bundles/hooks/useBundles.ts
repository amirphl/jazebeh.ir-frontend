import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../hooks/useAuth';
import { useLanguage } from '../../../hooks/useLanguage';
import apiService from '../../../services/api';
import { getApiErrorMessage } from '../../../utils/errorHandler';
import { BundleListItem } from '../../../types/bundle';
import bundlesApi from '../api';
import { BundlesCopy } from '../translations';

interface UseBundlesOptions {
  copy: BundlesCopy;
}

export const useBundles = ({ copy }: UseBundlesOptions) => {
  const { accessToken } = useAuth();
  const { language } = useLanguage();
  const [items, setItems] = useState<BundleListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [titleFilter, setTitleFilter] = useState('');
  const [debouncedTitleFilter, setDebouncedTitleFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [debouncedCustomerFilter, setDebouncedCustomerFilter] = useState('');
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const requestIdRef = useRef(0);
  const requestAbortRef = useRef<AbortController | null>(null);

  const fetchBundles = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    requestAbortRef.current?.abort();
    const controller = new AbortController();
    requestAbortRef.current = controller;
    if (!accessToken) {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    setItems([]);
    try {
      apiService.setAccessToken(accessToken);
      const response = await bundlesApi.list(
        {
          page,
          limit,
          title: debouncedTitleFilter.trim() || undefined,
          target_customer_name: debouncedCustomerFilter.trim() || undefined,
        },
        controller.signal
      );
      if (requestId !== requestIdRef.current) return;
      if (!response.success || !response.data) {
        throw new Error(
          getApiErrorMessage(response, language, copy.messages.listLoadFailed)
        );
      }
      const pagination = response.data.pagination;
      const pages = Math.max(pagination.total_pages || 1, 1);
      if (page > pages) {
        setPage(pages);
        return;
      }
      setItems(response.data.items || []);
      setTotalItems(pagination.total_items ?? pagination.total ?? 0);
      setTotalPages(pages);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setItems([]);
      setError(
        err instanceof Error ? err.message : copy.messages.listLoadFailed
      );
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [
    accessToken,
    copy.messages.listLoadFailed,
    language,
    page,
    limit,
    debouncedTitleFilter,
    debouncedCustomerFilter,
  ]);

  useEffect(() => {
    if (
      titleFilter === debouncedTitleFilter &&
      customerFilter === debouncedCustomerFilter
    )
      return;
    const timeoutId = window.setTimeout(() => {
      setDebouncedTitleFilter(titleFilter);
      setDebouncedCustomerFilter(customerFilter);
      setPage(1);
    }, 400);

    return () => window.clearTimeout(timeoutId);
  }, [
    titleFilter,
    customerFilter,
    debouncedTitleFilter,
    debouncedCustomerFilter,
  ]);

  useEffect(() => {
    void fetchBundles();
    return () => {
      requestIdRef.current += 1;
      requestAbortRef.current?.abort();
    };
  }, [fetchBundles]);

  const clearFilters = useCallback(() => {
    setTitleFilter('');
    setCustomerFilter('');
    setDebouncedTitleFilter('');
    setDebouncedCustomerFilter('');
    setPage(1);
  }, []);

  return {
    items,
    loading,
    error,
    page,
    limit,
    titleFilter,
    customerFilter,
    totalItems,
    totalPages,
    setPage,
    setLimit,
    setTitleFilter,
    setCustomerFilter,
    clearFilters,
    retry: fetchBundles,
  };
};
