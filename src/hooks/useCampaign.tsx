import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
  useEffect,
  useRef,
} from 'react';
import {
  CampaignSegment,
  CampaignContent,
  CampaignBudget,
  CampaignPayment,
  CampaignData,
  AudienceTargetingMethod,
  AudienceGrade,
  CampaignPlatform,
  CreateSMSCampaignResponse,
} from '../types/campaign';
import type { ApiResponse } from '../services/api';
import { registerCampaignClearFunction } from './useAuth';
import {
  CAMPAIGN_CREATION_DATA_KEY,
  CAMPAIGN_CREATION_STEP_KEY,
  loadCampaignCreationDraft,
  removeLegacyLevelSelection,
} from '../utils/campaignCreationDraft';
import { normalizeLinkPlaceholder } from '../utils/campaignUtils';
import { useCampaignValidation } from './useCampaignValidation';
import {
  normalizeSmartTargetingCapacityCalculation,
  isSmartTargetingCapacityActive,
} from '../utils/smartTargetingCapacity';
import {
  DEFAULT_SMART_TARGETING_TEST_SAMPLE_SIZE,
  getSmartTargetingTestPreviewInputKey,
} from '../utils/smartTargetingTestPreview';
import {
  getSmartTargetingExactCapacityInputKey,
  getSmartTargetingCapacityContextKey,
  getSmartTargetingExecutionCalculationInputKey,
  normalizeSmartTargetingExecutionCalculation,
} from '../utils/smartTargetingExecutionCalculation';

interface CampaignContextType {
  currentStep: number;
  campaignData: CampaignData;
  error: string | null;

  // Navigation
  nextStep: () => void;
  previousStep: () => void;
  goToStep: (step: number) => void;

  // Data management
  updateLevel: (
    data: Partial<CampaignSegment>,
    expectedCampaignUuid?: string
  ) => void;
  updateContent: (data: Partial<CampaignContent>) => void;
  updateBudget: (data: Partial<CampaignBudget>) => void;
  updatePayment: (data: Partial<CampaignPayment>) => void;
  replaceCampaignData: (data: CampaignData, step?: number) => void;

  // UUID management
  setCampaignId: (id: number | undefined) => void;
  setCampaignUuid: (uuid: string) => void;
  ensureCampaignCreated: (
    create: () => Promise<ApiResponse<CreateSMSCampaignResponse>>
  ) => Promise<ApiResponse<CreateSMSCampaignResponse>>;
  isCampaignCreationPending: boolean;

  // Storage management
  saveCampaignData: () => void;
  clearCampaignData: () => void;
  clearAllCampaignData: () => void;

  // Campaign status
  hasExistingCampaign: boolean;
  getCampaignProgress: () => {
    completedSteps: number;
    totalSteps: number;
    progress: number;
  };

  // Reset
  resetCampaign: () => void;
}

const CampaignContext = createContext<CampaignContextType | undefined>(
  undefined
);

export const useCampaign = () => {
  const context = useContext(CampaignContext);
  if (!context) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return context;
};

interface CampaignProviderProps {
  children: ReactNode;
}

type StoredCampaignData = Partial<CampaignData> & {
  level?: Partial<CampaignSegment>;
};

const isAudienceTargetingMethod = (
  value: unknown
): value is AudienceTargetingMethod =>
  value === 'standard' || value === 'smart_targeting' || value === 'excel';

const normalizeSelectedTagIds = (value: unknown): number[] => {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value
        .map(item => Number(item))
        .filter(item => Number.isInteger(item) && item > 0)
    )
  );
};

const normalizeStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string => typeof item === 'string' && item.trim().length > 0
  );
};

const normalizeAudienceGrades = (value: unknown): AudienceGrade[] => {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(
      value.filter(
        (item): item is AudienceGrade =>
          item === 'A' || item === 'B' || item === 'C'
      )
    )
  );
};

const isCampaignPlatform = (value: unknown): value is CampaignPlatform =>
  value === 'sms' ||
  value === 'rubika' ||
  value === 'bale' ||
  value === 'splus';

const normalizeAudienceTargetingMethod = (
  storedSegment: Partial<CampaignSegment>
): AudienceTargetingMethod => {
  if (isAudienceTargetingMethod(storedSegment.audienceTargetingMethod)) {
    return storedSegment.audienceTargetingMethod;
  }

  if (normalizeSelectedTagIds(storedSegment.selectedTagIds).length > 0) {
    return 'smart_targeting';
  }

  return storedSegment.targetAudienceExcelFileUuid != null
    ? 'excel'
    : 'standard';
};

