import { useCallback, useEffect, useRef, useState } from 'react';
import { apiService } from '../../../services/api';
import type { BundleListItem } from '../../../types/bundle';
import type { BundleOption } from './useBundles';

function toOption(item: BundleListItem): BundleOption {
  return {
    value: String(item.id),
    label: item.title || String(item.id),
    jobCategory: item.job_category?.trim() || '-',
    job: item.job?.trim() || '-',
  };
}

export function useCampaignBundlePages(
  token: string | null,
  bundleId?: number | null,
  searchTerm = ''
) {
  const [options, setOptions] = useState<BundleOption[]>([]);
  const [saved, setSaved] = useState<BundleOption | null>(null);
  const [selectedError, setSelectedError] = useState<string | null>(null);
  const [selectedLoading, setSelectedLoading] = useState(false);
  const [selectedRetryVersion, setSelectedRetryVersion] = useState(0);
  const retrySelected = useCallback(
    () => setSelectedRetryVersion(version => version + 1),
    []
  );
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const nextPage = useRef(1);
  const active = useRef<AbortController | null>(null);
  const title = useRef('');
  const debouncePending = useRef(false);

  const load = useCallback(async () => {
    if (
      !token ||
      debouncePending.current ||
      active.current ||
      !nextPage.current
    )
      return;
    const controller = new AbortController();
    active.current = controller;
    const page = nextPage.current;
    setLoading(true);
    setFailed(false);
    try {
      apiService.setAccessToken(token);
      const response = await apiService.listBundles(
        { page, limit: 10, ...(title.current ? { title: title.current } : {}) },
        controller.signal
      );
      if (controller.signal.aborted) return;
      if (!response.success || !response.data) throw new Error();
      const items = response.data.items.map(toOption);
      setOptions(previous =>
        Array.from(
          new Map(
            [...previous, ...items].map(option => [option.value, option])
          ).values()
        )
      );
      const more = page < response.data.pagination.total_pages;
      nextPage.current = more ? page + 1 : 0;
      setHasMore(more);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    } finally {
      if (!controller.signal.aborted) {
        active.current = null;
        setLoading(false);
      }
    }
  }, [token]);

  useEffect(() => {
    // Invalidate the previous query immediately, even while the new input is
    // still inside the debounce window.
    active.current?.abort();
    active.current = null;
    nextPage.current = 1;
    setOptions([]);
    setHasMore(true);
    setFailed(false);
    setLoading(Boolean(token));
    debouncePending.current = true;
    const timeout = window.setTimeout(() => {
      title.current = searchTerm.trim();
      debouncePending.current = false;
      void load();
    }, 400);
    return () => {
      window.clearTimeout(timeout);
      active.current?.abort();
      active.current = null;
    };
  }, [load, token, searchTerm]);

  const selected = options.find(option => option.value === String(bundleId));
  const firstPageLoaded = nextPage.current !== 1;
  useEffect(() => {
    setSaved(null);
    setSelectedError(null);
    setSelectedLoading(false);
  }, [token, bundleId]);
  useEffect(() => {
    if (selected) setSaved(selected);
  }, [selected]);
  useEffect(() => {
    if (!token || !bundleId || selected || !firstPageLoaded) {
      setSelectedLoading(false);
      if (selected) setSelectedError(null);
      return;
    }
    const controller = new AbortController();
    setSelectedLoading(true);
    setSelectedError(null);
    apiService.setAccessToken(token);
    void apiService
      .getBundle(bundleId, controller.signal)
      .then(response => {
        if (controller.signal.aborted) return;
        if (
          !response.success ||
          !response.data?.item ||
          response.data.item.id !== bundleId
        ) {
          throw new Error(response.error?.code || 'FETCH_FAILED');
        }
        setSaved(toOption(response.data.item));
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted)
          setSelectedError(
            error instanceof Error ? error.message : 'FETCH_FAILED'
          );
      })
      .finally(() => {
        if (!controller.signal.aborted) setSelectedLoading(false);
      });
    return () => controller.abort();
  }, [token, bundleId, selected, firstPageLoaded, selectedRetryVersion]);

  return {
    options,
    selected: selected || (saved?.value === String(bundleId) ? saved : null),
    loading,
    failed,
    selectedFailed: Boolean(selectedError),
    selectedLoading,
    retrySelected,
    hasMore,
    load,
  };
}
