import {
  beforeEach,
  describe,
  expect,
  it,
  jest as jestGlobals,
} from '@jest/globals';
import { apiService } from './api';

describe('campaign creation API safety', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(AbortSignal, 'timeout', {
      configurable: true,
      value: jestGlobals.fn(() => new AbortController().signal),
    });
    apiService.setAccessToken('access-token');
    jestGlobals.restoreAllMocks();
  });

  it.each([{}, { score_classes: [] }])(
    'rejects an empty exact-capacity request before HTTP: %o',
    async payload => {
      const fetchMock = jestGlobals.spyOn(globalThis, 'fetch');
      const response = await apiService.startSmartTargetingCapacityCalculation(
        'campaign-uuid',
        payload
      );
      expect(response.success).toBe(false);
      expect(response.error?.code).toBe(
        'SMART_TARGETING_SCORE_CLASSES_INVALID'
      );
      expect(fetchMock).not.toHaveBeenCalled();
    }
  );

  it('submits the explicit exact-capacity score subset without expanding it', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    await apiService.startSmartTargetingCapacityCalculation('campaign-uuid', {
      score_classes: ['B'],
    });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      score_classes: ['B'],
    });
  });

  it('does not adopt another Campaign after an ambiguous POST response', async () => {
    const fetchMock = jestGlobals
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const response = await apiService.createCampaign({
      title: 'New sending',
      platform: 'sms',
      audience_targeting_method: 'smart_targeting',
      selected_tag_ids: [10],
      audience_grades: [],
      bundle_id: 12,
      phase: 'execution',
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response).toMatchObject({
      success: false,
      error: { code: 'NETWORK_ERROR' },
    });
  });

  it('serializes an optional Smart Targeting capacity filter only when present', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await apiService.listCampaignSmartTargetingTags('campaign-uuid', {
      page: 1,
      page_size: 20,
    });
    await apiService.listBundleSmartTargetingTags(12, {
      page: 1,
      page_size: 20,
      capacity: 0,
    });

    const campaignRequestUrl = String(fetchMock.mock.calls[0]?.[0]);
    const bundleRequestUrl = String(fetchMock.mock.calls[1]?.[0]);
    expect(campaignRequestUrl).not.toContain('capacity=');
    expect(bundleRequestUrl).toContain('capacity=0');
  });

  it('serializes the optional bundle selection filter without changing ordinary tag requests', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    await apiService.listBundleSmartTargetingTags(12, {
      page: 1,
      page_size: 20,
    });
    await apiService.listBundleSmartTargetingTags(12, {
      page: 2,
      page_size: 20,
      selected_campaign_uuid: ' campaign-uuid ',
      search: 'health',
      capacity: 500,
    });
    const ordinary = new URL(
      String(fetchMock.mock.calls[0][0]),
      'https://example.test'
    );
    const selected = new URL(
      String(fetchMock.mock.calls[1][0]),
      'https://example.test'
    );
    expect(ordinary.searchParams.has('selected_campaign_uuid')).toBe(false);
    expect(selected.searchParams.get('selected_campaign_uuid')).toBe(
      'campaign-uuid'
    );
    expect(selected.searchParams.get('page')).toBe('2');
    expect(selected.searchParams.get('page_size')).toBe('20');
    expect(selected.searchParams.get('search')).toBe('health');
    expect(selected.searchParams.get('capacity')).toBe('500');
  });

  it('requests campaign tag performance with the customer token and campaign filters', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );
    await apiService.listCampaignTagPerformance(' campaign-uuid ', {
      page: 2,
      page_size: 20,
      search: ' travel ',
      capacity: 0,
      min_bundle_persona_fit_score: 0,
      min_campaign_ctr: 0.1,
      min_campaign_atr: 0,
      sort_by: 'campaign_ctr',
      sort_direction: 'asc',
    });
    const [url, options] = fetchMock.mock.calls[0];
    const requestUrl = new URL(String(url), 'https://example.test');
    expect(requestUrl.pathname).toContain(
      '/campaigns/campaign-uuid/smart-targeting/tag-performance'
    );
    expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
      page: '2',
      page_size: '20',
      search: 'travel',
      capacity: '0',
      min_bundle_persona_fit_score: '0',
      min_campaign_ctr: '0.1',
      min_campaign_atr: '0',
      sort_by: 'campaign_ctr',
      sort_direction: 'asc',
    });
    expect(new Headers(options?.headers).get('Authorization')).toBe(
      'Bearer access-token'
    );
  });

  it('includes the capacity filter when auto-selecting campaign tags', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await apiService.autoSelectCampaignSmartTargetingTags('campaign-uuid', {
      count: 5,
      capacity: 100,
    });

    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      count: 5,
      capacity: 100,
    });
  });

  it('submits the Smart Targeting Test sampling job without a request body', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: 'ok',
          data: {
            calculation_id: 91,
            campaign_id: 7,
            bundle_id: 12,
            status: 'queued',
            is_current: true,
            recalculation_required: false,
            sample_size_per_tag: 600,
            tag_sampling_order: [2],
            selected_score_classes: ['A', 'B', 'C'],
            created_at: '2026-08-16T10:00:00Z',
          },
        }),
        {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }
      )
    );

    const response =
      await apiService.startSmartTargetingTestSamplingCalculation(
        'campaign-uuid'
      );

    expect(response.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/campaigns/campaign-uuid/smart-targeting/test-sampling-preview'
      ),
      expect.objectContaining({ method: 'POST' })
    );
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBeUndefined();
    expect(AbortSignal.timeout).toHaveBeenCalledWith(30000);
  });

  it('allows an empty Smart Targeting selection to be saved', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await apiService.replaceCampaignSmartTargetingSelection('campaign-uuid', {
      tag_ids: [],
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/campaigns/campaign-uuid/smart-targeting/selection'
      ),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({ tag_ids: [] }),
      })
    );
  });

  it('validates sampling calculation IDs before polling', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch');

    const response =
      await apiService.getSmartTargetingTestSamplingCalculationById(
        'campaign-uuid',
        Number.MAX_SAFE_INTEGER + 1
      );

    expect(response).toMatchObject({
      success: false,
      error: { code: 'INVALID_CALCULATION_ID' },
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('fetches current and by-ID sampling status without HTTP caching', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(JSON.stringify({ success: true, data: {} }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
    );

    await apiService.getCurrentSmartTargetingTestSamplingCalculation(
      'campaign uuid'
    );
    await apiService.getSmartTargetingTestSamplingCalculationById(
      'campaign uuid',
      91
    );

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining(
        '/campaigns/campaign%20uuid/smart-targeting/test-sampling-preview'
      ),
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining(
        '/campaigns/campaign%20uuid/smart-targeting/test-sampling-preview/91'
      ),
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('starts an execution audience calculation without a request body', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 202,
        headers: { 'content-type': 'application/json' },
      })
    );

    await apiService.startSmartTargetingExecutionCalculation('campaign uuid');

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/campaigns/campaign%20uuid/smart-targeting/execution-audience-calculations'
      ),
      expect.objectContaining({ method: 'POST' })
    );
    expect(fetchMock.mock.calls[0]?.[1]?.body).toBeUndefined();
  });

  it('retrieves the current execution calculation without a calculation ID', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await apiService.getCurrentSmartTargetingExecutionCalculation(
      'campaign uuid'
    );

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/campaigns/campaign%20uuid/smart-targeting/execution-audience-calculations'
      ),
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('validates execution calculation IDs and fetches fresh status by ID', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    const invalid = await apiService.getSmartTargetingExecutionCalculationById(
      'campaign-uuid',
      0
    );
    expect(invalid).toMatchObject({
      success: false,
      error: { code: 'INVALID_CALCULATION_ID' },
    });
    expect(fetchMock).not.toHaveBeenCalled();

    await apiService.getSmartTargetingExecutionCalculationById(
      'campaign uuid',
      91
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/campaigns/campaign%20uuid/smart-targeting/execution-audience-calculations/91'
      ),
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('serializes the exact execution calculation ID for finalization', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, data: {} }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await apiService.updateCampaign('campaign-uuid', {
      title: 'Unchanged title',
      finalize: true,
      execution_audience_calculation_id: 91,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/campaigns/campaign-uuid'),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify({
          title: 'Unchanged title',
          finalize: true,
          execution_audience_calculation_id: 91,
        }),
      })
    );
  });
});

