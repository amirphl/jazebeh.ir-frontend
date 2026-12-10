import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, jest } from '@jest/globals';
import DepositReceiptSection from './DepositReceiptSection';
import apiService from '../../../services/api';
import * as invoiceDocument from '../../../utils/invoiceDocument/openInvoiceDocument';

jest.mock(
  '../../../components/admin/SatrapDialog',
  () => (props: any) =>
    props.open ? (
      <div role='dialog' aria-label={props.title}>
        <button onClick={props.onClose}>{props.closeLabel}</button>
        {props.children}
      </div>
    ) : null
);

jest.mock(
  '../../../components/ConfirmationModal',
  () => (props: any) =>
    props.isOpen ? (
      <div>
        {props.children}
        <button onClick={props.onConfirm}>Confirm receipt</button>
        <button onClick={props.onCancel}>Cancel receipt</button>
      </div>
    ) : null
);
jest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({
    showError: () => undefined,
    showSuccess: () => undefined,
  }),
}));
jest.mock('../hooks/useDepositReceipts', () => ({
  useDepositReceipts: () => ({
    items: [],
    loading: false,
    error: null,
    refresh: () => undefined,
  }),
}));

describe('deposit charge limit', () => {
  it('opens the fetched pro forma in a dialog and reuses it on reopening', async () => {
    jest
      .spyOn(apiService, 'setAccessToken')
      .mockImplementation(() => undefined);
    const preview = jest
      .spyOn(apiService, 'previewProformaInvoiceByAmount')
      .mockResolvedValue({
        success: true,
        data: {
          invoice_number: '42',
          service: { description: '<b>Service</b>' },
          amount: 100000,
          tax: 10000,
          amount_with_tax: 110000,
        },
        message: '',
      } as any);
    const openDocument = jest
      .spyOn(invoiceDocument, 'openInvoiceDocument')
      .mockImplementation(() => undefined);
    render(
      <DepositReceiptSection
        accessToken='token'
        language='en'
        currencyLabel='Toman'
        amount={1000000}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /download proforma/i }));
    const dialog = await screen.findByRole('dialog', {
      name: 'Pro Forma Invoice',
    });
    expect(dialog.outerHTML).not.toMatch(/\s(?:style|on\w+)\s*=|<style\b/i);
    expect(screen.getByText('<b>Service</b>')).toBeTruthy();
    expect(screen.getByText('42')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open pro forma' }));
    expect(openDocument).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: /download proforma/i }));
    expect(
      await screen.findByRole('dialog', { name: 'Pro Forma Invoice' })
    ).toBeTruthy();
    expect(preview).toHaveBeenCalledTimes(1);
    jest.restoreAllMocks();
  });
  it('submits an optional note with a 2,000 Unicode character limit', async () => {
    jest
      .spyOn(apiService, 'setAccessToken')
      .mockImplementation(() => undefined);
    const submit = jest
      .spyOn(apiService, 'submitDepositReceipt')
      .mockResolvedValue({
        success: true,
        message: '',
      });
    const { container } = render(
      <DepositReceiptSection
        accessToken='token'
        language='fa'
        currencyLabel='تومان'
        amount={1_000_000}
      />
    );
    const file = new File(['receipt'], 'receipt.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(container.querySelector('input[type="file"]')!, {
      target: { files: [file] },
    });
    await screen.findByText(/receipt\.pdf/);
    fireEvent.click(screen.getByRole('button', { name: 'ثبت' }));
    const note = screen.getByLabelText('یادداشت ضمیمه') as HTMLTextAreaElement;
    fireEvent.change(note, { target: { value: '😀'.repeat(2001) } });
    expect(Array.from(note.value)).toHaveLength(2000);
    fireEvent.click(screen.getByText('Confirm receipt'));
    await waitFor(() =>
      expect(submit).toHaveBeenCalledWith(
        expect.objectContaining({ note: '😀'.repeat(2000) })
      )
    );
    jest.restoreAllMocks();
  });
  it('rejects amounts that are not multiples of 100,000 Toman', () => {
    render(
      <DepositReceiptSection
        accessToken='token'
        language='en'
        currencyLabel='Toman'
        amount={1_150_000}
      />
    );
    expect(screen.getByText(/Enter amount first/)).toBeTruthy();
    expect(
      (
        screen.getByRole('button', {
          name: /choose file/i,
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it('shows the charge, tax and transfer total in English and Persian', () => {
    const { rerender } = render(
      <DepositReceiptSection
        accessToken='token'
        language='en'
        currencyLabel='Toman'
        amount={100_000_000}
      />
    );
    expect(screen.getByText('Charge Amount: 100,000,000 Toman')).toBeTruthy();
    expect(screen.getByText('Tax (10%): 10,000,000 Toman')).toBeTruthy();
    expect(
      screen.getByText('Total to transfer: 110,000,000 Toman')
    ).toBeTruthy();
    rerender(
      <DepositReceiptSection
        accessToken='token'
        language='fa'
        currencyLabel='تومان'
        amount={100_000_000}
      />
    );
    expect(screen.getByText('مبلغ شارژ: ۱۰۰٬۰۰۰٬۰۰۰ تومان')).toBeTruthy();
    expect(screen.getByText('مالیات (۱۰٪): ۱۰٬۰۰۰٬۰۰۰ تومان')).toBeTruthy();
    expect(screen.getByText('مبلغ قابل واریز: ۱۱۰٬۰۰۰٬۰۰۰ تومان')).toBeTruthy();
  });

  it('accepts 2 billion and requests a numeric preview including tax', async () => {
    jest
      .spyOn(apiService, 'setAccessToken')
      .mockImplementation(() => undefined);
    const preview = jest
      .spyOn(apiService, 'previewProformaInvoiceByAmount')
      .mockResolvedValue({ success: false, message: 'test error' });
    const { rerender } = render(
      <DepositReceiptSection
        accessToken='token'
        language='en'
        currencyLabel='Toman'
        amount={2_000_000_000}
      />
    );
    const button = screen.getByRole('button', {
      name: /download proforma/i,
    }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    fireEvent.click(button);
    await waitFor(() =>
      expect(preview).toHaveBeenCalledWith(2_200_000_000, 'EN')
    );
    rerender(
      <DepositReceiptSection
        accessToken='token'
        language='en'
        currencyLabel='Toman'
        amount={2_000_100_000}
      />
    );
    expect(button.disabled).toBe(true);
    jest.restoreAllMocks();
  });
});
