import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import adminApiService from './adminApi';

const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  }) as Response;

describe('admin transaction invoice API methods', () => {
  const fetchMock = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
  const abortTimeoutDescriptor = Object.getOwnPropertyDescriptor(
    AbortSignal,
    'timeout'
  );

  beforeEach(() => {
    adminApiService.setAccessToken('admin-token');
    global.fetch = fetchMock as unknown as typeof fetch;
    fetchMock.mockReset();
    Object.defineProperty(AbortSignal, 'timeout', {
      configurable: true,
      value: () => new AbortController().signal,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (abortTimeoutDescriptor) {
      Object.defineProperty(AbortSignal, 'timeout', abortTimeoutDescriptor);
    } else {
      delete (AbortSignal as any).timeout;
    }
    adminApiService.setAccessToken(null);
    adminApiService.setRefreshToken(null);
  });

  it('posts a typed invoice body and unwraps the backend data envelope', async () => {
    const invoice = {
      id: 7,
      invoice_number: 120,
      transaction_uuid: 'transaction-uuid',
      items: [],
    };
    fetchMock.mockResolvedValue(
      response({ success: true, message: 'Created', data: invoice }, 201)
    );
    const payload = {
      transaction_uuid: 'transaction-uuid',
      invoice_date: '1405-02-03',
      seller_name: 'Seller',
      seller_national_id: '',
      seller_registration_number: '',
      seller_postal_code: '',
      seller_website: '',
      seller_address: '',
      buyer_name: 'Buyer',
      buyer_national_id: '',
      buyer_phone: '',
      buyer_postal_code: '',
      buyer_address: '',
      bank_name: '',
      iban: '',
      account_number: '',
      account_holder: 'Holder',
      service_subtotal: null,
      tax: null,
      charges: 0,
      payable_total: null,
      items: [],
    };

    const result = await adminApiService.createTransactionInvoice(payload);

    expect(result).toMatchObject({
      success: true,
      message: 'Created',
      data: invoice,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/payments/transaction-invoices',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-token',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify(payload),
      })
    );
  });

  it('keeps the confirmed missing-invoice code and surfaces conflicts', async () => {
    fetchMock.mockResolvedValueOnce(
      response(
        {
          success: false,
          message: 'Transaction invoice not found',
          error: { code: 'TRANSACTION_INVOICE_NOT_FOUND', details: null },
        },
        404
      )
    );
    const missing =
      await adminApiService.getTransactionInvoice('transaction/uuid');
    expect(missing.success).toBe(false);
    expect(missing.error?.code).toBe('TRANSACTION_INVOICE_NOT_FOUND');
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/payments/transaction-invoices/transaction%2Fuuid',
      expect.objectContaining({ method: 'GET' })
    );

    fetchMock.mockResolvedValueOnce(
      response(
        {
          success: false,
          message: 'Transaction already has an invoice',
          error: { code: 'TRANSACTION_INVOICE_CONFLICT', details: null },
        },
        409
      )
    );
    const conflict = await adminApiService.createTransactionInvoice({
      transaction_uuid: 'transaction-uuid',
      invoice_date: '1405-02-03',
      seller_name: '',
      seller_national_id: '',
      seller_registration_number: '',
      seller_postal_code: '',
      seller_website: '',
      seller_address: '',
      buyer_name: '',
      buyer_national_id: '',
      buyer_phone: '',
      buyer_postal_code: '',
      buyer_address: '',
      bank_name: '',
      iban: '',
      account_number: '',
      account_holder: '',
      service_subtotal: null,
      tax: null,
      charges: 0,
      payable_total: null,
      items: [],
    });
    expect(conflict.success).toBe(false);
    expect(conflict.error?.code).toBe('TRANSACTION_INVOICE_CONFLICT');
  });

  it('downloads invoice image assets through the authenticated private endpoint', async () => {
    const image = new Blob(['png-data'], { type: 'image/png' });
    const controller = new AbortController();
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'image/png' }),
      blob: async () => image,
    } as Response);

    const result = await adminApiService.getInvoiceImageAsset('logo', {
      signal: controller.signal,
    });

    expect(result).toMatchObject({ success: true, blob: image });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/payments/invoice-assets/logo',
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        headers: expect.objectContaining({
          Accept: 'image/png',
          Authorization: 'Bearer admin-token',
          'X-Requested-With': 'XMLHttpRequest',
        }),
        signal: expect.any(AbortSignal),
      })
    );
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain('admin-token');
  });

  it('returns JSON errors and rejects successful non-PNG responses', async () => {
    fetchMock.mockResolvedValueOnce(
      response(
        {
          message: 'Invoice asset access denied',
          error: { code: 'INVOICE_ASSET_FORBIDDEN' },
        },
        403
      )
    );
    await expect(
      adminApiService.getInvoiceImageAsset('stamp')
    ).resolves.toMatchObject({
      success: false,
      message: 'Invoice asset access denied',
      error: { code: 'INVOICE_ASSET_FORBIDDEN' },
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      blob: async () => new Blob(['not an image']),
    } as Response);
    await expect(
      adminApiService.getInvoiceImageAsset('stamp')
    ).resolves.toMatchObject({ success: false, message: 'INVALID_RESPONSE' });
  });

  it('deletes through the authenticated transaction-scoped route', async () => {
    fetchMock.mockResolvedValue(
      response({
        success: true,
        message: 'Transaction invoice deleted',
        data: null,
      })
    );

    const result =
      await adminApiService.deleteTransactionInvoice('transaction-uuid');

    expect(result).toMatchObject({
      success: true,
      message: 'Transaction invoice deleted',
      data: null,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:8080/api/v1/admin/payments/transaction-invoices/transaction-uuid',
      expect.objectContaining({
        method: 'DELETE',
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-token',
        }),
      })
    );
  });
});
