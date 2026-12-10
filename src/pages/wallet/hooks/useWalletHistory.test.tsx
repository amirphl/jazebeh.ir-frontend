import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, expect, it, jest } from '@jest/globals';
import apiService, { ApiResponse } from '../../../services/api';
import {
  TransactionHistoryItem,
  TransactionHistoryResponse,
} from '../../../types/payments';
import { useWalletHistory } from './useWalletHistory';

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

const historyItem = (uuid: string): TransactionHistoryItem => ({
  uuid,
  status: 'completed',
  amount: 100,
  customer_credit: 0,
  agency_share_with_tax: 0,
  currency: 'IRR',
  operation: 'Wallet Recharge',
  source: 'payment_gateway',
  datetime: '2026-05-01T00:00:00Z',
  balance_before: {},
  balance_after: {},
});

const pageResponse = (
  page: number,
  uuid: string,
  hasNext = false
): ApiResponse<TransactionHistoryResponse> => ({
  success: true,
  message: 'ok',
  data: {
    items: [historyItem(uuid)],
    pagination: {
      current_page: page,
      page_size: 20,
      total_items: hasNext ? 40 : 20,
      total_pages: hasNext ? 2 : 1,
      has_next: hasNext,
      has_previous: page > 1,
    },
  },
});

it('refreshes the current page after pagination', async () => {
  const getHistory = jest
    .spyOn(apiService, 'getPaymentHistory')
    .mockResolvedValueOnce(pageResponse(1, 'page-one', true))
    .mockResolvedValueOnce(pageResponse(2, 'page-two'))
    .mockResolvedValueOnce(pageResponse(2, 'page-two-refreshed'));
  const { result } = renderHook(() => useWalletHistory('token'));

  await waitFor(() => expect(result.current.items[0]?.uuid).toBe('page-one'));
  act(() => result.current.goNext());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.items[0]?.uuid).toBe('page-two');
  expect(result.current.page).toBe(2);

  await act(async () => result.current.refresh());
  await waitFor(() =>
    expect(result.current.items[0]?.uuid).toBe('page-two-refreshed')
  );
  expect(getHistory.mock.calls.map(([params]) => params?.page)).toEqual([
    1, 2, 2,
  ]);
});

it('queues one current-page refresh when requested during an active fetch', async () => {
  let resolveActiveRequest!: (
    response: ApiResponse<TransactionHistoryResponse>
  ) => void;
  const getHistory = jest
    .spyOn(apiService, 'getPaymentHistory')
    .mockResolvedValueOnce(pageResponse(1, 'page-one', true))
    .mockResolvedValueOnce(pageResponse(2, 'page-two'))
    .mockImplementationOnce(
      () =>
        new Promise(resolve => {
          resolveActiveRequest = resolve;
        })
    )
    .mockResolvedValueOnce(pageResponse(2, 'page-two-follow-up'));
  const { result } = renderHook(() => useWalletHistory('token'));

  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.items[0]?.uuid).toBe('page-one');
  act(() => result.current.goNext());
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(result.current.items[0]?.uuid).toBe('page-two');

  act(() => {
    void result.current.refresh();
  });
  await waitFor(() => expect(getHistory).toHaveBeenCalledTimes(3));
  act(() => {
    void result.current.refresh();
    void result.current.refresh();
  });
  expect(getHistory).toHaveBeenCalledTimes(3);

  await act(async () => {
    resolveActiveRequest(pageResponse(2, 'page-two-active'));
  });
  await waitFor(() =>
    expect(result.current.items[0]?.uuid).toBe('page-two-follow-up')
  );
  expect(getHistory).toHaveBeenCalledTimes(4);
  expect(getHistory.mock.calls.map(([params]) => params?.page)).toEqual([
    1, 2, 2, 2,
  ]);
});
