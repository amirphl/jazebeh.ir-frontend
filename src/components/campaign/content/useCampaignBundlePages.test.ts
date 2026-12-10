import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, jest } from '@jest/globals';
import { apiService } from '../../../services/api';
import { useCampaignBundlePages } from './useCampaignBundlePages';

it('exposes and retries a saved-bundle detail failure without fetching another result page', async () => {
  const list = jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: {
      items: [{ id: 1, title: 'Other bundle' }],
      pagination: { total_pages: 2 },
    },
  } as any);
  const get = jest
    .spyOn(apiService, 'getBundle')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({
      success: true,
      data: { item: { id: 23, title: 'Saved bundle' } },
    } as any);
  try {
    const { result } = renderHook(() => useCampaignBundlePages('token', 23));
    await waitFor(() => expect(result.current.selectedFailed).toBe(true));
    expect(result.current.failed).toBe(false);
    expect(result.current.selected).toBeNull();
    act(() => result.current.retrySelected());
    await waitFor(() =>
      expect(result.current.selected?.label).toBe('Saved bundle')
    );
    expect(result.current.selectedFailed).toBe(false);
    expect(list).toHaveBeenCalledTimes(1);
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls.map(([id]) => id)).toEqual([23, 23]);
  } finally {
    jest.restoreAllMocks();
  }
});

it('ignores a saved-bundle lookup failure after a different ID is selected', async () => {
  let reject!: (reason: Error) => void;
  jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: {
      items: [{ id: 1, title: 'Other bundle' }],
      pagination: { total_pages: 1 },
    },
  } as any);
  const get = jest.spyOn(apiService, 'getBundle').mockImplementation(id =>
    id === 23
      ? new Promise((_resolve, fail) => {
          reject = fail;
        })
      : Promise.resolve({
          success: true,
          data: { item: { id: 24, title: 'New selection' } },
        } as any)
  );
  try {
    const { result, rerender } = renderHook(
      ({ id }) => useCampaignBundlePages('token', id),
      { initialProps: { id: 23 } }
    );
    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    rerender({ id: 24 });
    await act(async () => {
      reject(new Error('old request failed'));
    });
    await waitFor(() =>
      expect(result.current.selected?.label).toBe('New selection')
    );
    expect(result.current.selectedFailed).toBe(false);
  } finally {
    jest.restoreAllMocks();
  }
});

it('retains a selection from loaded results while a different search is loading', async () => {
  jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: {
      items: [{ id: 23, title: 'Selected result' }],
      pagination: { total_pages: 1 },
    },
  } as Awaited<ReturnType<typeof apiService.listBundles>>);
  const get = jest
    .spyOn(apiService, 'getBundle')
    .mockImplementation(() => new Promise(() => {}));
  try {
    const { result, rerender } = renderHook(
      ({ term }) => useCampaignBundlePages('token', 23, term),
      { initialProps: { term: '' } }
    );
    await waitFor(() =>
      expect(result.current.selected?.label).toBe('Selected result')
    );
    rerender({ term: 'unrelated' });
    expect(result.current.options).toEqual([]);
    expect(result.current.selected?.label).toBe('Selected result');
    expect(get).not.toHaveBeenCalled();
  } finally {
    jest.restoreAllMocks();
  }
});

it('loads ten at a time, retries a failed page, and restores an older selection', async () => {
  let fail = true;
  const list = jest
    .spyOn(apiService, 'listBundles')
    .mockImplementation(async ({ page }) => {
      if (page === 2 && fail) {
        fail = false;
        throw new Error('offline');
      }
      const items = Array.from({ length: page === 3 ? 3 : 10 }, (_, i) => ({
        id: (page - 1) * 10 + i + 1,
      }));
      return {
        success: true,
        data: { items, pagination: { total_pages: 3 } },
      } as Awaited<ReturnType<typeof apiService.listBundles>>;
    });
  jest.spyOn(apiService, 'getBundle').mockResolvedValue({
    success: true,
    data: { item: { id: 23, title: 'Saved' } },
  } as Awaited<ReturnType<typeof apiService.getBundle>>);
  try {
    const { result } = renderHook(() => useCampaignBundlePages('token', 23));
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    await waitFor(() => expect(result.current.selected?.label).toBe('Saved'));
    expect(result.current.options).toHaveLength(10);
    await act(() => result.current.load());
    expect(result.current.failed).toBe(true);
    await act(async () => {
      await Promise.all([result.current.load(), result.current.load()]);
    });
    expect(result.current.options).toHaveLength(20);
    await act(() => result.current.load());
    await act(() => result.current.load());
    expect(result.current.options).toHaveLength(23);
    expect(list.mock.calls.map(([params]) => params)).toEqual(
      [1, 2, 2, 3].map(page => ({ page, limit: 10 }))
    );
  } finally {
    jest.restoreAllMocks();
  }
});

