import type { CampaignTagPerformanceParams } from '../types/campaign';

export const campaignTagPerformanceQuery = (
  params: CampaignTagPerformanceParams
) => {
  const query = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.page_size),
  });
  if (params.search?.trim()) query.set('search', params.search.trim());
  for (const field of [
    'capacity',
    'min_bundle_persona_fit_score',
    'min_campaign_ctr',
    'min_campaign_atr',
    'sort_by',
    'sort_direction',
  ] as const) {
    const value = params[field];
    if (value !== undefined) query.set(field, String(value));
  }
  return query.toString();
};