const createDefaultCampaignData = (): CampaignData => ({
  id: undefined,
  uuid: '',
  segment: {
    campaignTitle: '',
    level1: '',
    level2s: [],
    level3s: [],
    targetAudienceExcelFileUuid: null,
    platform: 'sms',
    tags: [],
    audienceTargetingMethod: 'standard',
    selectedTagIds: [],
    smartTargetingSelectedRawCapacity: 0,
    smartTargetingSelectionDirty: false,
    smartTargetingScoreClasses: ['A', 'B', 'C'],
    smartTargetingScoreClassesDirty: false,
    smartTargetingTestSamplingInputsDirty: false,
    smartTargetingCapacityCalculation: null,
    smartTargetingExactCapacityInputKey: null,
    smartTargetingCapacitySavedInputs: null,
    smartTargetingAutoSelectionState: null,
    smartTargetingExactCapacityForceFreshCalculation: false,
    smartTargetingExactCapacityInvalidatedCalculationId: null,
    smartTargetingExactCapacityFreshCalculationId: null,
    smartTargetingExecutionReservation: null,
    smartTargetingExactCapacityRequired: false,
    smartTargetingSortBy: '',
    smartTargetingSortDirection: 'desc',
    smartTargetingSelectionOrderPending: false,
    sampleSizePerTag: DEFAULT_SMART_TARGETING_TEST_SAMPLE_SIZE,
    smartTargetingTestPreview: null,
    smartTargetingTestPreviewInputKey: null,
    smartTargetingTestPreviewStale: false,
    capacityTooLow: false,
    capacity: undefined,
    audienceGrades: [],
    sex: '',
    city: [],
    jobCategory: '-',
    job: '-',
    bundleId: null,
    phase: 'execution',
  },
  content: {
    insertLink: false,
    link: '',
    text: '',
    scheduleAt: undefined,
    shortLinkDomain: null,
    lineNumber: '',
    platformSettingsId: null,
    mediaUuid: null,
  },
  budget: {
    totalBudget: 0,
    estimatedMessages: undefined,
  },
  payment: {},
});

