import React from 'react';
import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import adminApiService from '../../../services/adminApi';
import * as invoiceDocument from '../../../utils/invoiceDocument/openInvoiceDocument';
import { getWalletCopy } from '../../wallet/translations';
import AdminSavedInvoicePreview, {
  AdminSavedInvoicePreviewState,
} from './AdminSavedInvoicePreview';

const copy = getWalletCopy('en').invoicePreview;
const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL'
);

const invoice = {
  id: 1,
  invoice_number: 17,
  transaction_uuid: 'transaction-uuid',
  invoice_date: '1405-02-03',
  buyer_name: 'Saved buyer',
  created_at: '2026-05-01T00:00:00Z',
  updated_at: '2026-05-01T00:00:00Z',
  items: [],
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  jest
    .spyOn(adminApiService, 'getInvoiceImageAsset')
    .mockImplementation(() => new Promise(() => {}));
});

afterEach(() => {
  jest.restoreAllMocks();
  if (originalCreateObjectURL) {
    Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
  } else {
    delete (URL as any).createObjectURL;
  }
});

it('renders the saved invoice and opens a standalone copy only on button click', async () => {
  jest.spyOn(adminApiService, 'getInvoiceImageAsset').mockResolvedValue({
    success: true,
    message: 'OK',
    blob: new Blob(['png'], { type: 'image/png' }),
  });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: jest
      .fn()
      .mockReturnValueOnce('blob:logo')
      .mockReturnValueOnce('blob:stamp'),
  });
  const openDocument = jest
    .spyOn(invoiceDocument, 'openInvoiceDocument')
    .mockImplementation(() => {});
  const state: AdminSavedInvoicePreviewState = {
    status: 'ready',
    transactionUuid: 'transaction-uuid',
    invoice,
  };

  render(
    <AdminSavedInvoicePreview
      state={state}
      language='en'
      copy={copy}
      onClose={jest.fn()}
      onRetry={jest.fn()}
    />
  );

  expect(await screen.findByText('Saved buyer')).toBeTruthy();
  expect(openDocument).not.toHaveBeenCalled();
  await waitFor(() =>
    expect(
      (
        screen.getByRole('button', {
          name: copy.openInvoice,
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false)
  );
  fireEvent.click(screen.getByRole('button', { name: copy.openInvoice }));
  expect(openDocument).toHaveBeenCalledTimes(1);
  const [source, title, printLabel, blockedMessage] =
    openDocument.mock.calls[0]!;
  expect(source.textContent).toContain('Saved buyer');
  expect(title).toBe(copy.documentTitle);
  expect(printLabel).toBe(copy.print);
  expect(blockedMessage).toBe(copy.blockedPopup);
  openDocument.mock.calls[0]?.[4]?.onResourcesReleased?.();
});

it('keeps Close available while loading', () => {
  const onClose = jest.fn();
  render(
    <AdminSavedInvoicePreview
      state={{ status: 'loading', transactionUuid: 'transaction-uuid' }}
      language='fa'
      copy={getWalletCopy('fa').invoicePreview}
      onClose={onClose}
      onRetry={jest.fn()}
    />
  );

  expect(screen.getByRole('status').textContent).toBe(
    getWalletCopy('fa').invoicePreview.loading
  );
  fireEvent.click(
    screen.getAllByRole('button', {
      name: getWalletCopy('fa').invoicePreview.close,
    })[0]
  );
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('offers Retry only for temporary load failures', () => {
  const onRetry = jest.fn();
  const { rerender } = render(
    <AdminSavedInvoicePreview
      state={{
        status: 'error',
        transactionUuid: 'transaction-uuid',
        kind: 'forbidden',
      }}
      language='en'
      copy={copy}
      onClose={jest.fn()}
      onRetry={onRetry}
    />
  );

  expect(screen.getByRole('alert').textContent).toBe(copy.forbidden);
  expect(screen.queryByRole('button', { name: copy.retry })).toBeNull();

  rerender(
    <AdminSavedInvoicePreview
      state={{
        status: 'error',
        transactionUuid: 'transaction-uuid',
        kind: 'load-failed',
      }}
      language='en'
      copy={copy}
      onClose={jest.fn()}
      onRetry={onRetry}
    />
  );

  fireEvent.click(screen.getByRole('button', { name: copy.retry }));
  expect(onRetry).toHaveBeenCalledTimes(1);
});
