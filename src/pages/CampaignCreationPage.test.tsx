import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, jest } from '@jest/globals';
import { useCampaign } from '../hooks/useCampaign';
import { apiService } from '../services/api';
import CampaignCreationPage from './CampaignCreationPage';
import type { MockedFunction } from 'jest-mock';
import { createCampaignCreationDraft } from '../utils/campaignCreationDraft';

jest.mock('../hooks/useCampaign');
jest.mock('../components/campaign/content/useLineNumbers', () => ({
  useLineNumbers: () => ({
    lineNumberOptions: ['123', '111'].map(value => ({ value, label: value })),
    isLoading: false,
    error: null,
  }),
}));
jest.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token', user: null }),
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
jest.mock('../hooks/useCampaignValidation', () => ({
  useCampaignValidation: () => ({
    isStepCompleted: () => true,
    isStepAccessible: () => true,
    canProceedToNextStep: () => true,
  }),
}));
jest.mock('../components/campaign/CampaignSegmentStep', () => ({
  __esModule: true,
  default: ({
    onAutoSelectingChange,
    onCapacityRecoveryErrorChange,
  }: {
    onAutoSelectingChange: (pending: boolean) => void;
    onCapacityRecoveryErrorChange: (error: string | null) => void;
  }) => (
    <>
      <button onClick={() => onAutoSelectingChange(true)}>
        Start automatic selection
      </button>
      <button onClick={() => onAutoSelectingChange(false)}>
        Complete automatic selection
      </button>
      <button onClick={() => onCapacityRecoveryErrorChange('FORBIDDEN')}>
        Simulate monitor error
      </button>
      <button onClick={() => onCapacityRecoveryErrorChange(null)}>
        Clear monitor error
      </button>
    </>
  ),
}));
jest.mock('../components/campaign/CampaignContentStep', () => () => null);
jest.mock('../components/campaign/CampaignBudgetStep', () => () => null);
jest.mock('../components/campaign/CampaignPaymentStep', () => () => null);

it('blocks wizard navigation and saving until automatic selection settles', async () => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const next = jest.fn();
  (useCampaign as MockedFunction<typeof useCampaign>).mockReturnValue({
    currentStep: 1,
    campaignData: {
      uuid: 'uuid',
      segment: { platform: 'sms', audienceTargetingMethod: 'standard' },
      content: { lineNumber: '123', text: '' },
      budget: {},
      payment: {},
    },
    nextStep: next,
    goToStep: jest.fn(),
    updateLevel: jest.fn(),
    updateBudget: jest.fn(),
    resetCampaign: jest.fn(),
  } as any);
  const update = jest
    .spyOn(apiService, 'updateCampaign')
    .mockResolvedValue({ success: true } as any);
  render(<CampaignCreationPage />);
  fireEvent.click(
    screen.getByRole('button', { name: 'Start automatic selection' })
  );
  expect(
    (screen.getByRole('button', { name: 'common.next' }) as HTMLButtonElement)
      .disabled
  ).toBe(true);
  expect(
    (
      screen.getByRole('button', {
        name: 'dashboard.title',
      }) as HTMLButtonElement
    ).disabled
  ).toBe(true);
  fireEvent.click(screen.getByRole('button', { name: 'common.next' }));
  expect(update).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
  fireEvent.click(
    screen.getByRole('button', { name: 'Complete automatic selection' })
  );
  fireEvent.click(screen.getByRole('button', { name: 'common.next' }));
  await waitFor(() => expect(next).toHaveBeenCalledTimes(1));
  expect(update).toHaveBeenCalledTimes(1);
  jest.restoreAllMocks();
});

it('keeps a restored uncertain selection locked and returns to its reset controls', () => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const go = jest.fn();
  (useCampaign as MockedFunction<typeof useCampaign>).mockReturnValue({
    currentStep: 3,
    campaignData: {
      uuid: 'uuid',
      segment: {
        platform: 'sms',
        audienceTargetingMethod: 'smart_targeting',
        smartTargetingAutoSelectionState: 'uncertain',
      },
      content: { lineNumber: '123', text: '' },
      budget: {},
      payment: {},
    },
    goToStep: go,
    updateLevel: jest.fn(),
    updateBudget: jest.fn(),
    resetCampaign: jest.fn(),
  } as any);
  render(<CampaignCreationPage />);
  expect(go).toHaveBeenCalledWith(1);
  expect(
    (screen.getByRole('button', { name: 'common.next' }) as HTMLButtonElement)
      .disabled
  ).toBe(true);
  expect(
    (
      screen.getByRole('button', {
        name: 'dashboard.title',
      }) as HTMLButtonElement
    ).disabled
  ).toBe(true);
  jest.restoreAllMocks();
});

