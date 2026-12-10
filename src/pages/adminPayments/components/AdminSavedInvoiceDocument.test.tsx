import React from 'react';
import { expect, it } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import { TransactionInvoice } from '../../../types/payments';
import { getWalletCopy } from '../../wallet/translations';
import AdminSavedInvoiceDocument from './AdminSavedInvoiceDocument';

const completeInvoice: TransactionInvoice = {
  id: 8,
  invoice_number: 42,
  transaction_uuid: 'transaction-uuid',
  invoice_date: '1405-02-03',
  seller_name: 'Seller Co.',
  seller_national_id: 'seller-id',
  seller_registration_number: 'seller-reg',
  seller_postal_code: 'seller-postal',
  seller_website: 'seller.example',
  seller_address: 'Seller address',
  buyer_name: 'Buyer Co.',
  buyer_national_id: 'buyer-id',
  buyer_phone: 'buyer-phone',
  buyer_postal_code: 'buyer-postal',
  buyer_address: 'Buyer address',
  bank_name: 'Bank',
  iban: 'IBAN',
  account_number: 'account-number',
  account_holder: 'Account holder',
  service_subtotal: 999,
  tax: 0,
  charges: 5,
  payable_total: 1,
  created_at: '2026-05-01T00:00:00Z',
  updated_at: '2026-05-01T00:00:00Z',
  items: [
    {
      id: 2,
      position: 2,
      service_code: 'LATE',
      description: 'Later item',
      unit: 'unit',
      quantity: '0.25',
      unit_price: 11,
      discount_amount: 3,
      line_total: 15,
    },
    {
      id: 1,
      position: 1,
      service_code: 'EARLY',
      description: 'Earlier item',
      unit: 'unit',
      quantity: '1.50',
      unit_price: Number.MAX_SAFE_INTEGER + 1,
      discount_amount: 0,
      line_total: 12,
    },
  ],
};

it('renders saved values, sorts copied items, and converts tomans to rials exactly', () => {
  render(
    <AdminSavedInvoiceDocument
      invoice={completeInvoice}
      language='en'
      copy={getWalletCopy('en').invoicePreview}
      logoUrl='blob:logo'
      stampUrl='blob:stamp'
    />
  );

  expect(screen.getByText('1405-02-03')).toBeTruthy();
  expect(screen.getByText('1.50')).toBeTruthy();
  expect(screen.getByText('0.25')).toBeTruthy();
  expect(screen.getByText('9,990')).toBeTruthy();
  expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0);
  expect(screen.getAllByText('0')).toHaveLength(2);
  expect(screen.getByText('10')).toBeTruthy();
  expect(screen.getByText('50')).toBeTruthy();

  const rows = screen.getAllByRole('row');
  expect(within(rows[1]).getByText('EARLY')).toBeTruthy();
  expect(within(rows[2]).getByText('LATE')).toBeTruthy();
  expect(within(rows[1]).getByRole('cell', { name: 'Total' })).toBeTruthy();
  expect(
    within(within(rows[1]).getByRole('cell', { name: 'Total' })).getByText(
      '120'
    )
  ).toBeTruthy();
  expect(
    within(within(rows[2]).getByRole('cell', { name: 'Total' })).getByText(
      '180'
    )
  ).toBeTruthy();
  expect(screen.getByText('Amount payable')).toBeTruthy();
});

it('keeps incomplete invoices sparse and renders customer text as text', () => {
  const invoice: TransactionInvoice = {
    ...completeInvoice,
    invoice_date: null,
    seller_name: null,
    seller_national_id: null,
    seller_registration_number: null,
    seller_postal_code: null,
    seller_website: null,
    seller_address: null,
    buyer_name: '<img src=x onerror=alert(1)>',
    buyer_national_id: null,
    buyer_phone: null,
    buyer_postal_code: null,
    buyer_address: null,
    bank_name: null,
    iban: null,
    account_number: null,
    account_holder: null,
    service_subtotal: null,
    tax: null,
    charges: null,
    payable_total: null,
    items: [],
  };
  render(
    <AdminSavedInvoiceDocument
      invoice={invoice}
      language='fa'
      copy={getWalletCopy('fa').invoicePreview}
      logoUrl='blob:logo'
      stampUrl='blob:stamp'
    />
  );

  expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeTruthy();
  const document = screen.getByRole('document', {
    name: getWalletCopy('fa').invoicePreview.documentTitle,
  });
  expect(document).toMatchObject({ dir: 'rtl', lang: 'fa' });
  expect(
    screen.getAllByRole('region', {
      name: getWalletCopy('fa').invoicePreview.buyer,
    })
  ).toHaveLength(1);
  expect(
    screen.queryByRole('region', {
      name: getWalletCopy('fa').invoicePreview.seller,
    })
  ).toBeNull();
  expect(screen.queryByRole('table')).toBeNull();
  expect(
    screen.queryByText(getWalletCopy('fa').invoicePreview.charges)
  ).toBeNull();
  expect(screen.getAllByRole('img')).toHaveLength(1);
});

it('keeps zero amounts present and converts safe integer values exactly', () => {
  const invoice: TransactionInvoice = {
    ...completeInvoice,
    seller_name: null,
    seller_national_id: null,
    seller_registration_number: null,
    seller_postal_code: null,
    seller_website: null,
    seller_address: null,
    buyer_name: null,
    buyer_national_id: null,
    buyer_phone: null,
    buyer_postal_code: null,
    buyer_address: null,
    bank_name: null,
    iban: null,
    account_number: null,
    account_holder: null,
    service_subtotal: 0,
    tax: null,
    charges: Number.MAX_SAFE_INTEGER,
    payable_total: null,
    items: [],
  };
  render(
    <AdminSavedInvoiceDocument
      invoice={invoice}
      language='en'
      copy={getWalletCopy('en').invoicePreview}
      logoUrl='blob:logo'
      stampUrl='blob:stamp'
    />
  );

  expect(screen.getByText('0')).toBeTruthy();
  expect(screen.getByText('90,071,992,547,409,910')).toBeTruthy();
  expect(screen.getByText('Other charges')).toBeTruthy();
});
