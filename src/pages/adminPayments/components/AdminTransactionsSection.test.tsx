import React from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  beforeEach,
  describe,
  afterEach,
  expect,
  it,
  jest as testJest,
} from '@jest/globals';
import { adminPaymentsApi } from '../api';
import adminApiService, {
  AdminBinaryResponse,
} from '../../../services/adminApi';
import AdminTransactionsSection from './AdminTransactionsSection';

let mockInvoiceListId: number | null = null;
const originalGetInvoiceImageAsset = adminApiService.getInvoiceImageAsset;

beforeEach(() => {
  adminApiService.getInvoiceImageAsset = async () => ({
    success: false,
    message: 'TEST_IMAGE_ASSET_UNAVAILABLE',
  });
  mockInvoiceListId = null;
  (adminPaymentsApi as any).getTransactionInvoice = () =>
    Promise.resolve({
      success: false,
      message: 'Transaction invoice not found',
      error: { code: 'TRANSACTION_INVOICE_NOT_FOUND' },
    });
  (adminPaymentsApi as any).createTransactionInvoice = () =>
    Promise.resolve({ success: false, message: 'Not configured' });
  (adminPaymentsApi as any).deleteTransactionInvoice = () =>
    Promise.resolve({ success: false, message: 'Not configured' });
  (adminPaymentsApi as any).uploadMultimediaByAdmin = () =>
    Promise.resolve({ success: false, message: 'Not configured' });
  (adminPaymentsApi as any).addInvoiceToTransaction = () =>
    Promise.resolve({ success: false, message: 'Not configured' });
  (adminPaymentsApi as any).downloadMultimediaByAdmin = () =>
    Promise.resolve({ success: false, message: 'Not configured' });
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    },
  });
});

afterEach(() => {
  adminApiService.getInvoiceImageAsset = originalGetInvoiceImageAsset;
});

testJest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));
testJest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({
    showError: () => undefined,
    showSuccess: () => undefined,
  }),
}));
testJest.mock('../hooks/useAdminTransactions', () => ({
  useAdminTransactions: () => ({
    data: {
      items: ['one', 'two'].map((uuid, i) => ({
        uuid,
        transaction_invoice_id: i === 0 ? mockInvoiceListId : null,
        customer_id: i + 1,
        customer_full_name: uuid,
        amount: 100,
        currency: 'IRR',
        datetime: '2026-01-01T00:00:00Z',
        customer_invoice_uuid:
          i === 1 ? '123e4567-e89b-42d3-a456-426614174000' : undefined,
      })),
      pagination: {
        current_page: 1,
        total_pages: 2,
        has_previous: false,
        has_next: true,
      },
    },
    params: { page: 1 },
    loading: false,
    refresh: () => Promise.resolve({ success: true }),
    setInvoiceAttached: () => undefined,
    setTransactionInvoiceId: (_uuid: string, id: number | null) => {
      mockInvoiceListId = id;
    },
  }),
}));
const waitForLookups = async () => {
  await waitFor(() => {
    const records = screen.getAllByRole('article');
    expect(
      within(records[0]).getByRole('button', { name: 'Create HTML invoice' })
    ).toBeTruthy();
  });
  await waitFor(() => {
    const records = screen.getAllByRole('article');
    expect(
      within(records[1]).getByRole('button', {
        name: 'Another invoice is already saved',
      })
    ).toBeTruthy();
  });
};