describe('customer transaction invoice API', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(AbortSignal, 'timeout', {
      configurable: true,
      value: jestGlobals.fn(() => new AbortController().signal),
    });
    apiService.setAccessToken('access-token');
    jestGlobals.restoreAllMocks();
  });

  it('downloads a PDF by encoded transaction UUID without caching', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('%PDF-1.7 invoice bytes', {
        status: 200,
        headers: {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="receipt.pdf"',
        },
      })
    );
    const controller = new AbortController();

    const response = await apiService.getTransactionInvoice('txn/one?x=1', {
      signal: controller.signal,
    });

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/payments/transaction-invoices/txn%2Fone%3Fx%3D1'
      ),
      expect.objectContaining({
        method: 'GET',
        cache: 'no-store',
        headers: expect.objectContaining({
          Authorization: 'Bearer access-token',
        }),
        signal: expect.any(AbortSignal),
      })
    );
    expect(String(fetchMock.mock.calls[0]?.[0])).not.toContain(
      '/transaction-invoices/8'
    );
    expect(response).toMatchObject({ success: true, filename: 'receipt.pdf' });
    expect(response.blob).toBeInstanceOf(Blob);
  });

  it('uses a safe UUID filename when the attachment name is unsafe or absent', async () => {
    jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('%PDF-1.7 invoice bytes', {
        status: 200,
        headers: { 'content-type': 'application/pdf' },
      })
    );

    await expect(
      apiService.getTransactionInvoice('txn/one?x=1')
    ).resolves.toMatchObject({
      success: true,
      filename: 'invoice-txn_one_x_1.pdf',
    });
  });

  it('rejects successful responses that are not PDF content', async () => {
    jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      })
    );

    await expect(
      apiService.getTransactionInvoice('transaction-uuid')
    ).resolves.toMatchObject({
      success: false,
      message: 'INVALID_RESPONSE',
    });
  });

  it.each([
    [403, 'INVOICE_ACCESS_DENIED'],
    [404, 'TRANSACTION_INVOICE_NOT_FOUND'],
  ])(
    'preserves the normalized backend error code for an HTTP %s invoice failure',
    async (status, code) => {
      jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(
          JSON.stringify({
            message: 'Invoice request failed',
            error: { code, details: { reason: 'backend' } },
          }),
          { status, headers: { 'content-type': 'application/json' } }
        )
      );

      await expect(
        apiService.getTransactionInvoice('transaction-uuid')
      ).resolves.toMatchObject({
        success: false,
        message: code,
      });
    }
  );

  it('reports 401 and invokes the existing unauthorized handler', async () => {
    const unauthorizedHandler = jestGlobals.fn();
    apiService.setUnauthorizedHandler(unauthorizedHandler);
    jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          message: 'Session expired',
          error: { code: 'TOKEN_EXPIRED' },
        }),
        { status: 401, headers: { 'content-type': 'application/json' } }
      )
    );

    await expect(
      apiService.getTransactionInvoice('transaction-uuid')
    ).resolves.toMatchObject({
      success: false,
      message: 'UNAUTHORIZED',
    });
    expect(unauthorizedHandler).toHaveBeenCalledTimes(1);
  });
});