it.each([2, 3])(
  'keeps the capacity monitor mounted on restored step %s until the calculation finishes',
  step => {
    const campaign = {
      currentStep: step,
      campaignData: {
        uuid: 'uuid',
        segment: {
          platform: 'sms',
          audienceTargetingMethod: 'smart_targeting',
          smartTargetingCapacityCalculation: { status: 'calculating' },
        },
        content: { lineNumber: '123', text: '' },
        budget: {},
        payment: {},
      },
      goToStep: jest.fn(),
      updateLevel: jest.fn(),
      updateBudget: jest.fn(),
      resetCampaign: jest.fn(),
    } as any;
    (useCampaign as MockedFunction<typeof useCampaign>).mockReturnValue(
      campaign
    );
    const { rerender } = render(<CampaignCreationPage />);

    expect(screen.getByText('Start automatic selection')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toContain(
      'Exact capacity is being calculated'
    );
    expect(
      (screen.getByRole('button', { name: 'common.next' }) as HTMLButtonElement)
        .disabled
    ).toBe(true);

    campaign.campaignData.segment.smartTargetingCapacityCalculation = {
      status: 'calculated',
    };
    rerender(<CampaignCreationPage />);
    expect(screen.queryByText('Start automatic selection')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(
      (screen.getByRole('button', { name: 'common.next' }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
  }
);

it('shows a restored monitor error on a later step and opens its recovery controls', () => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const goToStep = jest.fn();
  (useCampaign as MockedFunction<typeof useCampaign>).mockReturnValue({
    currentStep: 3,
    campaignData: {
      uuid: 'uuid',
      segment: {
        platform: 'sms',
        audienceTargetingMethod: 'standard',
        smartTargetingCapacityCalculation: { status: 'calculating' },
      },
      content: { lineNumber: '123', text: '' },
      budget: {},
      payment: {},
    },
    goToStep,
    updateLevel: jest.fn(),
    updateBudget: jest.fn(),
    resetCampaign: jest.fn(),
  } as any);
  render(<CampaignCreationPage />);
  fireEvent.click(screen.getByText('Simulate monitor error'));
  expect(screen.getByRole('alert')).toBeTruthy();
  expect(screen.queryByRole('status')).toBeNull();
  fireEvent.click(
    screen.getByRole('button', { name: 'Go to Segment to resolve this issue' })
  );
  expect(goToStep).toHaveBeenCalledWith(1);
  fireEvent.click(screen.getByText('Clear monitor error'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('status')).toBeTruthy();
  jest.restoreAllMocks();
});

it('restores legacy all-class pending errors as an explicit class selection', async () => {
  jest.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
  const updateLevel = jest.fn();
  (useCampaign as MockedFunction<typeof useCampaign>).mockReturnValue({
    currentStep: 1,
    campaignData: createCampaignCreationDraft({
      id: 7,
      uuid: 'uuid',
      segment: {
        campaignTitle: 'Campaign',
        platform: 'sms',
        audienceTargetingMethod: 'smart_targeting',
        phase: 'execution',
        bundleId: 3,
        selectedTagIds: [1],
      },
      content: { lineNumber: '111' },
    }),
    nextStep: jest.fn(),
    goToStep: jest.fn(),
    updateLevel,
    updateBudget: jest.fn(),
    resetCampaign: jest.fn(),
  } as any);
  jest.spyOn(apiService, 'updateCampaign').mockResolvedValue({
    success: false,
    message: 'pending',
    error: {
      code: 'SMART_TARGETING_CAPACITY_PENDING',
      details: {
        calculation_id: 42,
        campaign_id: 7,
        bundle_id: 3,
        status: 'calculating',
        is_current: false,
        recalculation_required: false,
        selected_score_classes: [],
        selected_tag_count: 1,
        created_at: '2026-12-05T00:00:00Z',
      },
    },
  });
  render(<CampaignCreationPage />);
  fireEvent.click(screen.getByRole('button', { name: 'common.next' }));
  await waitFor(() =>
    expect(updateLevel).toHaveBeenCalledWith(
      expect.objectContaining({
        smartTargetingScoreClasses: ['A', 'B', 'C'],
        smartTargetingScoreClassesDirty: false,
        smartTargetingCapacityCalculation: expect.objectContaining({
          calculation_id: 42,
        }),
      })
    )
  );
  jest.restoreAllMocks();
});
