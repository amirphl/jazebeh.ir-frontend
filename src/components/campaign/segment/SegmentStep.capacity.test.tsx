import React from 'react';
import { act, render } from '@testing-library/react';
import { beforeEach, expect, it, jest } from '@jest/globals';
import type { MockedFunction } from 'jest-mock';
import type SmartTargetingExactCapacity from './SmartTargetingExactCapacity';
import type { CampaignData, CampaignSegment } from '../../../types/campaign';
import { apiService } from '../../../services/api';
import { useCampaign } from '../../../hooks/useCampaign';
import {
  getSmartTargetingCapacityContextKey,
  getSmartTargetingExactCapacityInputKey,
} from '../../../utils/smartTargetingExecutionCalculation';
import SegmentStep from './SegmentStep';

let mockCapacityProps: React.ComponentProps<typeof SmartTargetingExactCapacity>;
jest.mock('../../../hooks/useCampaign');
jest.mock('../../../services/api');
jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token', user: null }),
}));
jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));
jest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({ showError: () => undefined }),
}));
jest.mock('../../../hooks/useMediaUpload', () => ({
  useMediaUpload: () => ({ uploadMedia: () => undefined, isUploading: false }),
}));
jest.mock('../../../hooks/useCampaignValidation', () => ({
  useCampaignValidation: () => ({ isStepCompleted: () => true }),
}));
jest.mock('./useAudienceSpec', () => ({
  useAudienceSpec: () => ({ spec: null, loading: false, error: null }),
}));
jest.mock('./useSmartTargetingTestSamplingSync', () => ({
  useSmartTargetingTestSamplingSync: () => undefined,
}));
jest.mock('../content/useLineNumbers', () => ({
  useLineNumbers: () => ({
    lineNumberOptions: [{ value: '111' }, { value: '222' }],
    isLoading: false,
    error: null,
  }),
}));
jest.mock('../content/BundleInfoCard', () => () => null);
jest.mock('../content/LineNumberCard', () => () => null);
jest.mock('./SmartTargetingTagsTable', () => () => null);
jest.mock(
  './SmartTargetingExactCapacity',
  () => (props: React.ComponentProps<typeof SmartTargetingExactCapacity>) => {
    mockCapacityProps = props;
    return null;
  }
);

const useCampaignMock = useCampaign as MockedFunction<typeof useCampaign>;
const save = apiService.updateCampaign as MockedFunction<
  typeof apiService.updateCampaign
>;
const result = {
  calculation_id: 42,
  campaign_id: 7,
  bundle_id: 3,
  status: 'calculated',
  is_current: true,
  recalculation_required: false,
  selected_score_classes: ['A', 'B', 'C'],
  selected_tag_count: 1,
  usable_unique_audience_count: 800,
  created_at: '2026-11-30T00:00:00Z',
} as const;
beforeEach(() => {
  jest.resetAllMocks();
  (
    apiService.listLatestSegmentPriceFactors as MockedFunction<
      typeof apiService.listLatestSegmentPriceFactors
    >
  ).mockResolvedValue({ success: true, data: { items: [] } } as any);
});

async function setup() {
  const context = {
    campaignData: {
      uuid: 'uuid',
      segment: {
        campaignTitle: 'Campaign',
        level1: '',
        level2s: [],
        level3s: [],
        bundleId: 3,
        platform: 'sms',
        phase: 'execution',
        audienceTargetingMethod: 'smart_targeting',
        selectedTagIds: [1],
        smartTargetingScoreClasses: ['A', 'B', 'C'],
        smartTargetingSelectedRawCapacity: 1000,
        job: '-',
        jobCategory: '-',
      },
      content: {
        lineNumber: '111',
        insertLink: false,
        text: '',
        link: '',
        shortLinkDomain: null,
      },
      budget: { totalBudget: 100000 },
      payment: {},
    } as CampaignData,
    updateLevel: jest.fn((_changes: Partial<CampaignSegment>) => undefined),
    updateContent: jest.fn(),
    replaceCampaignData: jest.fn(),
    resetCampaign: jest.fn(),
    ensureCampaignCreated: jest.fn(),
    isCampaignCreationPending: false,
  };
  useCampaignMock.mockReturnValue(context as any);
  let view!: ReturnType<typeof render>;
  view = render(<SegmentStep />);
  await act(async () => {
    await (
      apiService.listLatestSegmentPriceFactors as MockedFunction<
        typeof apiService.listLatestSegmentPriceFactors
      >
    ).mock.results[0].value;
  });
  return { context, ...view };
}

it('omits an unset budget when creating or saving a campaign for capacity', async () => {
  save.mockResolvedValue({ success: true } as any);
  const { context, rerender } = await setup();
  context.campaignData = {
    ...context.campaignData,
    budget: { totalBudget: 0 },
  };
  rerender(<SegmentStep />);
  await act(async () => {
    await mockCapacityProps.ensureCampaignCreated!();
  });
  expect(save.mock.calls[0][1]).not.toHaveProperty('budget');

  context.campaignData = { ...context.campaignData, uuid: '' };
  context.ensureCampaignCreated.mockImplementation(async create =>
    (create as () => Promise<unknown>)()
  );
  const createCampaign = apiService.createCampaign as MockedFunction<
    typeof apiService.createCampaign
  >;
  createCampaign.mockResolvedValue({
    success: true,
    data: { uuid: 'new', id: 1 },
  } as any);
  rerender(<SegmentStep />);
  await act(async () => {
    await mockCapacityProps.ensureCampaignCreated!();
  });
  expect(createCampaign).toHaveBeenCalled();
  expect(createCampaign.mock.calls[0][0]).not.toHaveProperty('budget');
});