describe('campaign audience click-report export API', () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(AbortSignal, 'timeout', {
      configurable: true,
      value: jestGlobals.fn(() => new AbortController().signal),
    });
    apiService.setAccessToken('access-token');
    jestGlobals.restoreAllMocks();
  });

  it('creates a report job with normalized IDs and reads its status', async () => {
    const fetchMock = jestGlobals
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: { id: 'job-uuid', status: 'pending' },
          }),
          { status: 202, headers: { 'content-type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'job-uuid',
              status: 'processing',
              row_count: 4300000,
              sheet_count: 5,
            },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      );

    await expect(
      apiService.createCampaignAudienceClickReportJob([17, 4, 17, -1])
    ).resolves.toMatchObject({
      success: true,
      data: { id: 'job-uuid', status: 'pending' },
    });
    await expect(
      apiService.getCampaignAudienceClickReportJob('job-uuid')
    ).resolves.toMatchObject({
      success: true,
      data: { row_count: 4300000, sheet_count: 5 },
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      expect.stringContaining('/campaigns/audience-click-report/jobs'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ campaign_ids: [17, 4] }),
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      expect.stringContaining('/campaigns/audience-click-report/jobs/job-uuid'),
      expect.objectContaining({ method: 'GET', cache: 'no-store' })
    );
  });

  it('downloads a completed report job as an Excel file', async () => {
    const report = new Blob(['report'], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(report, {
        status: 200,
        headers: {
          'content-type':
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'content-disposition':
            'attachment; filename="campaign_audience_report.xlsx"',
        },
      })
    );

    await expect(
      apiService.downloadCampaignAudienceClickReportJob('job-uuid')
    ).resolves.toMatchObject({
      success: true,
      filename: 'campaign_audience_report.xlsx',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(
        '/campaigns/audience-click-report/jobs/job-uuid/download'
      ),
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({
          Authorization: 'Bearer access-token',
        }),
      })
    );
  });

  it('posts one normalized campaign ID payload with auth and downloads Excel', async () => {
    const report = new Blob(['report'], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(report, {
        status: 200,
        headers: {
          'content-type':
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'content-disposition':
            'attachment; filename="campaign_audience_click_report.xlsx"',
        },
      })
    );

    const response = await apiService.exportCampaignAudienceClickReport([
      17, 4, 17, -1,
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/campaigns/audience-click-report'),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ campaign_ids: [17, 4] }),
        headers: expect.objectContaining({
          Authorization: 'Bearer access-token',
          'content-type': 'application/json',
        }),
      })
    );
    expect(AbortSignal.timeout).toHaveBeenCalledWith(130000);
    expect(response).toMatchObject({
      success: true,
      filename: 'campaign_audience_click_report.xlsx',
    });
    expect(response.blob).toBeInstanceOf(Blob);
  });

  it('does not make a request when no valid campaign IDs are supplied', async () => {
    const fetchMock = jestGlobals.spyOn(globalThis, 'fetch');

    const response = await apiService.exportCampaignAudienceClickReport([
      0, -2,
    ]);

    expect(response).toEqual({
      success: false,
      message: 'CAMPAIGN_IDS_REQUIRED',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    [400, 'CAMPAIGN_IDS_LIMIT_EXCEEDED', 'CAMPAIGN_IDS_LIMIT_EXCEEDED'],
    [401, 'MISSING_CUSTOMER_ID', 'UNAUTHORIZED'],
    [404, 'AUDIENCE_REPORT_NOT_AVAILABLE', 'AUDIENCE_REPORT_NOT_AVAILABLE'],
    [413, 'CAMPAIGN_REPORT_TOO_LARGE', 'CAMPAIGN_REPORT_TOO_LARGE'],
    [
      500,
      'CAMPAIGN_AUDIENCE_CLICK_REPORT_EXPORT_FAILED',
      'CAMPAIGN_AUDIENCE_CLICK_REPORT_EXPORT_FAILED',
    ],
  ])(
    'normalizes HTTP %s export failures',
    async (status, code, expectedCode) => {
      jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify({ error: { code } }), {
          status,
          headers: { 'content-type': 'application/json' },
        })
      );

      const response = await apiService.exportCampaignAudienceClickReport([17]);

      expect(response).toEqual({ success: false, message: expectedCode });
    }
  );

  it('rejects a successful non-Excel response as invalid', async () => {
    jestGlobals.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('not an Excel report', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })
    );

    await expect(
      apiService.exportCampaignAudienceClickReport([17])
    ).resolves.toEqual({
      success: false,
      message: 'INVALID_RESPONSE',
    });
  });

  it.each([
    [new TypeError('Failed to fetch'), 'NETWORK_ERROR'],
    [new DOMException('Aborted', 'AbortError'), 'TIMEOUT_ERROR'],
    [new DOMException('Timed out', 'TimeoutError'), 'TIMEOUT_ERROR'],
  ])('normalizes connection failures', async (error, expectedCode) => {
    jestGlobals.spyOn(globalThis, 'fetch').mockRejectedValue(error);

    await expect(
      apiService.exportCampaignAudienceClickReport([17])
    ).resolves.toEqual({
      success: false,
      message: expectedCode,
    });
  });
});

describe('campaign detail API', () => {
  beforeEach(() => {
    apiService.setAccessToken('access-token');
    jestGlobals.restoreAllMocks();
  });

  it('finds a campaign using the supported paginated list API', async () => {
    const list = jestGlobals
      .spyOn(apiService, 'listCampaigns')
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          items: [],
          pagination: { page: 1, limit: 100, total_items: 101, total_pages: 2 },
          message: 'ok',
        },
      })
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        data: {
          items: [{ uuid: 'campaign', title: 'Fresh campaign' } as any],
          pagination: { page: 2, limit: 100, total_items: 101, total_pages: 2 },
          message: 'ok',
        },
      });

    const response = await apiService.getCampaign(' campaign ');
    expect(list).toHaveBeenCalledWith({ page: 2, limit: 100 }, undefined);
    expect(response.data?.title).toBe('Fresh campaign');
  });
});
