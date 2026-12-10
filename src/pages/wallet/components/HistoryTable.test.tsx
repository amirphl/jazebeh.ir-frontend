import React from 'react';
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import apiService from '../../../services/api';
import { TransactionHistoryItem } from '../../../types/payments';
import { getWalletCopy } from '../translations';
import HistoryTable from './HistoryTable';

const mockShowError = jest.fn();
const mockShowSuccess = jest.fn();
const mockDownloadBlob = jest.fn();

jest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({ showError: mockShowError, showSuccess: mockShowSuccess }),
}));
jest.mock('../../../hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../utils/download', () => ({
  downloadBlob: (...args: unknown[]) => mockDownloadBlob(...args),
}));

const transaction = (
  overrides: Partial<TransactionHistoryItem> = {}
): TransactionHistoryItem => ({
  uuid: 'transaction-uuid',
  status: 'completed',
  amount: 250,
  customer_credit: 0,
  agency_share_with_tax: 0,
  refund: 0,
  currency: 'IRR',
  operation: 'Wallet Recharge',
  source: 'payment_gateway',
  datetime: '2026-05-01T00:00:00Z',
  balance_before: {},
  balance_after: {},
  ...overrides,
});

const defaultProps = (items: TransactionHistoryItem[]) => ({
  items,
  loading: false,
  error: null,
  page: 1,
  hasNext: false,
  accessToken: 'token',
  language: 'en',
  currencyLabel: 'Toman',
  formatDatetime: () => 'date',
  onNext: jest.fn(),
  onPrev: jest.fn(),
  onRefresh: jest.fn<void | Promise<void>, []>(() => undefined),
  copy: getWalletCopy('en'),
});

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  jest.restoreAllMocks();
});

it('keeps file download behavior when a file invoice is available', async () => {
  const file = new Blob(['invoice'], { type: 'application/pdf' });
  const download = jest
    .spyOn(apiService, 'downloadMultimedia')
    .mockResolvedValue({
      success: true,
      message: 'ok',
      blob: file,
      filename: 'invoice.pdf',
    });
  const props = defaultProps([
    transaction({ customer_invoice_uuid: 'file-uuid' }),
  ]);
  render(<HistoryTable {...props} />);

  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  await waitFor(() => expect(download).toHaveBeenCalledWith('file-uuid'));
  expect(mockDownloadBlob).toHaveBeenCalledWith(file, 'invoice.pdf');
});

it('downloads structured invoices using the transaction UUID', async () => {
  const file = new Blob(['%PDF-1.7 invoice'], { type: 'application/pdf' });
  const getInvoice = jest
    .spyOn(apiService, 'getTransactionInvoice')
    .mockResolvedValue({
      success: true,
      message: 'Success',
      blob: file,
      filename: 'transaction.pdf',
    });
  const download = jest.spyOn(apiService, 'downloadMultimedia');
  const notify = jest.spyOn(apiService, 'notifyInvoiceIssueRequest');
  render(
    <HistoryTable
      {...defaultProps([transaction({ transaction_invoice_id: 731 })])}
    />
  );

  const button = screen.getByRole('button', { name: 'Download invoice' });
  expect(screen.getByTitle('Download invoice')).toBeTruthy();
  fireEvent.click(button);

  await waitFor(() =>
    expect(getInvoice).toHaveBeenCalledWith(
      'transaction-uuid',
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
  );
  await waitFor(() =>
    expect(mockDownloadBlob).toHaveBeenCalledWith(file, 'transaction.pdf')
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Download invoice' })
    ).toBeTruthy()
  );
  expect(download).not.toHaveBeenCalled();
  expect(notify).not.toHaveBeenCalled();
});

it('updates the invoice action when refreshed history adds a structured invoice', async () => {
  const notify = jest.spyOn(apiService, 'notifyInvoiceIssueRequest');
  const getInvoice = jest
    .spyOn(apiService, 'getTransactionInvoice')
    .mockResolvedValue({
      success: true,
      message: 'Success',
      blob: new Blob(['%PDF-test'], { type: 'application/pdf' }),
      filename: 'invoice.pdf',
    });
  const props = defaultProps([transaction()]);
  const { rerender } = render(<HistoryTable {...props} />);

  expect(
    screen.getByRole('button', { name: 'Notify invoice issuer' })
  ).toBeTruthy();
  rerender(
    <HistoryTable
      {...props}
      items={[transaction({ transaction_invoice_id: 731 })]}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  await waitFor(() =>
    expect(getInvoice).toHaveBeenCalledWith(
      'transaction-uuid',
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    )
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Download invoice' })
    ).toBeTruthy()
  );
  expect(notify).not.toHaveBeenCalled();
});