it('waits until typing stops and only requests the final search term', async () => {
  const list = jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: {
      items: [{ id: 1, title: 'alpha result' }],
      pagination: { total_pages: 1 },
    },
  } as Awaited<ReturnType<typeof apiService.listBundles>>);
  try {
    const { rerender } = renderHook(
      ({ term }) => useCampaignBundlePages('token', null, term),
      { initialProps: { term: 'a' } }
    );
    for (const term of ['al', 'alp', 'alph', 'alpha']) {
      await act(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
      });
      rerender({ term });
    }
    expect(list).not.toHaveBeenCalled();
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    expect(list).toHaveBeenCalledTimes(1);
    expect(list).toHaveBeenCalledWith(
      { page: 1, limit: 10, title: 'alpha' },
      expect.any(AbortSignal)
    );
  } finally {
    jest.restoreAllMocks();
  }
});

it('sends partial title searches to the server and paginates with the same title', async () => {
  const list = jest.spyOn(apiService, 'listBundles').mockImplementation(
    async ({ page, title }) =>
      ({
        success: true,
        message: 'ok',
        data: {
          items: [{ id: page, title: `${title} ${page}` }],
          pagination: { total_pages: 2 },
        },
      }) as Awaited<ReturnType<typeof apiService.listBundles>>
  );
  try {
    const { result } = renderHook(() =>
      useCampaignBundlePages('token', null, 'pha')
    );
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    expect(list.mock.calls[0][0]).toEqual({ page: 1, limit: 10, title: 'pha' });
    await act(async () => result.current.load());
    expect(list.mock.calls[1][0]).toEqual({ page: 2, limit: 10, title: 'pha' });
    expect(result.current.options.map(option => option.label)).toEqual([
      'pha 1',
      'pha 2',
    ]);
  } finally {
    jest.restoreAllMocks();
  }
});

it('clearing search resets pagination and loads the unfiltered first page', async () => {
  const list = jest.spyOn(apiService, 'listBundles').mockImplementation(
    async ({ page, title }) =>
      ({
        success: true,
        message: 'ok',
        data: {
          items: [{ id: page, title: title || 'All' }],
          pagination: { total_pages: 2 },
        },
      }) as Awaited<ReturnType<typeof apiService.listBundles>>
  );
  try {
    const { result, rerender } = renderHook(
      ({ term }) => useCampaignBundlePages('token', null, term),
      { initialProps: { term: 'alpha' } }
    );
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    await act(async () => result.current.load());
    rerender({ term: '' });
    expect(result.current.options).toEqual([]);
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    expect(list.mock.calls[2][0]).toEqual({ page: 1, limit: 10 });
    expect(result.current.options[0].label).toBe('All');
  } finally {
    jest.restoreAllMocks();
  }
});

it('ignores an in-flight response after the search term changes', async () => {
  let resolveFirst!: (
    value: Awaited<ReturnType<typeof apiService.listBundles>>
  ) => void;
  const list = jest
    .spyOn(apiService, 'listBundles')
    .mockImplementation(({ title }) =>
      title === 'old'
        ? new Promise(resolve => {
            resolveFirst = resolve;
          })
        : Promise.resolve({
            success: true,
            message: 'ok',
            data: {
              items: [{ id: 2, title: 'New result' }],
              pagination: { total_pages: 1 },
            },
          } as Awaited<ReturnType<typeof apiService.listBundles>>)
    );
  try {
    const { result, rerender } = renderHook(
      ({ term }) => useCampaignBundlePages('token', null, term),
      { initialProps: { term: 'old' } }
    );
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    rerender({ term: 'new' });
    await act(async () => {
      resolveFirst({
        success: true,
        message: 'ok',
        data: {
          items: [{ id: 1, title: 'Old result' }],
          pagination: { total_pages: 1 },
        },
      } as Awaited<ReturnType<typeof apiService.listBundles>>);
    });
    expect(result.current.options).toEqual([]);
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    expect(list.mock.calls[1][0]).toEqual({ page: 1, limit: 10, title: 'new' });
    expect(result.current.options[0].label).toBe('New result');
  } finally {
    jest.restoreAllMocks();
  }
});

it('keeps a saved selection available when it is outside the search results', async () => {
  jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: {
      items: [{ id: 1, title: 'Search match' }],
      pagination: { total_pages: 1 },
    },
  } as Awaited<ReturnType<typeof apiService.listBundles>>);
  jest.spyOn(apiService, 'getBundle').mockResolvedValue({
    success: true,
    data: { item: { id: 23, title: 'Saved selection' } },
  } as Awaited<ReturnType<typeof apiService.getBundle>>);
  try {
    const { result } = renderHook(() =>
      useCampaignBundlePages('token', 23, 'search')
    );
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 410));
    });
    await waitFor(() =>
      expect(result.current.selected?.label).toBe('Saved selection')
    );
    expect(result.current.options.map(option => option.label)).toEqual([
      'Search match',
    ]);
  } finally {
    jest.restoreAllMocks();
  }
});

it('does not load the previous query during the debounce window', async () => {
  jest.useFakeTimers();
  const list = jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: { items: [], pagination: { total_pages: 1 } },
  } as any);
  try {
    const { result, rerender } = renderHook(
      ({ term }) => useCampaignBundlePages('token', null, term),
      { initialProps: { term: 'old' } }
    );
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    rerender({ term: 'new' });
    await act(async () => {
      await result.current.load();
    });
    expect(list).toHaveBeenCalledTimes(1);
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(list).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: 'new' }),
      expect.anything()
    );
  } finally {
    jest.useRealTimers();
    jest.restoreAllMocks();
  }
});
