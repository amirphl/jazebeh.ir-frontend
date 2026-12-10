import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, jest } from '@jest/globals';
import { useCostCalculation } from './useCostCalculation';
import { apiService } from '../../../services/api';
import { paymentI18n } from './paymentTranslations';
import type { CampaignData } from '../../../types/campaign';

jest.mock('../../../services/api');
jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token' }),
}));
jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));
jest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({ showToast: () => {} }),
}));

const campaignData: CampaignData = {
  id: 7,
  uuid: 'campaign-uuid',
  segment: {
    campaignTitle: 'Campaign',
    level1: '',
    level2s: [],
    level3s: [],
    platform: 'sms',
    audienceTargetingMethod: 'smart_targeting',
    selectedTagIds: [10],
    smartTargetingScoreClasses: ['A'],
    smartTargetingSelectionDirty: false,
    smartTargetingScoreClassesDirty: false,
    smartTargetingExactCapacityRequired: false,
    smartTargetingCapacityCalculation: {
      calculation_id: 3,
      campaign_id: 7,
      bundle_id: 12,
      status: 'calculated',
      is_current: true,
      recalculation_required: false,
      selected_score_classes: ['A'],
      selected_tag_count: 1,
      usable_unique_audience_count: 100,
      created_at: '2026-01-01T00:00:00Z',
    },
    bundleId: 12,
    phase: 'execution',
  },
  content: {
    insertLink: false,
    link: '',
    text: 'Message',
    shortLinkDomain: null,
    lineNumber: '3000',
  },
  budget: {
    totalBudget: 100000,
    estimatedMessages: 101,
  },
  payment: {},
};

beforeEach(() => {
  jest.clearAllMocks();
});

it('rejects an execution audience count above exact capacity before calculating cost', async () => {
  const onUpdatePayment = jest.fn();
  const { result } = renderHook(() =>
    useCostCalculation(campaignData, onUpdatePayment)
  );

  await act(async () => {
    await result.current.calculateCosts();
  });

  expect(result.current.error).toBe(
    paymentI18n.en.requestedAudienceExceedsExactCapacity
  );
  expect(apiService.calculateCampaignCost).not.toHaveBeenCalled();
});