const normalizeStoredCampaignData = (value: unknown): CampaignData => {
  const defaults = createDefaultCampaignData();
  const data =
    value && typeof value === 'object'
      ? (value as StoredCampaignData)
      : ({} as StoredCampaignData);
  const segmentValue = data.segment ?? data.level;
  const storedSegment =
    segmentValue &&
    typeof segmentValue === 'object' &&
    !Array.isArray(segmentValue)
      ? segmentValue
      : {};
  const normalizedSelectedTagIds = normalizeSelectedTagIds(
    storedSegment.selectedTagIds
  );
  const contentValue =
    data.content &&
    typeof data.content === 'object' &&
    !Array.isArray(data.content)
      ? data.content
      : {};
  const { mediaAttachment: _mediaAttachment, ...storedContent } =
    contentValue as Partial<CampaignContent> & {
      mediaAttachment?: unknown;
    };
  const storedBudget: Partial<CampaignBudget> =
    data.budget &&
    typeof data.budget === 'object' &&
    !Array.isArray(data.budget)
      ? data.budget
      : {};

  return {
    id:
      typeof data.id === 'number' && Number.isInteger(data.id) && data.id > 0
        ? data.id
        : defaults.id,
    uuid: typeof data.uuid === 'string' ? data.uuid.trim() : defaults.uuid,
    segment: {
      campaignTitle:
        typeof storedSegment.campaignTitle === 'string'
          ? storedSegment.campaignTitle
          : defaults.segment.campaignTitle,
      level1:
        typeof storedSegment.level1 === 'string'
          ? storedSegment.level1
          : defaults.segment.level1,
      level2s: normalizeStringArray(storedSegment.level2s),
      level3s: normalizeStringArray(storedSegment.level3s),
      targetAudienceExcelFileUuid:
        typeof storedSegment.targetAudienceExcelFileUuid === 'string'
          ? storedSegment.targetAudienceExcelFileUuid
          : null,
      platform: isCampaignPlatform(storedSegment.platform)
        ? storedSegment.platform
        : defaults.segment.platform,
      tags: normalizeStringArray(storedSegment.tags),
      audienceTargetingMethod: normalizeAudienceTargetingMethod(storedSegment),
      selectedTagIds: normalizedSelectedTagIds,
      smartTargetingSelectedRawCapacity:
        typeof storedSegment.smartTargetingSelectedRawCapacity === 'number' &&
        Number.isFinite(storedSegment.smartTargetingSelectedRawCapacity)
          ? Math.max(0, storedSegment.smartTargetingSelectedRawCapacity)
          : defaults.segment.smartTargetingSelectedRawCapacity,
      smartTargetingSelectionDirty:
        typeof storedSegment.smartTargetingSelectionDirty === 'boolean'
          ? storedSegment.smartTargetingSelectionDirty
          : normalizedSelectedTagIds.length > 0,
      smartTargetingScoreClasses: (() => {
        const grades = normalizeAudienceGrades(
          storedSegment.smartTargetingScoreClasses
        );
        return grades.length ||
          storedSegment.smartTargetingScoreClassesDirty === true
          ? grades
          : ['A', 'B', 'C'];
      })(),
      smartTargetingScoreClassesDirty:
        typeof storedSegment.smartTargetingScoreClassesDirty === 'boolean'
          ? storedSegment.smartTargetingScoreClassesDirty
          : false,
      smartTargetingTestSamplingInputsDirty:
        storedSegment.smartTargetingTestSamplingInputsDirty === true,
      smartTargetingCapacityCalculation:
        normalizeSmartTargetingCapacityCalculation(
          storedSegment.smartTargetingCapacityCalculation
        ),
      smartTargetingExactCapacityInputKey:
        typeof storedSegment.smartTargetingExactCapacityInputKey === 'string'
          ? storedSegment.smartTargetingExactCapacityInputKey
          : null,
      smartTargetingCapacitySavedInputs:
        storedSegment.smartTargetingCapacitySavedInputs &&
        typeof storedSegment.smartTargetingCapacitySavedInputs.campaignUuid ===
          'string' &&
        typeof storedSegment.smartTargetingCapacitySavedInputs.contextKey ===
          'string'
          ? {
              campaignUuid:
                storedSegment.smartTargetingCapacitySavedInputs.campaignUuid,
              contextKey:
                storedSegment.smartTargetingCapacitySavedInputs.contextKey,
            }
          : null,
      smartTargetingAutoSelectionState:
        storedSegment.smartTargetingAutoSelectionState === 'pending' ||
        storedSegment.smartTargetingAutoSelectionState === 'uncertain'
          ? 'uncertain'
          : null,
      smartTargetingExactCapacityForceFreshCalculation:
        storedSegment.smartTargetingExactCapacityForceFreshCalculation === true,
      smartTargetingExactCapacityInvalidatedCalculationId:
        typeof storedSegment.smartTargetingExactCapacityInvalidatedCalculationId ===
          'number' &&
        Number.isSafeInteger(
          storedSegment.smartTargetingExactCapacityInvalidatedCalculationId
        ) &&
        storedSegment.smartTargetingExactCapacityInvalidatedCalculationId > 0
          ? storedSegment.smartTargetingExactCapacityInvalidatedCalculationId
          : null,
      smartTargetingExactCapacityFreshCalculationId:
        typeof storedSegment.smartTargetingExactCapacityFreshCalculationId ===
          'number' &&
        Number.isSafeInteger(
          storedSegment.smartTargetingExactCapacityFreshCalculationId
        ) &&
        storedSegment.smartTargetingExactCapacityFreshCalculationId > 0
          ? storedSegment.smartTargetingExactCapacityFreshCalculationId
          : null,
      smartTargetingExecutionReservation: (() => {
        const reservation = storedSegment.smartTargetingExecutionReservation;
        if (
          reservation &&
          typeof reservation === 'object' &&
          !Array.isArray(reservation)
        ) {
          const candidate = reservation as unknown as Record<string, unknown>;
          const calculation = normalizeSmartTargetingExecutionCalculation(
            candidate.calculation
          );
          const phase = candidate.phase;
          const inputKey = candidate.input_key;
          if (
            typeof inputKey === 'string' &&
            [
              'idle',
              'saving',
              'requesting',
              'polling',
              'ready',
              'committing',
              'failed',
            ].includes(String(phase))
          ) {
            return {
              phase: phase as any,
              input_key: inputKey,
              calculation,
              error_code:
                typeof candidate.error_code === 'string'
                  ? candidate.error_code
                  : null,
              error_message:
                typeof candidate.error_message === 'string'
                  ? candidate.error_message
                  : null,
            };
          }
        }
        const legacy = storedSegment as Record<string, unknown>;
        const calculation = normalizeSmartTargetingExecutionCalculation(
          legacy.smartTargetingExecutionCalculation
        );
        const inputKey = legacy.smartTargetingExecutionCalculationInputKey;
        if (!calculation || typeof inputKey !== 'string') return null;
        return {
          phase:
            calculation.status === 'failed'
              ? 'failed'
              : calculation.status === 'ready'
                ? 'ready'
                : legacy.smartTargetingExecutionFinalizationPending === true
                  ? 'polling'
                  : 'idle',
          input_key: inputKey,
          calculation,
          error_code: calculation.error_code,
          error_message: calculation.error_message,
        };
      })(),
      smartTargetingExactCapacityRequired:
        storedSegment.smartTargetingExactCapacityRequired === true,
      smartTargetingSortBy:
        storedSegment.smartTargetingSortBy === 'tag_capacity' ||
        storedSegment.smartTargetingSortBy === 'bundle_persona_fit_score' ||
        storedSegment.smartTargetingSortBy === 'test_phase_avg_ctr' ||
        storedSegment.smartTargetingSortBy === 'overall_avg_ctr' ||
        storedSegment.smartTargetingSortBy === 'test_phase_avg_atr' ||
        storedSegment.smartTargetingSortBy === 'overall_avg_atr'
          ? storedSegment.smartTargetingSortBy
          : '',
      smartTargetingSortDirection:
        storedSegment.smartTargetingSortDirection === 'asc' ? 'asc' : 'desc',
      smartTargetingSelectionOrderPending: false,
      sampleSizePerTag:
        typeof storedSegment.sampleSizePerTag === 'number' &&
        Number.isSafeInteger(storedSegment.sampleSizePerTag) &&
        storedSegment.sampleSizePerTag > 0
          ? storedSegment.sampleSizePerTag
          : defaults.segment.sampleSizePerTag,
      // Availability previews are intentionally session-only estimates. A
      // page reload must require a fresh backend check.
      smartTargetingTestPreview: null,
      smartTargetingTestPreviewInputKey: null,
      smartTargetingTestPreviewStale: false,
      capacityTooLow:
        typeof storedSegment.capacityTooLow === 'boolean'
          ? storedSegment.capacityTooLow
          : defaults.segment.capacityTooLow,
      capacity:
        typeof storedSegment.capacity === 'number' &&
        Number.isFinite(storedSegment.capacity)
          ? Math.max(0, storedSegment.capacity)
          : defaults.segment.capacity,
      audienceGrades: normalizeAudienceGrades(storedSegment.audienceGrades),
      sex:
        typeof storedSegment.sex === 'string'
          ? storedSegment.sex
          : defaults.segment.sex,
      city: normalizeStringArray(storedSegment.city),
      jobCategory:
        typeof storedSegment.jobCategory === 'string'
          ? storedSegment.jobCategory
          : defaults.segment.jobCategory,
      job:
        typeof storedSegment.job === 'string'
          ? storedSegment.job
          : defaults.segment.job,
      bundleId:
        typeof storedSegment.bundleId === 'number' &&
        Number.isInteger(storedSegment.bundleId) &&
        storedSegment.bundleId > 0
          ? storedSegment.bundleId
          : defaults.segment.bundleId,
      phase:
        storedSegment.phase === 'test' || storedSegment.phase === 'execution'
          ? storedSegment.phase
          : defaults.segment.phase,
    },
    content: {
      insertLink:
        typeof storedContent.insertLink === 'boolean'
          ? storedContent.insertLink
          : defaults.content.insertLink,
      link:
        typeof storedContent.link === 'string'
          ? storedContent.link
          : defaults.content.link,
      text:
        typeof storedContent.text === 'string'
          ? normalizeLinkPlaceholder(storedContent.text)
          : defaults.content.text,
      scheduleAt:
        typeof storedContent.scheduleAt === 'string' &&
        storedContent.scheduleAt.trim()
          ? storedContent.scheduleAt
          : defaults.content.scheduleAt,
      shortLinkDomain:
        typeof storedContent.shortLinkDomain === 'string' &&
        storedContent.shortLinkDomain.trim()
          ? storedContent.shortLinkDomain.trim()
          : null,
      lineNumber:
        typeof storedContent.lineNumber === 'string'
          ? storedContent.lineNumber
          : defaults.content.lineNumber,
      platformSettingsId:
        typeof storedContent.platformSettingsId === 'number' &&
        Number.isInteger(storedContent.platformSettingsId) &&
        storedContent.platformSettingsId > 0
          ? storedContent.platformSettingsId
          : null,
      mediaUuid:
        typeof storedContent.mediaUuid === 'string' &&
        storedContent.mediaUuid.trim()
          ? storedContent.mediaUuid
          : null,
    },
    budget: {
      totalBudget:
        normalizeAudienceTargetingMethod(storedSegment) === 'smart_targeting' &&
        storedSegment.phase === 'test'
          ? 0
          : typeof storedBudget.totalBudget === 'number' &&
              Number.isFinite(storedBudget.totalBudget)
            ? Math.max(0, storedBudget.totalBudget)
            : defaults.budget.totalBudget,
      estimatedMessages: undefined,
    },
    payment: {
      hasEnoughBalance: undefined,
      finalCost: undefined,
      total: undefined,
    },
  };
};