const openHtmlInvoice = async (record: HTMLElement) => {
  await waitFor(() => {
    const button = within(record).getByRole('button', {
      name: 'Create HTML invoice',
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
  });
  await waitForLookups();
  fireEvent.click(
    within(record).getByRole('button', { name: 'Create HTML invoice' })
  );
  await screen.findByRole('textbox', { name: 'Goods / service 1' });
};

describe('transaction mobile records', () => {
  it('displays the assumed tax-inclusive amount in both transaction layouts', () => {
    render(<AdminTransactionsSection />);
    expect(screen.getAllByText('110 IRR')).toHaveLength(4);
  });

  it('expands multiple records and resets expansion on page change', async () => {
    render(<AdminTransactionsSection />);
    await waitForLookups();
    const records = screen.getAllByRole('article');
    const first = within(records[0]).getByRole('button', { name: 'Show more' });
    const second = within(records[1]).getByRole('button', {
      name: 'Show more',
    });
    fireEvent.click(first);
    fireEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(second.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(second.getAttribute('aria-expanded')).toBe('false');
  });

  it('retains an HTML invoice draft for the transaction after closing', async () => {
    render(<AdminTransactionsSection />);
    const first = screen.getAllByRole('article')[0];

    await openHtmlInvoice(first);
    const description = screen.getByRole('textbox', {
      name: 'Goods / service 1',
    });
    fireEvent.change(description, {
      target: { value: 'Monthly platform fee' },
    });
    expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0);

    const closeButtons = screen.getAllByRole('button', { name: 'Close' });
    fireEvent.click(closeButtons[closeButtons.length - 1]);
    await openHtmlInvoice(first);

    expect(
      (
        screen.getByRole('textbox', {
          name: 'Goods / service 1',
        }) as HTMLInputElement
      ).value
    ).toBe('Monthly platform fee');
  });

  it('shows invoice image retrieval errors while keeping the editor usable', async () => {
    const pendingAssetResponses: Array<
      (response: AdminBinaryResponse) => void
    > = [];
    adminApiService.getInvoiceImageAsset = () =>
      new Promise(resolve => pendingAssetResponses.push(resolve));
    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);

    expect(
      await screen.findByText('Loading the invoice logo and stamp…')
    ).toBeTruthy();
    await act(async () => {
      pendingAssetResponses.forEach(resolve =>
        resolve({ success: false, message: 'ASSET_UNAVAILABLE' })
      );
    });
    expect(
      await screen.findByText('Could not load the invoice logo and stamp.')
    ).toBeTruthy();
    expect(
      screen.getByRole('textbox', { name: 'Goods / service 1' })
    ).toBeTruthy();
  });

  it('clears a competing local HTML draft only after file attachment succeeds', async () => {
    (adminPaymentsApi as any).uploadMultimediaByAdmin = () =>
      Promise.resolve({
        success: true,
        message: 'Uploaded',
        data: { uuid: 'media-1' },
      });
    (adminPaymentsApi as any).addInvoiceToTransaction = () =>
      Promise.resolve({ success: true, message: 'Attached' });
    render(<AdminTransactionsSection />);
    const first = screen.getAllByRole('article')[0];
    await openHtmlInvoice(first);
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Goods / service 1' }),
      {
        target: { value: 'Keep until attachment succeeds' },
      }
    );
    const closeButtons = screen.getAllByRole('button', { name: 'Close' });
    fireEvent.click(closeButtons[closeButtons.length - 1]);

    fireEvent.click(within(first).getByRole('button', { name: 'Attach' }));
    const fileInput = (await screen.findByLabelText(
      'Choose file'
    )) as HTMLInputElement;
    const upload = new File(['invoice'], 'invoice.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [upload] } });
    fireEvent.click(screen.getByRole('button', { name: 'Upload & Attach' }));

    await waitFor(() => {
      expect(
        screen.queryByText(
          'Upload an invoice and attach it to this transaction?'
        )
      ).toBeNull();
    });
    await openHtmlInvoice(first);
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Goods / service 1',
        }) as HTMLInputElement
      ).value
    ).toBe('Jazebeh wallet top-up');
  });

  it('retains monetary overrides for a transaction across pagination', async () => {
    render(<AdminTransactionsSection />);
    const first = screen.getAllByRole('article')[0];
    await openHtmlInvoice(first);
    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '150' },
    });
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Manual override' })[0]
    );
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Services subtotal' }),
      {
        target: { value: '41' },
      }
    );
    const closeButtons = screen.getAllByRole('button', { name: 'Close' });
    fireEvent.click(closeButtons[closeButtons.length - 1]);
    fireEvent.click(screen.getByRole('button', { name: /next/i }));

    await openHtmlInvoice(screen.getAllByRole('article')[0]);

    expect(
      (
        screen.getByRole('textbox', {
          name: 'Services subtotal',
        }) as HTMLInputElement
      ).value
    ).toBe('41');
    expect(
      screen.getByRole('button', { name: 'Use calculated value' })
    ).toBeTruthy();
  });

  it('calculates totals with backend rules and preserves a subtotal override', async () => {
    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);

    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '1500' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add line item' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Total 2' }), {
      target: { value: '500' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Other charges' }), {
      target: { value: '30' },
    });

    expect(
      (
        screen.getByRole('textbox', {
          name: 'Services subtotal',
        }) as HTMLInputElement
      ).value
    ).toBe('2,000');
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Tax and duties',
        }) as HTMLInputElement
      ).value
    ).toBe('200');
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Amount payable',
        }) as HTMLInputElement
      ).value
    ).toBe('2,230');

    fireEvent.click(
      screen.getAllByRole('button', { name: 'Manual override' })[0]
    );
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Services subtotal' }),
      {
        target: { value: '2500' },
      }
    );

    expect(
      (
        screen.getByRole('textbox', {
          name: 'Amount payable',
        }) as HTMLInputElement
      ).value
    ).toBe('2,780');

    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '300' },
    });
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Services subtotal',
        }) as HTMLInputElement
      ).value
    ).toBe('2500');
  });

  it('accepts Persian digits and rounds the default tax half away from zero', async () => {
    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);
    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '۵۰' },
    });

    expect(
      (
        screen.getByRole('textbox', {
          name: 'Tax and duties',
        }) as HTMLInputElement
      ).value
    ).toBe('10');

    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '-۵۰' },
    });
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Tax and duties',
        }) as HTMLInputElement
      ).value
    ).toBe('-10');
  });

  it('keeps zero values and incomplete monetary input safe', async () => {
    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);
    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '0' },
    });
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Amount payable',
        }) as HTMLInputElement
      ).value
    ).toBe('0');

    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '10.' },
    });
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Services subtotal',
        }) as HTMLInputElement
      ).value
    ).toBe('Unavailable');
  });

  it('keeps entered totals independent of quantity and unit price', async () => {
    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);

    const grossTotal = screen.getByRole('textbox', { name: 'Total 1' });
    fireEvent.change(grossTotal, { target: { value: '1250' } });
    await waitFor(() =>
      expect((grossTotal as HTMLInputElement).value).toBe('1250')
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Quantity 1' }), {
      target: { value: '2.5' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Unit price 1' }), {
      target: { value: '900' },
    });
    expect((grossTotal as HTMLInputElement).value).toBe('1250');
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Services subtotal',
        }) as HTMLInputElement
      ).value
    ).toBe('1,250');
    fireEvent.change(screen.getByRole('textbox', { name: 'Discount 1' }), {
      target: { value: '250' },
    });
    expect(screen.getByText('1,000 rial')).toBeTruthy();
    expect(
      screen
        .getByRole('textbox', { name: 'Quantity 1' })
        .getAttribute('aria-invalid')
    ).toBe('false');
  });

  it('rejects unsupported monetary magnitudes and malformed quantities', async () => {
    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);

    const lineTotal = screen.getByRole('textbox', { name: 'Total 1' });
    fireEvent.change(lineTotal, {
      target: { value: '9007199254740992' },
    });
    expect(lineTotal.getAttribute('aria-invalid')).toBe('true');
    expect(
      (
        screen.getByRole('textbox', {
          name: 'Services subtotal',
        }) as HTMLInputElement
      ).value
    ).toBe('Unavailable');

    const quantity = screen.getByRole('textbox', { name: 'Quantity 1' });
    fireEvent.change(quantity, { target: { value: '1.' } });
    expect(quantity.getAttribute('aria-invalid')).toBe('true');
    fireEvent.change(quantity, { target: { value: '۱٫۵' } });
    expect(quantity.getAttribute('aria-invalid')).toBe('false');
  });

  it('shows saved-file lifecycle controls and blocks HTML creation', async () => {
    render(<AdminTransactionsSection />);
    const savedFile = screen.getAllByRole('article')[1];

    await waitFor(() => {
      expect(
        within(savedFile)
          .getByRole('button', {
            name: 'Another invoice is already saved',
          })
          .hasAttribute('disabled')
      ).toBe(true);
    });
    expect(
      (
        within(savedFile).getByRole('button', {
          name: 'Another invoice is already saved',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    fireEvent.click(
      within(savedFile).getByRole('button', { name: 'Delete invoice' })
    );

    expect(screen.getByText('Delete saved invoice?')).toBeTruthy();
    expect(
      (
        screen.getAllByRole('button', {
          name: 'Delete invoice',
        })[1] as HTMLButtonElement
      ).disabled
    ).toBe(false);
  });

  it('detaches an uploaded invoice by transaction UUID and accepts already-empty success', async () => {
    const detach = testJest.fn((uuid: string) =>
      Promise.resolve({
        success: true,
        message: 'Transaction has no attached invoice',
        data: {
          transaction_uuid: uuid,
          detached: false,
          invoice_type: 'none',
          customer_invoice_uuid: null,
        },
      })
    );
    (adminPaymentsApi as any).deleteTransactionFileInvoice = detach;

    render(<AdminTransactionsSection />);
    const fileRow = screen.getAllByRole('article')[1];
    fireEvent.click(
      within(fileRow).getByRole('button', { name: 'Delete invoice' })
    );
    const deleteButtons = screen.getAllByRole('button', {
      name: 'Delete invoice',
    });
    fireEvent.click(deleteButtons[deleteButtons.length - 1]);

    await waitFor(() => expect(detach).toHaveBeenCalledWith('two'));
    expect(detach).toHaveBeenCalledTimes(1);
  });

  it('creates from the typed payload and opens the returned invoice read-only', async () => {
    const savedInvoice = {
      id: 41,
      invoice_number: 321,
      transaction_uuid: 'one',
      invoice_date: '1405-02-03',
      seller_name: 'Saved seller',
      buyer_name: 'Saved buyer',
      account_holder: 'Saved account holder',
      service_subtotal: 100,
      tax: 10,
      charges: 0,
      payable_total: 110,
      created_at: '2026-05-01T10:00:00Z',
      updated_at: '2026-05-01T10:00:00Z',
      items: [
        {
          id: 91,
          position: 0,
          service_code: 'S-1',
          description: 'Saved service',
          unit: 'hour',
          quantity: '2.5',
          unit_price: 1000,
          discount_amount: 0,
          line_total: 100,
        },
      ],
    };
    let createdPayload: any;
    const create = async (payload: any) => {
      createdPayload = payload;
      return { success: true, message: 'Created', data: savedInvoice };
    };
    (adminPaymentsApi as any).createTransactionInvoice = create;

    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);
    fireEvent.change(
      screen.getAllByRole('textbox', { name: 'Person / company' })[0],
      { target: { value: 'Entered seller' } }
    );
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Goods / service 1' }),
      {
        target: { value: 'Entered service' },
      }
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Total 1' }), {
      target: { value: '100' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Quantity 1' }), {
      target: { value: '2.5' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Account name' }), {
      target: { value: 'Entered holder' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: 'Submit HTML invoice' })
    );

    await screen.findByText('Saved service');
    await waitFor(() => {
      expect(
        within(screen.getAllByRole('article')[0]).getByRole('button', {
          name: 'Delete saved HTML invoice?',
        })
      ).toBeTruthy();
    });
    expect(screen.getByText('321')).toBeTruthy();
    expect(
      screen.queryByRole('textbox', { name: 'Goods / service 1' })
    ).toBeNull();
    expect(screen.getByRole('button', { name: 'Open invoice' })).toBeTruthy();
    expect(createdPayload).toMatchObject({
      transaction_uuid: 'one',
      seller_name: 'Entered seller',
      account_holder: 'Entered holder',
      service_subtotal: 10,
      tax: 1,
      charges: 0,
      payable_total: 11,
      items: [
        expect.objectContaining({
          description: 'Entered service',
          quantity: '2.5',
        }),
      ],
    });
    const payload = createdPayload;
    expect(payload.items[0]).not.toHaveProperty('line_total');
    expect(payload).not.toHaveProperty('language');
    expect(payload).not.toHaveProperty('notes');
    expect(payload).not.toHaveProperty('subtotalManual');
  });

  it('preserves the editable draft and pauses submission after an association conflict', async () => {
    const savedInvoice = {
      id: 44,
      invoice_number: 656,
      transaction_uuid: 'one',
      invoice_date: '1404-09-17',
      seller_name: 'Other saved seller',
      created_at: '2025-12-08T10:00:00Z',
      updated_at: '2025-12-08T10:00:00Z',
      items: [],
    };
    let hasConflict = false;
    (adminPaymentsApi as any).getTransactionInvoice = () =>
      Promise.resolve(
        hasConflict
          ? { success: true, message: 'OK', data: savedInvoice }
          : {
              success: false,
              error: { code: 'TRANSACTION_INVOICE_NOT_FOUND' },
            }
      );
    (adminPaymentsApi as any).createTransactionInvoice = () => {
      hasConflict = true;
      return Promise.resolve({
        success: false,
        error: { code: 'TRANSACTION_INVOICE_CONFLICT' },
      });
    };

    render(<AdminTransactionsSection />);
    await openHtmlInvoice(screen.getAllByRole('article')[0]);
    fireEvent.change(
      screen.getByRole('textbox', { name: 'Goods / service 1' }),
      { target: { value: 'Draft preserved after conflict' } }
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Submit HTML invoice' })
    );

    await waitFor(() => {
      expect(
        screen.getByText(
          'Another invoice was saved for this transaction. Your draft is preserved, and saving is paused.'
        )
      ).toBeTruthy();
    });
    await waitFor(() => {
      expect(
        (
          screen.getByRole('textbox', {
            name: 'Goods / service 1',
          }) as HTMLInputElement
        ).value
      ).toBe('Draft preserved after conflict');
    });
    expect(
      (
        screen.getByRole('button', {
          name: 'Submit HTML invoice',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(screen.queryByText('656')).toBeNull();
  });

  it('retrieves a saved invoice read-only without replacing its date or totals', async () => {
    mockInvoiceListId = 42;
    const savedInvoice = {
      id: 42,
      invoice_number: 654,
      transaction_uuid: 'one',
      invoice_date: '1404-09-17',
      seller_name: 'Persisted seller',
      buyer_name: 'Persisted buyer',
      service_subtotal: 137,
      tax: 14,
      charges: null,
      payable_total: 82,
      created_at: '2025-12-08T10:00:00Z',
      updated_at: '2025-12-08T10:00:00Z',
      items: [
        {
          id: 92,
          position: 0,
          service_code: 'S-2',
          description: 'Persisted service',
          unit: 'piece',
          quantity: '0.25',
          unit_price: 333,
          discount_amount: 251,
          line_total: 82,
        },
      ],
    };
    (adminPaymentsApi as any).getTransactionInvoice = () =>
      Promise.resolve({ success: true, message: 'OK', data: savedInvoice });

    render(<AdminTransactionsSection />);
    await waitFor(() => {
      expect(
        within(screen.getAllByRole('article')[0]).getByRole('button', {
          name: 'View saved HTML invoice',
        })
      ).toBeTruthy();
    });
    fireEvent.click(
      within(screen.getAllByRole('article')[0]).getByRole('button', {
        name: 'View saved HTML invoice',
      })
    );
    await waitFor(() => {
      expect(screen.getByText('Persisted service')).toBeTruthy();
    });
    expect(screen.getByText('1404-09-17')).toBeTruthy();
    expect(screen.getByText('654')).toBeTruthy();
    expect(screen.getByText('1,370')).toBeTruthy();
    expect(screen.getAllByText('820').length).toBeGreaterThan(0);
    expect(screen.getAllByText('3,330')).toHaveLength(2);
    expect(
      screen.queryByRole('textbox', { name: 'Goods / service 1' })
    ).toBeNull();
    expect(screen.getByRole('button', { name: 'Open invoice' })).toBeTruthy();
  });

  it('loads structured invoice details only after opening a listed invoice', async () => {
    mockInvoiceListId = 45;
    const getInvoice = testJest.fn(() =>
      Promise.resolve({
        success: false,
        message: 'Forbidden',
        error: { code: 'FORBIDDEN' },
      })
    );
    (adminPaymentsApi as any).getTransactionInvoice = getInvoice;
    render(<AdminTransactionsSection />);
    expect(getInvoice).not.toHaveBeenCalled();
    fireEvent.click(
      within(screen.getAllByRole('article')[0]).getByRole('button', {
        name: 'View saved HTML invoice',
      })
    );
    await waitFor(() => {
      expect(
        within(screen.getAllByRole('article')[0]).getByRole('button', {
          name: 'Could not verify the saved invoice. Refresh and try again.',
        })
      ).toBeTruthy();
    });
    expect(getInvoice).toHaveBeenCalledWith('one');
  });

  it('deletes a structured invoice before enabling either replacement action', async () => {
    mockInvoiceListId = 43;
    const savedInvoice = {
      id: 43,
      invoice_number: 655,
      transaction_uuid: 'one',
      invoice_date: '1404-09-17',
      seller_name: 'Persisted seller',
      created_at: '2025-12-08T10:00:00Z',
      updated_at: '2025-12-08T10:00:00Z',
      items: [],
    };
    let firstTransactionLookups = 0;
    (adminPaymentsApi as any).getTransactionInvoice = (uuid: string) => {
      if (uuid !== 'one') {
        return Promise.resolve({
          success: false,
          message: 'Not found',
          error: { code: 'TRANSACTION_INVOICE_NOT_FOUND' },
        });
      }
      firstTransactionLookups += 1;
      return Promise.resolve(
        firstTransactionLookups <= 1
          ? { success: true, message: 'OK', data: savedInvoice }
          : {
              success: false,
              message: 'Not found',
              error: { code: 'TRANSACTION_INVOICE_NOT_FOUND' },
            }
      );
    };
    let deleteCalled = false;
    (adminPaymentsApi as any).deleteTransactionInvoice = () => {
      deleteCalled = true;
      mockInvoiceListId = null;
      return Promise.resolve({ success: true, message: 'Deleted', data: null });
    };

    render(<AdminTransactionsSection />);
    await waitFor(() => {
      expect(
        within(screen.getAllByRole('article')[0]).getByRole('button', {
          name: 'View saved HTML invoice',
        })
      ).toBeTruthy();
    });
    fireEvent.click(
      within(screen.getAllByRole('article')[0]).getByRole('button', {
        name: 'View saved HTML invoice',
      })
    );
    await screen.findByText('1404-09-17');
    fireEvent.click(
      within(screen.getAllByRole('article')[0]).getByRole('button', {
        name: 'Delete saved HTML invoice?',
      })
    );
    expect(screen.getByText('Delete saved HTML invoice?')).toBeTruthy();
    const deleteButtons = screen.getAllByRole('button', {
      name: 'Delete invoice',
    });
    fireEvent.click(deleteButtons[deleteButtons.length - 1]);

    await waitFor(() => {
      expect(
        within(screen.getAllByRole('article')[0]).getByRole('button', {
          name: 'Create HTML invoice',
        })
      ).toBeTruthy();
    });
    expect(deleteCalled).toBe(true);
    expect(
      (
        within(screen.getAllByRole('article')[0]).getByRole('button', {
          name: 'Attach',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    expect(
      within(screen.getAllByRole('article')[0]).getByRole('button', {
        name: 'Attach',
      })
    ).toBeTruthy();
  });
});
