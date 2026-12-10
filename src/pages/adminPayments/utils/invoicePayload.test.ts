import { describe, expect, it } from '@jest/globals';
import { AdminHtmlInvoiceDraft } from '../components/AdminHtmlInvoiceEditor';
import {
  buildAdminTransactionInvoiceRequest,
  isInvoiceDraftValid,
  parseInvoiceAmount,
} from './invoicePayload';

const draft: AdminHtmlInvoiceDraft = {
  date: '۱۴۰۵-۰۲-۰۳',
  sellerName: 'Seller',
  sellerNationalId: '00123',
  sellerRegistrationNumber: 'R-42',
  sellerPostalCode: '00999',
  sellerWebsite: 'example.test',
  sellerAddress: 'Address 1',
  buyerName: 'Buyer',
  buyerNationalId: '00888',
  buyerPostalCode: '00777',
  buyerPhone: '09120000000',
  buyerAddress: 'Buyer address',
  items: [
    {
      serviceDescription: 'Service',
      serviceCode: 'S-1',
      serviceUnit: 'hour',
      quantity: '۱٫۵',
      unitPrice: '10,000',
      discount: '0',
      lineTotal: '15,000',
    },
  ],
  charges: '۰',
  subtotal: '',
  tax: '',
  payable: '',
  subtotalManual: false,
  taxManual: false,
  payableManual: false,
  bankName: 'Bank',
  iban: 'IR001234',
  accountNumber: '00042',
  accountName: 'Account holder',
};

describe('admin transaction invoice payload', () => {
  it('maps editable fields, local digits, nulls, zero, and ordered items', () => {
    expect(
      buildAdminTransactionInvoiceRequest('transaction-uuid', draft, {
        subtotal: '۱۵٬۰۰۰',
        tax: '۱٬۵۰۰',
        payable: '۱۶٬۵۰۰',
      })
    ).toEqual({
      transaction_uuid: 'transaction-uuid',
      invoice_date: '1405-02-03',
      seller_name: 'Seller',
      seller_national_id: '00123',
      seller_registration_number: 'R-42',
      seller_postal_code: '00999',
      seller_website: 'example.test',
      seller_address: 'Address 1',
      buyer_name: 'Buyer',
      buyer_national_id: '00888',
      buyer_phone: '09120000000',
      buyer_postal_code: '00777',
      buyer_address: 'Buyer address',
      bank_name: 'Bank',
      iban: 'IR001234',
      account_number: '00042',
      account_holder: 'Account holder',
      service_subtotal: 1500,
      tax: 150,
      charges: 0,
      payable_total: 1650,
      items: [
        {
          service_code: 'S-1',
          description: 'Service',
          unit: 'hour',
          quantity: '1.5',
          unit_price: 1000,
          discount_amount: 0,
        },
      ],
    });
  });

  it('serializes blank numeric fields as null and rejects malformed values', () => {
    const incomplete: AdminHtmlInvoiceDraft = {
      ...draft,
      items: [
        {
          ...draft.items[0],
          quantity: '',
          unitPrice: '',
          discount: '',
          lineTotal: '',
        },
      ],
      charges: '',
    };
    expect(isInvoiceDraftValid(incomplete)).toBe(true);
    expect(
      buildAdminTransactionInvoiceRequest('transaction-uuid', incomplete, {
        subtotal: '',
        tax: '',
        payable: '',
      })
    ).toMatchObject({
      charges: null,
      service_subtotal: null,
      tax: null,
      payable_total: null,
      items: [
        {
          quantity: null,
          unit_price: null,
          discount_amount: null,
        },
      ],
    });
    expect(
      isInvoiceDraftValid({
        ...draft,
        items: [{ ...draft.items[0], unitPrice: '10.' }],
      })
    ).toBe(false);
    expect(parseInvoiceAmount('1,00,0')).toBeUndefined();
    expect(isInvoiceDraftValid({ ...draft, charges: '11' })).toBe(false);
    expect(parseInvoiceAmount('9007199254740992')).toBeUndefined();
  });
});
