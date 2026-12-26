import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, jest } from '@jest/globals';
import { CampaignProvider, useCampaign } from '../hooks/useCampaign';
import { getSmartTargetingExactCapacityInputKey } from '../utils/smartTargetingExecutionCalculation';
import CampaignCreationPage from './CampaignCreationPage';
import { apiService } from '../services/api';

jest.mock('../components/campaign/content/useLineNumbers', () => ({
  useLineNumbers: () => ({
    lineNumberOptions: ['123', '111'].map(value => ({ value, label: value })),
    isLoading: false,
    error: null,
  }),
}));
jest.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token', user: null }),
  registerCampaignClearFunction: () => undefined,
}));
jest.mock('../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', isRTL: false }),
}));
jest.mock('../hooks/useTranslation', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../hooks/useToast', () => ({
  useToast: () => ({
    showError: () => undefined,
    showSuccess: () => undefined,
  }),
}));
jest.mock('../contexts/NavigationContext', () => ({
  useNavigation: () => ({ navigate: () => undefined }),
}));
jest.mock('../components/campaign/CampaignSegmentStep', () => () => (
  <div>Segment step</div>
));
jest.mock('../components/campaign/CampaignContentStep', () => () => null);
jest.mock('../components/campaign/CampaignPaymentStep', () => () => null);

const BudgetEditor = () => {
  const { campaignData, updateBudget } = useCampaign();
  return (
    <input
      aria-label='Budget'
      value={campaignData.budget.totalBudget}
      onChange={event =>
        updateBudget({ totalBudget: Number(event.target.value) })
      }
    />
  );
};
jest.mock('../components/campaign/CampaignBudgetStep', () => ({
  __esModule: true,
  default: () => <div>Budget step</div>,
}));

const Setup = () => {
  const { campaignData, replaceCampaignData, currentStep } = useCampaign();
  return (
    <>
      <button
        onClick={() => {
          const data = {
            ...campaignData,
            id: 7,
            uuid: 'uuid',
            segment: {
              ...campaignData.segment,
              campaignTitle: 'Campaign',
              bundleId: 3,
              platform: 'sms' as const,
              audienceTargetingMethod: 'smart_targeting' as const,
              phase: 'execution' as const,
              selectedTagIds: [1],
              smartTargetingSelectedRawCapacity: 1000,
              smartTargetingScoreClasses: ['A' as const],
              smartTargetingCapacityCalculation: {
                calculation_id: 42,
                campaign_id: 7,
                bundle_id: 3,
                status: 'calculated',
                is_current: true,
                recalculation_required: false,
                selected_score_classes: ['A' as const],
                selected_tag_count: 1,
                usable_unique_audience_count: 1000,
                created_at: '2026-11-30T00:00:00Z',
              },
            },
            content: {
              ...campaignData.content,
              lineNumber: '111',
              text: 'Hello',
              scheduleAt: '2099-01-01T08:00:00.000Z',
            },
            budget: { totalBudget: 100000 },
          };
          data.segment.smartTargetingExactCapacityInputKey =
            getSmartTargetingExactCapacityInputKey(data);
          replaceCampaignData(data, 3);
        }}
      >
        Load valid budget step
      </button>
      <output data-testid='step'>{currentStep}</output>
      <BudgetEditor />
    </>
  );
};

it('keeps budget editing on step three without forcing capacity recalculation', async () => {
  localStorage.clear();
  jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const save = jest
    .spyOn(apiService, 'updateCampaign')
    .mockResolvedValue({ success: true } as any);
  render(
    <CampaignProvider>
      <Setup />
      <CampaignCreationPage />
    </CampaignProvider>
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'Load valid budget step' })
  );
  expect(screen.getByTestId('step').textContent).toBe('3');
  fireEvent.change(screen.getByLabelText('Budget'), {
    target: { value: '100001' },
  });
  expect(screen.getByTestId('step').textContent).toBe('3');
  fireEvent.change(screen.getByLabelText('Budget'), {
    target: { value: '200000' },
  });
  expect(screen.getByTestId('step').textContent).toBe('3');
  expect(save).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Budget').getAttribute('value')).toBe('200000');
  jest.restoreAllMocks();
});
