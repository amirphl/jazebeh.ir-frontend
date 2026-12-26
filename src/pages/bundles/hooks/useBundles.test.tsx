import type { MockedFunction } from 'jest-mock';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, jest } from '@jest/globals';
import { useBundles } from './useBundles';
import { getBundlesCopy } from '../translations';
import bundlesApi from '../api';

jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token' }),
}));
jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));
jest.mock('../api');
const list = bundlesApi.list as MockedFunction<typeof bundlesApi.list>;
afterEach(() => {
  jest.resetAllMocks();
});

const response = (page: number) =>
  ({
    success: true,
    data: {
      items: [{ id: page, title: `Bundle ${page}` }],
      pagination: { page, limit: 10, total_pages: 6, total_items: 53 },
    },
  }) as Awaited<ReturnType<typeof bundlesApi.list>>;

it('requests only the selected page and uses the server pagination', async () => {
  list.mockImplementation(async ({ page }) => response(page));
  const { result } = renderHook(() =>
    useBundles({ copy: getBundlesCopy('en') })
  );
  await waitFor(() => expect(result.current.totalItems).toBe(53));
  expect(list).toHaveBeenCalledTimes(1);
  expect(list.mock.calls[0][0]).toMatchObject({ page: 1, limit: 10 });
  expect(result.current.totalPages).toBe(6);
  act(() => result.current.setPage(6));
  await waitFor(() => expect(result.current.items[0]?.id).toBe(6));
  expect(list).toHaveBeenCalledTimes(2);
  expect(list.mock.calls[1][0]).toMatchObject({ page: 6, limit: 10 });
  act(() => result.current.setLimit(20));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(list.mock.calls[2][0]).toMatchObject({ page: 6, limit: 20 });
});

it('sends debounced title and customer filters to the server from page one', async () => {
  list.mockImplementation(async ({ page }) => response(page));
  const { result } = renderHook(() =>
    useBundles({ copy: getBundlesCopy('en') })
  );
  await waitFor(() => expect(result.current.totalItems).toBe(53));
  act(() => result.current.setPage(2));
  await waitFor(() => expect(result.current.items[0]?.id).toBe(2));
  act(() => {
    result.current.setTitleFilter('Summer');
    result.current.setCustomerFilter('Alice');
  });
  await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(list.mock.calls[2][0]).toEqual({
    page: 1,
    limit: 10,
    title: 'Summer',
    target_customer_name: 'Alice',
  });
});

it('reports a failed page and retries that page', async () => {
  list
    .mockRejectedValueOnce(new Error('offline'))
    .mockImplementation(async ({ page }) => response(page));
  const { result } = renderHook(() =>
    useBundles({ copy: getBundlesCopy('en') })
  );
  await waitFor(() => expect(result.current.error).toBe('offline'));
  expect(result.current.items).toEqual([]);
  await act(async () => result.current.retry());
  expect(result.current.totalItems).toBe(53);
  expect(list).toHaveBeenCalledTimes(2);
});