it('saves the current sender and budget before every recalculation and rejects responses for earlier inputs', async () => {
  save.mockResolvedValue({ success: true } as any);
  const { context, rerender } = await setup();
  await act(async () => {
    expect((await mockCapacityProps.ensureCampaignCreated!()).success).toBe(
      true
    );
  });
  const oldKey = mockCapacityProps.inputKey;
  context.campaignData = {
    ...context.campaignData,
    content: { ...context.campaignData.content, lineNumber: '222' },
    budget: { totalBudget: 200000 },
  };
  rerender(<SegmentStep />);
  await act(async () => {
    expect((await mockCapacityProps.ensureCampaignCreated!()).success).toBe(
      true
    );
  });
  expect(save).toHaveBeenCalledTimes(2);
  expect(save.mock.calls[1][1]).toMatchObject({
    line_number: '222',
    budget: 200000,
    selected_tag_ids: [1],
  });
  act(() =>
    mockCapacityProps.onCalculationChange(result as any, 'lookup', oldKey)
  );
  expect(context.updateLevel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      smartTargetingCapacityCalculation: expect.objectContaining({
        status: 'recalculation_required',
      }),
    }),
    'uuid'
  );
  expect(
    context.updateLevel.mock.calls[context.updateLevel.mock.calls.length - 1][0]
  ).not.toHaveProperty('smartTargetingExactCapacityInputKey');
  act(() =>
    mockCapacityProps.onCalculationChange(
      result as any,
      'start',
      mockCapacityProps.inputKey
    )
  );
  expect(context.updateLevel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      smartTargetingExactCapacityRequired: false,
      smartTargetingCapacityCalculation: expect.objectContaining({
        status: 'calculated',
      }),
    }),
    'uuid'
  );
});

it('does not certify a backend result for inputs that failed to save', async () => {
  save.mockResolvedValue({
    success: false,
    error: { code: 'NETWORK_ERROR' },
  } as any);
  const { context } = await setup();
  await act(async () => {
    expect((await mockCapacityProps.ensureCampaignCreated!()).success).toBe(
      false
    );
  });
  act(() =>
    mockCapacityProps.onCalculationChange(
      result as any,
      'lookup',
      getSmartTargetingCapacityContextKey(context.campaignData)
    )
  );
  expect(context.updateLevel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      smartTargetingCapacityCalculation: expect.objectContaining({
        status: 'recalculation_required',
      }),
    }),
    'uuid'
  );
});

it('accepts a completed calculation after saved provenance arrives from another step', async () => {
  const { context, rerender } = await setup();
  const key = getSmartTargetingCapacityContextKey(context.campaignData);
  context.campaignData = {
    ...context.campaignData,
    segment: {
      ...context.campaignData.segment,
      smartTargetingCapacitySavedInputs: {
        campaignUuid: 'uuid',
        contextKey: key,
      },
    },
  };
  rerender(<SegmentStep />);
  expect(mockCapacityProps.inputsArePersisted).toBe(true);
  act(() => mockCapacityProps.onCalculationChange(result as any, 'poll', key));
  expect(context.updateLevel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      smartTargetingExactCapacityRequired: false,
      smartTargetingCapacityCalculation: expect.objectContaining({
        status: 'calculated',
      }),
    }),
    'uuid'
  );
});

it('retains saved inputs across a step remount while capacity is still running', async () => {
  save.mockResolvedValue({ success: true } as any);
  const { context, unmount } = await setup();
  await act(async () => {
    await mockCapacityProps.ensureCampaignCreated!();
  });
  const saved = context.updateLevel.mock.calls.find(
    ([changes]) => changes.smartTargetingCapacitySavedInputs
  )![0];
  context.campaignData = {
    ...context.campaignData,
    segment: { ...context.campaignData.segment, ...saved },
  };
  const key = mockCapacityProps.inputKey;
  act(() =>
    mockCapacityProps.onCalculationChange(
      { ...result, status: 'calculating' } as any,
      'start',
      key
    )
  );
  const active =
    context.updateLevel.mock.calls[
      context.updateLevel.mock.calls.length - 1
    ][0];
  context.campaignData = {
    ...context.campaignData,
    segment: { ...context.campaignData.segment, ...active },
  };
  unmount();
  render(<SegmentStep />);
  await act(async () => {
    const calls = (
      apiService.listLatestSegmentPriceFactors as MockedFunction<
        typeof apiService.listLatestSegmentPriceFactors
      >
    ).mock.results;
    await calls[calls.length - 1].value;
  });
  expect(mockCapacityProps.inputKey).toBe(key);
  expect(mockCapacityProps.inputsArePersisted).toBe(true);
  act(() => mockCapacityProps.onCalculationChange(result as any, 'poll', key));
  expect(context.updateLevel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      smartTargetingCapacityCalculation: expect.objectContaining({
        status: 'calculated',
      }),
      smartTargetingExactCapacityRequired: false,
    }),
    'uuid'
  );
});

it('certifies a legacy all-class result against explicit local classes without changing its input key', async () => {
  const { context, rerender } = await setup();
  const key = getSmartTargetingCapacityContextKey(context.campaignData);
  context.campaignData.segment.smartTargetingCapacitySavedInputs = {
    campaignUuid: 'uuid',
    contextKey: key,
  };
  rerender(<SegmentStep />);
  act(() =>
    mockCapacityProps.onCalculationChange(
      { ...result, selected_score_classes: [] } as any,
      'poll',
      key
    )
  );
  expect(context.updateLevel).toHaveBeenLastCalledWith(
    expect.objectContaining({
      smartTargetingExactCapacityRequired: false,
      smartTargetingExactCapacityInputKey:
        getSmartTargetingExactCapacityInputKey(context.campaignData),
    }),
    'uuid'
  );
});