it('keeps the existing invoice issuance action when neither invoice exists', async () => {
  const notify = jest
    .spyOn(apiService, 'notifyInvoiceIssueRequest')
    .mockResolvedValue({ success: true, message: 'ok' });
  render(<HistoryTable {...defaultProps([transaction()])} />);

  fireEvent.click(
    screen.getByRole('button', { name: 'Notify invoice issuer' })
  );
  await waitFor(() =>
    expect(notify).toHaveBeenCalledWith({
      transaction_uuid: 'transaction-uuid',
    })
  );
  expect(mockShowSuccess).toHaveBeenCalledWith(
    getWalletCopy('en').invoiceNotifySuccess
  );
});

it('prioritizes file download when both invoice fields exist', async () => {
  const download = jest
    .spyOn(apiService, 'downloadMultimedia')
    .mockResolvedValue({
      success: true,
      message: 'ok',
      blob: new Blob(['invoice']),
    });
  const notify = jest.spyOn(apiService, 'notifyInvoiceIssueRequest');
  const props = defaultProps([
    transaction({
      customer_invoice_uuid: 'file-uuid',
      transaction_invoice_id: 731,
    }),
  ]);
  render(<HistoryTable {...props} />);

  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  await waitFor(() => expect(download).toHaveBeenCalledWith('file-uuid'));
  expect(notify).not.toHaveBeenCalled();
});

it('keeps invoice actions unavailable for credit, agency share, and refund rows', () => {
  render(
    <HistoryTable
      {...defaultProps([
        transaction({ amount: 0, customer_credit: 100 }),
        transaction({
          uuid: 'agency-share',
          amount: 0,
          agency_share_with_tax: 200,
        }),
        transaction({ uuid: 'refund', amount: 0, refund: 300 }),
      ])}
    />
  );

  expect(screen.queryByRole('button', { name: 'Download invoice' })).toBeNull();
  expect(
    screen.queryByRole('button', { name: 'Notify invoice issuer' })
  ).toBeNull();
  const rows = screen.getAllByRole('row').slice(1);
  expect(rows).toHaveLength(3);
  for (const row of rows) {
    expect(within(row).getAllByText('-').length).toBeGreaterThan(0);
  }
});

it('prevents duplicate invoice issuance while a request is pending', async () => {
  let resolveRequest!: (value: { success: boolean; message: string }) => void;
  const notify = jest
    .spyOn(apiService, 'notifyInvoiceIssueRequest')
    .mockReturnValue(
      new Promise(resolve => {
        resolveRequest = resolve;
      })
    );
  render(<HistoryTable {...defaultProps([transaction()])} />);

  const button = screen.getByRole('button', {
    name: 'Notify invoice issuer',
  });
  fireEvent.click(button);
  fireEvent.click(button);
  expect(notify).toHaveBeenCalledTimes(1);

  resolveRequest({ success: true, message: 'ok' });
  await waitFor(() =>
    expect(mockShowSuccess).toHaveBeenCalledWith(
      getWalletCopy('en').invoiceNotifySuccess
    )
  );
});

it.each(['CONFLICT_ERROR', 'INVOICE_ALREADY_ASSIGNED'])(
  'shows conflict feedback and refreshes history for %s',
  async errorCode => {
    const refresh = jest.fn<void | Promise<void>, []>(() => undefined);
    jest.spyOn(apiService, 'notifyInvoiceIssueRequest').mockResolvedValue({
      success: false,
      message: 'invoice conflict',
      error: { code: errorCode },
    });
    render(
      <HistoryTable {...defaultProps([transaction()])} onRefresh={refresh} />
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Notify invoice issuer' })
    );
    await waitFor(() =>
      expect(mockShowError).toHaveBeenCalledWith(
        getWalletCopy('en').invoiceErrors.alreadyAssigned
      )
    );
    expect(refresh).toHaveBeenCalledTimes(1);
  }
);