const getStoredCampaignData = (data: CampaignData): CampaignData => ({
  ...data,
  segment: {
    ...data.segment,
    smartTargetingTestPreview: null,
    smartTargetingTestPreviewInputKey: null,
    smartTargetingTestPreviewStale: false,
  },
  budget: {
    totalBudget:
      data.segment.audienceTargetingMethod === 'smart_targeting' &&
      data.segment.phase === 'test'
        ? 0
        : data.budget.totalBudget,
    estimatedMessages: undefined,
  },
  payment: {},
});

const normalizeStoredStep = (value: string | null): number => {
  const parsed = value === null ? 1 : Number(value);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 4 ? parsed : 1;
};

const invalidateDerivedCampaignState = (
  data: CampaignData
): Pick<CampaignData, 'budget' | 'payment'> => ({
  budget: {
    ...data.budget,
    estimatedMessages: undefined,
  },
  payment: {
    ...data.payment,
    hasEnoughBalance: undefined,
    finalCost: undefined,
    total: undefined,
  },
});

const invalidateExecutionReservationIfInputsChanged = (
  previous: CampaignData,
  next: CampaignData
): CampaignData => {
  const executionInputKey =
    previous.segment.smartTargetingExecutionReservation?.input_key;
  const exactInputKey = previous.segment.smartTargetingExactCapacityInputKey;
  const nextInputKey = getSmartTargetingExecutionCalculationInputKey(next);
  const executionChanged = Boolean(
    executionInputKey && executionInputKey !== nextInputKey
  );
  const exactChanged = Boolean(
    exactInputKey &&
    exactInputKey !== getSmartTargetingExactCapacityInputKey(next)
  );
  const savedInputs = next.segment.smartTargetingCapacitySavedInputs;
  const savedInputsChanged = Boolean(
    savedInputs &&
    (savedInputs.campaignUuid !== next.uuid ||
      savedInputs.contextKey !== getSmartTargetingCapacityContextKey(next))
  );
  const capacityInputsChanged = exactChanged || savedInputsChanged;
  if (!executionChanged && !capacityInputsChanged) return next;

  return {
    ...next,
    segment: {
      ...next.segment,
      smartTargetingExecutionReservation: executionChanged
        ? null
        : next.segment.smartTargetingExecutionReservation,
      smartTargetingCapacitySavedInputs: savedInputsChanged
        ? null
        : savedInputs,
      smartTargetingCapacityCalculation:
        capacityInputsChanged &&
        !isSmartTargetingCapacityActive(
          next.segment.smartTargetingCapacityCalculation
        )
          ? null
          : next.segment.smartTargetingCapacityCalculation,
      smartTargetingExactCapacityInputKey: capacityInputsChanged
        ? null
        : next.segment.smartTargetingExactCapacityInputKey,
      smartTargetingExactCapacityForceFreshCalculation: capacityInputsChanged,
      smartTargetingExactCapacityInvalidatedCalculationId: capacityInputsChanged
        ? (previous.segment.smartTargetingCapacityCalculation?.calculation_id ??
          null)
        : next.segment.smartTargetingExactCapacityInvalidatedCalculationId,
      smartTargetingExactCapacityFreshCalculationId: capacityInputsChanged
        ? null
        : next.segment.smartTargetingExactCapacityFreshCalculationId,
      smartTargetingExactCapacityRequired: true,
    },
  };
};

