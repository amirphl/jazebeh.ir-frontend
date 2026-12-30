import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';
import adminApi from './adminApi';

const originalFetch = global.fetch;
const timeoutDescriptor = Object.getOwnPropertyDescriptor(
  AbortSignal,
  'timeout'
);
const fetchMock = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
const response = (body: unknown, status = 200) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  }) as Response;

beforeEach(() => {
  adminApi.setAccessToken('admin-token');
  fetchMock.mockReset();
  global.fetch = fetchMock as typeof fetch;
  Object.defineProperty(AbortSignal, 'timeout', {
    configurable: true,
    value: () => new AbortController().signal,
  });
});

afterEach(() => {
  adminApi.setAccessToken(null);
  global.fetch = originalFetch;
  if (timeoutDescriptor)
    Object.defineProperty(AbortSignal, 'timeout', timeoutDescriptor);
  else delete (AbortSignal as any).timeout;
});

it('requests bundle and action metrics with admin credentials', async () => {
  fetchMock.mockResolvedValue(
    response({ data: { item: { title: 'Bundle' } } })
  );
  const bundle = await adminApi.getCampaignBundle(42);
  expect(bundle.data?.item?.title).toBe('Bundle');
  expect(String(fetchMock.mock.calls[0][0])).toContain(
    '/admin/campaigns/42/bundle'
  );
  expect(fetchMock.mock.calls[0][1]?.headers).toEqual(
    expect.objectContaining({ Authorization: 'Bearer admin-token' })
  );
  fetchMock.mockResolvedValue(
    response({ data: { action_count: 5, campaign_atr: 0.5 } })
  );
  const metrics = await adminApi.getCampaignActionMetrics(42);
  expect(metrics.data?.action_count).toBe(5);
  expect(String(fetchMock.mock.calls[1][0])).toContain(
    '/admin/campaigns/42/action-metrics'
  );
  expect(fetchMock.mock.calls[1][1]?.headers).toEqual(
    expect.objectContaining({ Authorization: 'Bearer admin-token' })
  );
});

it('preserves the admin session when a campaign is forbidden', async () => {
  fetchMock.mockResolvedValue(response({ message: 'Forbidden' }, 403));
  const result = await adminApi.getCampaignBundle(42);
  expect(result.success).toBe(false);
  expect(adminApi.getAccessToken()).toBe('admin-token');
});

it('requests selected campaign tags with filtering and admin credentials', async () => {
  fetchMock.mockResolvedValue(
    response({ data: { items: [], selected_tag_ids: [] } })
  );
  await adminApi.listBundleSmartTargetingTags(42, {
    page: 2,
    page_size: 20,
    selected_campaign_uuid: 'send-7',
    used_in_campaign: true,
    search: 'travel',
    capacity: 0,
    min_bundle_persona_fit_score: 0,
    min_test_phase_avg_ctr: 0.1,
    min_overall_avg_ctr: 0.2,
    sort_by: 'tag_capacity',
    sort_direction: 'desc',
  });
  const url = new URL(String(fetchMock.mock.calls[0][0]));
  expect(url.pathname).toContain('/admin/campaigns/42/smart-targeting/tags');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    page: '2',
    page_size: '20',
    selected_campaign_uuid: 'send-7',
    used_in_campaign: 'true',
    search: 'travel',
    capacity: '0',
    min_bundle_persona_fit_score: '0',
    min_test_phase_avg_ctr: '0.1',
    min_overall_avg_ctr: '0.2',
    sort_by: 'tag_capacity',
    sort_direction: 'desc',
  });
  expect(fetchMock.mock.calls[0][1]?.headers).toEqual(
    expect.objectContaining({ Authorization: 'Bearer admin-token' })
  );
});

it('requests campaign tag performance with the numeric ID and admin bearer token', async () => {
  fetchMock.mockResolvedValue(response({ data: { items: [] } }));
  await adminApi.listCampaignTagPerformance(42, {
    page: 2,
    page_size: 20,
    min_campaign_ctr: 0,
    min_campaign_atr: 0.25,
    sort_by: 'campaign_atr',
    sort_direction: 'desc',
  });
  const [url, options] = fetchMock.mock.calls[0];
  const requestUrl = new URL(String(url));
  expect(requestUrl.pathname).toContain(
    '/admin/campaigns/42/smart-targeting/tag-performance'
  );
  expect(Object.fromEntries(requestUrl.searchParams)).toEqual({
    page: '2',
    page_size: '20',
    min_campaign_ctr: '0',
    min_campaign_atr: '0.25',
    sort_by: 'campaign_atr',
    sort_direction: 'desc',
  });
  expect(new Headers(options?.headers).get('Authorization')).toBe(
    'Bearer admin-token'
  );
});

it('requests campaign detail and both report files by numeric campaign id', async () => {
  fetchMock.mockResolvedValue(
    response({ data: { id: 42, uuid: 'campaign-uuid' } })
  );
  const detail = await adminApi.getCampaignById(42);
  expect(detail.data?.uuid).toBe('campaign-uuid');
  expect(String(fetchMock.mock.calls[0][0])).toContain('/admin/campaigns/42');
  const blob = new Blob(['report']);
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    headers: new Headers({
      'Content-Disposition': 'attachment; filename="report.csv"',
    }),
    blob: async () => blob,
  } as Response);
  for (const [kind, suffix] of [
    ['report', 'export'],
    ['click', 'click-report'],
  ] as const) {
    const result = await adminApi.exportCampaignReport(42, kind);
    expect(result.filename).toBe('report.csv');
    const [url, options] =
      fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    expect(String(url)).toContain(`/admin/campaigns/42/${suffix}`);
    expect(options?.headers).toEqual(
      expect.objectContaining({ Authorization: 'Bearer admin-token' })
    );
  }
});