it('preserves cooldown feedback without refreshing history', async () => {
  const refresh = jest.fn<void | Promise<void>, []>(() => undefined);
  jest.spyOn(apiService, 'notifyInvoiceIssueRequest').mockResolvedValue({
    success: false,
    message: 'rate limited',
    error: { code: 'INVOICE_ISSUE_REQUEST_RATE_LIMITED' },
  });
  render(
    <HistoryTable {...defaultProps([transaction()])} onRefresh={refresh} />
  );

  fireEvent.click(
    screen.getByRole('button', { name: 'Notify invoice issuer' })
  );
  await waitFor(() =>
    expect(mockShowError).toHaveBeenCalledWith(
      getWalletCopy('en').invoiceErrors.rateLimited
    )
  );
  expect(refresh).not.toHaveBeenCalled();
});

it('shows loading feedback, blocks duplicate PDF requests, and allows retry', async () => {
  const resolveRequests: Array<
    (value: {
      success: boolean;
      message: string;
      blob?: Blob;
      filename?: string;
    }) => void
  > = [];
  const getInvoice = jest
    .spyOn(apiService, 'getTransactionInvoice')
    .mockImplementation(
      () =>
        new Promise(resolve => {
          resolveRequests.push(resolve);
        })
    );
  render(
    <HistoryTable
      {...defaultProps([transaction({ transaction_invoice_id: 1 })])}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  expect(getInvoice).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Loading...' }));
  expect(getInvoice).toHaveBeenCalledTimes(1);

  await act(async () => {
    resolveRequests[0]({ success: false, message: 'NETWORK_ERROR' });
  });
  await waitFor(() =>
    expect(mockShowError).toHaveBeenCalledWith(
      getWalletCopy('en').invoiceErrors.downloadFailed
    )
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Download invoice' })
    ).toBeTruthy()
  );
  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  expect(getInvoice).toHaveBeenCalledTimes(2);
});

it('refreshes history when a structured invoice is unavailable', async () => {
  const refresh = jest.fn<void | Promise<void>, []>(() => undefined);
  jest.spyOn(apiService, 'getTransactionInvoice').mockResolvedValue({
    success: false,
    message: 'TRANSACTION_INVOICE_NOT_FOUND',
  });
  render(
    <HistoryTable
      {...defaultProps([transaction({ transaction_invoice_id: 1 })])}
      onRefresh={refresh}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  await waitFor(() =>
    expect(mockShowError).toHaveBeenCalledWith(
      getWalletCopy('en').invoiceErrors.structuredUnavailable
    )
  );
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Download invoice' })
    ).toBeTruthy()
  );
  expect(refresh).toHaveBeenCalledTimes(1);
});

it('shows forbidden feedback without refreshing history', async () => {
  const refresh = jest.fn<void | Promise<void>, []>(() => undefined);
  jest.spyOn(apiService, 'getTransactionInvoice').mockResolvedValue({
    success: false,
    message: 'INVOICE_ACCESS_DENIED',
  });
  render(
    <HistoryTable
      {...defaultProps([transaction({ transaction_invoice_id: 1 })])}
      onRefresh={refresh}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  await waitFor(() =>
    expect(mockShowError).toHaveBeenCalledWith(
      getWalletCopy('en').invoiceErrors.structuredForbidden
    )
  );
  expect(refresh).not.toHaveBeenCalled();
});

it('cancels a pending structured download on authentication changes and unmount', async () => {
  let signals: AbortSignal[] = [];
  jest
    .spyOn(apiService, 'getTransactionInvoice')
    .mockImplementation((_uuid, options) => {
      if (options?.signal) signals.push(options.signal);
      return new Promise(() => {});
    });
  const props = defaultProps([transaction({ transaction_invoice_id: 1 })]);
  const { rerender, unmount } = render(<HistoryTable {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  expect(signals[0].aborted).toBe(false);

  rerender(<HistoryTable {...props} accessToken='next-token' />);
  expect(signals[0].aborted).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'Download invoice' }));
  expect(signals[1].aborted).toBe(false);
  unmount();
  expect(signals[1].aborted).toBe(true);
});