export const CampaignProvider: React.FC<CampaignProviderProps> = ({
  children,
}) => {
  // Initialize state from localStorage or defaults
  const [initialDraft] = useState(() => {
    const storedDraft = loadCampaignCreationDraft();
    let step = 1;
    try {
      step = normalizeStoredStep(
        localStorage.getItem(CAMPAIGN_CREATION_STEP_KEY)
      );
    } catch (error) {
      console.warn('Failed to read campaign step:', error);
    }
    return {
      data: storedDraft
        ? normalizeStoredCampaignData(storedDraft)
        : createDefaultCampaignData(),
      step,
    };
  });
  const [currentStep, setCurrentStep] = useState<number>(initialDraft.step);
  const [campaignData, setCampaignData] = useState<CampaignData>(
    initialDraft.data
  );

  const [error, setError] = useState<string | null>(null);
  const [isCampaignCreationPending, setIsCampaignCreationPending] =
    useState(false);
  const skipNextCampaignPersistenceRef = useRef(false);
  const skipNextStepPersistenceRef = useRef(false);
  const currentStepRef = useRef(currentStep);
  const campaignDataRef = useRef(campaignData);
  const campaignCreationPromiseRef = useRef<Promise<
    ApiResponse<CreateSMSCampaignResponse>
  > | null>(null);
  const campaignGenerationRef = useRef(0);
  currentStepRef.current = currentStep;
  campaignDataRef.current = campaignData;

  // Auto-save campaign data to localStorage whenever it changes
  useEffect(() => {
    if (skipNextCampaignPersistenceRef.current) {
      skipNextCampaignPersistenceRef.current = false;
      return;
    }
    try {
      localStorage.setItem(
        CAMPAIGN_CREATION_DATA_KEY,
        JSON.stringify(getStoredCampaignData(campaignData))
      );
    } catch (error) {
      console.warn('Failed to persist campaign data:', error);
    }
  }, [campaignData]);

  // Auto-save current step to localStorage whenever it changes
  useEffect(() => {
    if (skipNextStepPersistenceRef.current) {
      skipNextStepPersistenceRef.current = false;
      return;
    }
    try {
      localStorage.setItem(CAMPAIGN_CREATION_STEP_KEY, currentStep.toString());
    } catch (error) {
      console.warn('Failed to persist campaign step:', error);
    }
  }, [currentStep]);

  const nextStep = useCallback(() => {
    if (currentStep < 4) {
      const newStep = currentStep + 1;
      setCurrentStep(newStep);
    }
  }, [currentStep]);

  const previousStep = useCallback(() => {
    if (currentStep > 1) {
      const newStep = currentStep - 1;
      setCurrentStep(newStep);
    }
  }, [currentStep]);

  const goToStep = useCallback((step: number) => {
    if (step >= 1 && step <= 4) {
      setCurrentStep(step);
    }
  }, []);

  const updateLevel = useCallback(
    (data: Partial<CampaignSegment>, expectedCampaignUuid?: string) => {
      setCampaignData(prev => {
        if (
          expectedCampaignUuid !== undefined &&
          prev.uuid !== expectedCampaignUuid
        )
          return prev;
        // Order synchronization is UI bookkeeping, not a targeting edit.
        // Evaluate against the queued state so a selection and its sync result
        // dispatched in the same render are applied in the correct order.
        if (
          Object.keys(data).length === 1 &&
          typeof data.smartTargetingSelectionOrderPending === 'boolean'
        ) {
          if (
            prev.segment.smartTargetingSelectionOrderPending ===
            data.smartTargetingSelectionOrderPending
          )
            return prev;
          return {
            ...prev,
            segment: {
              ...prev.segment,
              smartTargetingSelectionOrderPending:
                data.smartTargetingSelectionOrderPending,
            },
          };
        }
        // A restored Smart Targeting job is monitored in other modes only to
        // release its lock; its status does not affect their budget or payment.
        if (
          prev.segment.audienceTargetingMethod !== 'smart_targeting' &&
          Object.keys(data).length === 1 &&
          Object.prototype.hasOwnProperty.call(
            data,
            'smartTargetingCapacityCalculation'
          )
        ) {
          return { ...prev, segment: { ...prev.segment, ...data } };
        }
        const derivedState = invalidateDerivedCampaignState(prev);
        const nextSegment: CampaignSegment = {
          ...prev.segment,
          ...data,
        };
        const explicitlySettingPreview = Object.prototype.hasOwnProperty.call(
          data,
          'smartTargetingTestPreview'
        );
        const isEnteringSmartTargetingTest =
          nextSegment.audienceTargetingMethod === 'smart_targeting' &&
          nextSegment.phase === 'test' &&
          (prev.segment.audienceTargetingMethod !== 'smart_targeting' ||
            prev.segment.phase !== 'test');
        const previewInputsChanged =
          getSmartTargetingTestPreviewInputKey(prev.uuid, prev.segment) !==
          getSmartTargetingTestPreviewInputKey(prev.uuid, nextSegment);
        const shouldInvalidateTestPreview =
          !explicitlySettingPreview &&
          previewInputsChanged &&
          (prev.segment.smartTargetingTestPreview !== null ||
            prev.segment.smartTargetingTestPreviewInputKey !== null);

        if (shouldInvalidateTestPreview) {
          nextSegment.smartTargetingTestPreview = null;
          nextSegment.smartTargetingTestPreviewInputKey = null;
          nextSegment.smartTargetingTestPreviewStale = true;
          derivedState.budget.totalBudget = 0;
        }
        if (isEnteringSmartTargetingTest && !explicitlySettingPreview) {
          nextSegment.smartTargetingTestPreview = null;
          nextSegment.smartTargetingTestPreviewInputKey = null;
          derivedState.budget.totalBudget = 0;
        }
        const updatedData = {
          ...prev,
          segment: nextSegment,
          ...derivedState,
        };
        return invalidateExecutionReservationIfInputsChanged(prev, updatedData);
      });
    },
    []
  );

  const updateContent = useCallback((data: Partial<CampaignContent>) => {
    setCampaignData(prev => {
      const derivedState = invalidateDerivedCampaignState(prev);
      const shouldInvalidateTestPreview =
        prev.segment.audienceTargetingMethod === 'smart_targeting' &&
        prev.segment.phase === 'test' &&
        (prev.segment.smartTargetingTestPreview !== null ||
          prev.segment.smartTargetingTestPreviewInputKey !== null);
      const updatedData = {
        ...prev,
        segment: shouldInvalidateTestPreview
          ? {
              ...prev.segment,
              smartTargetingTestPreview: null,
              smartTargetingTestPreviewInputKey: null,
              smartTargetingTestPreviewStale: true,
            }
          : prev.segment,
        content: {
          ...prev.content,
          ...data,
        },
        budget: shouldInvalidateTestPreview
          ? { ...derivedState.budget, totalBudget: 0 }
          : derivedState.budget,
        payment: derivedState.payment,
      };
      return invalidateExecutionReservationIfInputsChanged(prev, updatedData);
    });
  }, []);

  const updateBudget = useCallback((data: Partial<CampaignBudget>) => {
    setCampaignData(prev => {
      const derivedState = invalidateDerivedCampaignState(prev);
      const updatedData = {
        ...prev,
        budget: {
          ...derivedState.budget,
          ...data,
        },
        payment: derivedState.payment,
      };
      return invalidateExecutionReservationIfInputsChanged(prev, updatedData);
    });
  }, []);

  const updatePayment = useCallback((data: Partial<CampaignPayment>) => {
    setCampaignData(prev => {
      const updatedData = {
        ...prev,
        payment: {
          ...prev.payment,
          ...data,
        },
      };
      return updatedData;
    });
  }, []);

  const replaceCampaignData = useCallback(
    (data: CampaignData, step: number = 1) => {
      campaignGenerationRef.current += 1;
      const normalized = normalizeStoredCampaignData(data);
      campaignDataRef.current = normalized;
      setCampaignData(normalized);
      setCurrentStep(
        Number.isInteger(step) && step >= 1 && step <= 4 ? step : 1
      );
      setError(null);
    },
    []
  );

  const setCampaignUuid = useCallback((uuid: string) => {
    setCampaignData(prev => {
      const nextUuid = uuid.trim();
      const campaignContextChanged = prev.uuid !== nextUuid;
      const shouldClearTestEstimate =
        campaignContextChanged &&
        prev.segment.audienceTargetingMethod === 'smart_targeting' &&
        prev.segment.phase === 'test';
      const updatedData = {
        ...prev,
        uuid: nextUuid,
        segment: campaignContextChanged
          ? {
              ...prev.segment,
              smartTargetingTestPreview: null,
              smartTargetingTestPreviewInputKey: null,
              smartTargetingTestPreviewStale:
                prev.segment.smartTargetingTestPreview !== null ||
                prev.segment.smartTargetingTestPreviewInputKey !== null,
              smartTargetingCapacityCalculation: null,
              smartTargetingExactCapacityInputKey: null,
              smartTargetingExactCapacityRequired: true,
              smartTargetingExactCapacityForceFreshCalculation: true,
              smartTargetingExactCapacityInvalidatedCalculationId:
                prev.segment.smartTargetingCapacityCalculation
                  ?.calculation_id ?? null,
              smartTargetingExactCapacityFreshCalculationId: null,
              smartTargetingExecutionReservation: null,
            }
          : prev.segment,
        budget: shouldClearTestEstimate
          ? {
              ...prev.budget,
              totalBudget: 0,
              estimatedMessages: undefined,
            }
          : prev.budget,
        payment: campaignContextChanged
          ? {
              ...prev.payment,
              hasEnoughBalance: undefined,
              finalCost: undefined,
              total: undefined,
            }
          : prev.payment,
      };
      campaignDataRef.current = updatedData;
      return updatedData;
    });
  }, []);

  const setCampaignId = useCallback((id: number | undefined) => {
    setCampaignData(prev => {
      const updatedData = {
        ...prev,
        id,
      };
      campaignDataRef.current = updatedData;
      return updatedData;
    });
  }, []);

  const ensureCampaignCreated = useCallback(
    (
      create: () => Promise<ApiResponse<CreateSMSCampaignResponse>>
    ): Promise<ApiResponse<CreateSMSCampaignResponse>> => {
      const current = campaignDataRef.current;
      if (current.uuid.trim()) {
        return Promise.resolve({
          success: true,
          message: 'Campaign already exists',
          data: {
            message: 'Campaign already exists',
            id: current.id ?? 0,
            uuid: current.uuid.trim(),
            status: 'initiated',
            created_at: '',
          },
        });
      }

      if (campaignCreationPromiseRef.current) {
        return campaignCreationPromiseRef.current;
      }

      const generation = campaignGenerationRef.current;
      setIsCampaignCreationPending(true);
      const request = create()
        .then(response => {
          if (campaignGenerationRef.current !== generation) {
            return response.success
              ? {
                  success: false,
                  message: 'Campaign context changed during creation',
                  error: {
                    code: 'CAMPAIGN_CONTEXT_CHANGED',
                    details: null,
                  },
                }
              : response;
          }
          const id = response.data?.id;
          const uuid = response.data?.uuid?.trim();
          if (
            response.success &&
            uuid &&
            Number.isInteger(id) &&
            (id ?? 0) > 0
          ) {
            const updatedData: CampaignData = {
              ...campaignDataRef.current,
              id,
              uuid,
            };
            campaignDataRef.current = updatedData;
            setCampaignData(updatedData);
          }
          return response;
        })
        .finally(() => {
          if (campaignCreationPromiseRef.current === request) {
            campaignCreationPromiseRef.current = null;
            setIsCampaignCreationPending(false);
          }
        });

      campaignCreationPromiseRef.current = request;
      return request;
    },
    []
  );

  const resetCampaign = useCallback(() => {
    if (campaignCreationPromiseRef.current) return;
    campaignGenerationRef.current += 1;
    if (currentStepRef.current !== 1) {
      skipNextStepPersistenceRef.current = true;
    }
    setCurrentStep(1);
    skipNextCampaignPersistenceRef.current = true;
    const nextData = createDefaultCampaignData();
    campaignDataRef.current = nextData;
    setCampaignData(nextData);
    setError(null);

    // Clear localStorage
    localStorage.removeItem(CAMPAIGN_CREATION_DATA_KEY);
    localStorage.removeItem(CAMPAIGN_CREATION_STEP_KEY);
    removeLegacyLevelSelection();
  }, []);

  const saveCampaignData = useCallback(() => {
    try {
      localStorage.setItem(
        CAMPAIGN_CREATION_DATA_KEY,
        JSON.stringify(getStoredCampaignData(campaignData))
      );
      localStorage.setItem(CAMPAIGN_CREATION_STEP_KEY, currentStep.toString());
    } catch (error) {
      console.warn('Failed to save campaign data:', error);
    }
  }, [campaignData, currentStep]);

  const clearCampaignData = useCallback(() => {
    localStorage.removeItem(CAMPAIGN_CREATION_DATA_KEY);
    localStorage.removeItem(CAMPAIGN_CREATION_STEP_KEY);
    removeLegacyLevelSelection();
  }, []);

  // Comprehensive cleanup function for logout scenarios
  const clearAllCampaignData = useCallback(() => {
    campaignGenerationRef.current += 1;
    // Clear localStorage (includes the legacy level selection storage)
    clearCampaignData();

    // Reset state
    if (currentStepRef.current !== 1) {
      skipNextStepPersistenceRef.current = true;
    }
    setCurrentStep(1);
    skipNextCampaignPersistenceRef.current = true;
    const nextData = createDefaultCampaignData();
    campaignDataRef.current = nextData;
    setCampaignData(nextData);
    setError(null);
  }, [clearCampaignData]);

  // Register the clear function with auth context for logout scenarios
  useEffect(() => {
    registerCampaignClearFunction(clearAllCampaignData);

    // Cleanup function
    return () => {
      registerCampaignClearFunction(() => {}); // Clear the reference
    };
  }, [clearAllCampaignData]);

  // Check if there's an existing campaign
  const hasExistingCampaign = campaignData.uuid !== '';

  // Use the same completion rules as wizard navigation, including which
  // step owns the SMS sender and server-required exact capacity.
  const { isStepCompleted } = useCampaignValidation(campaignData, currentStep);
  const getCampaignProgress = useCallback(() => {
    const totalSteps = 4;
    const completedSteps = [1, 2, 3, 4].filter(isStepCompleted).length;
    return {
      completedSteps,
      totalSteps,
      progress: Math.round((completedSteps / totalSteps) * 100),
    };
  }, [isStepCompleted]);

  const value: CampaignContextType = {
    currentStep,
    campaignData,
    error,
    nextStep,
    previousStep,
    goToStep,
    updateLevel,
    updateContent,
    updateBudget,
    updatePayment,
    replaceCampaignData,
    setCampaignId,
    setCampaignUuid,
    ensureCampaignCreated,
    isCampaignCreationPending,
    saveCampaignData,
    clearCampaignData,
    clearAllCampaignData,
    hasExistingCampaign,
    getCampaignProgress,
    resetCampaign,
  };

  return (
    <CampaignContext.Provider value={value}>
      {children}
    </CampaignContext.Provider>
  );
};
