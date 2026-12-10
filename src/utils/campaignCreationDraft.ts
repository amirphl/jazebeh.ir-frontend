import {
  AudienceTargetingMethod,
  AudienceGrade,
  CampaignBudget,
  CampaignContent,
  CampaignData,
  CampaignPayment,
  CampaignPlatform,
  CampaignSegment,
  GetCampaignResponse,
} from '../types/campaign';
import { normalizeLinkPlaceholder } from './campaignUtils';
import { DEFAULT_SMART_TARGETING_TEST_SAMPLE_SIZE } from './smartTargetingTestPreview';

export interface SmartTargetingDraftSelection {
  selectedTagIds: number[];
  selectedRawCapacity: number;
}

export const CAMPAIGN_CREATION_DATA_KEY = 'campaign_creation_data';
export const CAMPAIGN_CREATION_STEP_KEY = 'campaign_creation_step';
export const LEGACY_LEVEL_SELECTION_KEY = 'campaign_level_selection';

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

const normalizeStringArray = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter(
        (item): item is string =>
          typeof item === 'string' && item.trim().length > 0
      )
    : [];

const normalizeAudienceGrades = (value: unknown): AudienceGrade[] =>
  Array.isArray(value)
    ? Array.from(
        new Set(
          value.filter(
            (item): item is AudienceGrade =>
              item === 'A' || item === 'B' || item === 'C'
          )
        )
      )
    : [];

const normalizePositiveInteger = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value > 0
    ? value
    : null;

const normalizePlatform = (value: unknown): CampaignPlatform =>
  value === 'rubika' || value === 'bale' || value === 'splus' ? value : 'sms';

const resolveAudienceTargetingMethod = (
  campaign: GetCampaignResponse,
  selectedTagIds: number[]
): AudienceTargetingMethod => {
  if (isAudienceTargetingMethod(campaign.audience_targeting_method)) {
    return campaign.audience_targeting_method;
  }
  if (selectedTagIds.length > 0) return 'smart_targeting';
  return typeof campaign.target_audience_excel_file_uuid === 'string' &&
    campaign.target_audience_excel_file_uuid.trim()
    ? 'excel'
    : 'standard';
};

export const createCampaignCreationDraft = (overrides?: {
  id?: number;
  uuid?: string;
  segment?: Partial<CampaignSegment>;
  content?: Partial<CampaignContent>;
  budget?: Partial<CampaignBudget>;
  payment?: Partial<CampaignPayment>;
}): CampaignData => {
  const {
    segment: segmentOverrides,
    content: contentOverrides,
    budget: budgetOverrides,
    payment: paymentOverrides,
    ...campaignOverrides
  } = overrides ?? {};

  return {
    uuid: '',
    ...campaignOverrides,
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
      jobCategory: '',
      job: '',
      bundleId: null,
      phase: 'execution',
      ...(segmentOverrides ?? {}),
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
      ...(contentOverrides ?? {}),
    },
    budget: {
      totalBudget: 0,
      estimatedMessages: undefined,
      ...(budgetOverrides ?? {}),
    },
    payment: {
      ...(paymentOverrides ?? {}),
    },
  };
};

export const normalizeCampaignResponseToDraft = (
  campaign: GetCampaignResponse,
  options?: {
    id?: number | null;
    uuid?: string;
    clearSchedule?: boolean;
    smartTargetingSelection?: SmartTargetingDraftSelection;
    smartTargetingSelectionDirty?: boolean;
  }
): CampaignData => {
  const selectedTagIds = normalizeSelectedTagIds(
    options?.smartTargetingSelection?.selectedTagIds
  );
  const audienceTargetingMethod = resolveAudienceTargetingMethod(
    campaign,
    selectedTagIds
  );
  const isSmartTargetingTest =
    audienceTargetingMethod === 'smart_targeting' && campaign.phase === 'test';
  const platform = normalizePlatform(campaign.platform);
  const responseCapacity =
    typeof campaign.num_audience === 'number' &&
    Number.isFinite(campaign.num_audience)
      ? Math.max(0, campaign.num_audience)
      : undefined;
  const selectedRawCapacity =
    typeof options?.smartTargetingSelection?.selectedRawCapacity === 'number' &&
    Number.isFinite(options.smartTargetingSelection.selectedRawCapacity)
      ? Math.max(0, options.smartTargetingSelection.selectedRawCapacity)
      : 0;
  const capacity =
    audienceTargetingMethod === 'smart_targeting'
      ? selectedRawCapacity
      : responseCapacity;
  const level3s = normalizeStringArray(campaign.level3s);
  const hasAdlink =
    typeof campaign.adlink === 'string' && campaign.adlink.trim().length > 0;
  const shortLinkDomain =
    typeof campaign.short_link_domain === 'string' &&
    campaign.short_link_domain.trim()
      ? campaign.short_link_domain.trim()
      : null;

  return createCampaignCreationDraft({
    id:
      options && 'id' in options
        ? (normalizePositiveInteger(options.id) ?? undefined)
        : (normalizePositiveInteger(campaign.id) ?? undefined),
    uuid:
      options?.uuid !== undefined
        ? options.uuid.trim()
        : typeof campaign.uuid === 'string'
          ? campaign.uuid.trim()
          : '',
    segment: {
      campaignTitle: typeof campaign.title === 'string' ? campaign.title : '',
      level1: typeof campaign.level1 === 'string' ? campaign.level1 : '',
      level2s: normalizeStringArray(campaign.level2s),
      level3s,
      targetAudienceExcelFileUuid:
        typeof campaign.target_audience_excel_file_uuid === 'string' &&
        campaign.target_audience_excel_file_uuid.trim()
          ? campaign.target_audience_excel_file_uuid.trim()
          : null,
      platform,
      tags: normalizeStringArray(campaign.tags),
      audienceTargetingMethod,
      selectedTagIds,
      smartTargetingSelectedRawCapacity: selectedRawCapacity,
      smartTargetingSelectionDirty:
        options?.smartTargetingSelectionDirty === true,
      smartTargetingScoreClasses: (() => {
        const grades = normalizeAudienceGrades(
          campaign.selected_score_classes ??
            (audienceTargetingMethod === 'smart_targeting'
              ? campaign.audience_grades
              : undefined)
        );
        return grades.length ? grades : ['A', 'B', 'C'];
      })(),
      smartTargetingScoreClassesDirty: false,
      smartTargetingTestSamplingInputsDirty: false,
      smartTargetingCapacityCalculation: null,
      smartTargetingExactCapacityInputKey: null,
      smartTargetingExactCapacityForceFreshCalculation: false,
      smartTargetingExactCapacityInvalidatedCalculationId: null,
      smartTargetingExactCapacityFreshCalculationId: null,
      smartTargetingExecutionReservation: null,
      smartTargetingExactCapacityRequired: false,
      sampleSizePerTag:
        typeof campaign.sample_size_per_tag === 'number' &&
        Number.isSafeInteger(campaign.sample_size_per_tag) &&
        campaign.sample_size_per_tag > 0
          ? campaign.sample_size_per_tag
          : DEFAULT_SMART_TARGETING_TEST_SAMPLE_SIZE,
      smartTargetingTestPreview: null,
      smartTargetingTestPreviewInputKey: null,
      smartTargetingTestPreviewStale: false,
      capacity,
      capacityTooLow:
        audienceTargetingMethod !== 'excel' &&
        (audienceTargetingMethod === 'standard'
          ? level3s.length > 0
          : selectedTagIds.length > 0) &&
        capacity !== undefined &&
        capacity < 500,
      audienceGrades: normalizeAudienceGrades(campaign.audience_grades),
      sex: typeof campaign.sex === 'string' ? campaign.sex : '',
      city: normalizeStringArray(campaign.city),
      jobCategory:
        typeof campaign.job_category === 'string' ? campaign.job_category : '',
      job: typeof campaign.job === 'string' ? campaign.job : '',
      bundleId: normalizePositiveInteger(campaign.bundle_id),
      phase:
        campaign.phase === 'test' || campaign.phase === 'execution'
          ? campaign.phase
          : 'execution',
    },
    content: {
      insertLink: hasAdlink,
      link: hasAdlink ? campaign.adlink!.trim() : '',
      text: normalizeLinkPlaceholder(
        typeof campaign.content === 'string' ? campaign.content : ''
      ),
      scheduleAt: options?.clearSchedule
        ? undefined
        : typeof campaign.scheduleat === 'string' && campaign.scheduleat.trim()
          ? campaign.scheduleat
          : undefined,
      shortLinkDomain: hasAdlink ? shortLinkDomain : null,
      lineNumber:
        typeof campaign.line_number === 'string' ? campaign.line_number : '',
      platformSettingsId: normalizePositiveInteger(
        campaign.platform_settings_id
      ),
      mediaUuid:
        typeof campaign.media_uuid === 'string' && campaign.media_uuid.trim()
          ? campaign.media_uuid
          : null,
    },
    budget: {
      totalBudget: isSmartTargetingTest
        ? 0
        : typeof campaign.budget === 'number' &&
            Number.isFinite(campaign.budget)
          ? Math.max(0, campaign.budget)
          : 0,
      estimatedMessages: isSmartTargetingTest ? undefined : responseCapacity,
    },
    payment: {
      hasEnoughBalance: undefined,
      finalCost: undefined,
      total: undefined,
    },
  });
};

export const persistCampaignCreationDraft = (
  draft: CampaignData,
  options?: { step?: number }
): boolean => {
  let previousStep: string | null;
  try {
    const serializedDraft = JSON.stringify(draft);
    previousStep = localStorage.getItem(CAMPAIGN_CREATION_STEP_KEY);
    // Write the small step value first, so a failed step write cannot replace
    // the existing draft or make a partial migration appear complete.
    localStorage.setItem(
      CAMPAIGN_CREATION_STEP_KEY,
      String(options?.step ?? 1)
    );
    try {
      localStorage.setItem(CAMPAIGN_CREATION_DATA_KEY, serializedDraft);
    } catch (error) {
      try {
        if (previousStep === null) {
          localStorage.removeItem(CAMPAIGN_CREATION_STEP_KEY);
        } else {
          localStorage.setItem(CAMPAIGN_CREATION_STEP_KEY, previousStep);
        }
      } catch (rollbackError) {
        console.warn(
          '❌ [CampaignDraft] Failed to restore step:',
          rollbackError
        );
      }
      throw error;
    }
    return true;
  } catch (error) {
    console.warn('❌ [CampaignDraft] Failed to persist:', error);
    return false;
  }
};

export const removeLegacyLevelSelection = (): void => {
  try {
    localStorage.removeItem(LEGACY_LEVEL_SELECTION_KEY);
  } catch (error) {
    console.warn(
      '❌ [CampaignDraft] Failed to remove legacy selection:',
      error
    );
  }
};

// Legacy campaign_level_selection shape, normalized with the same rules the
// removed legacy module used so existing stored values migrate unchanged.
interface StoredLegacyLevelSelection {
  campaignTitle: string;
  level1s: string[];
  level2s: string[];
  level3s: string[];
  targetAudienceExcelFileUuid: string | null;
  audienceTargetingMethod: AudienceTargetingMethod;
  selectedTagIds: number[];
  smartTargetingSelectedRawCapacity: number;
  smartTargetingScoreClasses: AudienceGrade[];
  tags: string[];
  count: number;
}

const normalizeLegacyLevelSelection = (
  value: unknown
): StoredLegacyLevelSelection | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const parsed = value as Record<string, unknown>;
  const selectedTagIds = normalizeSelectedTagIds(parsed.selectedTagIds);
  const targetAudienceExcelFileUuid =
    typeof parsed.targetAudienceExcelFileUuid === 'string'
      ? parsed.targetAudienceExcelFileUuid
      : null;
  const audienceTargetingMethod = isAudienceTargetingMethod(
    parsed.audienceTargetingMethod
  )
    ? parsed.audienceTargetingMethod
    : selectedTagIds.length > 0
      ? 'smart_targeting'
      : typeof parsed.targetAudienceExcelFileUuid === 'string'
        ? 'excel'
        : 'standard';

  return {
    campaignTitle:
      typeof parsed.campaignTitle === 'string' ? parsed.campaignTitle : '',
    level1s: normalizeStringArray(parsed.level1s),
    level2s: normalizeStringArray(parsed.level2s),
    level3s: normalizeStringArray(parsed.level3s),
    targetAudienceExcelFileUuid,
    audienceTargetingMethod,
    selectedTagIds,
    smartTargetingSelectedRawCapacity:
      typeof parsed.smartTargetingSelectedRawCapacity === 'number' &&
      Number.isFinite(parsed.smartTargetingSelectedRawCapacity)
        ? Math.max(0, parsed.smartTargetingSelectedRawCapacity)
        : 0,
    smartTargetingScoreClasses: normalizeAudienceGrades(
      parsed.smartTargetingScoreClasses
    ),
    tags: normalizeStringArray(parsed.tags),
    count:
      typeof parsed.count === 'number' && Number.isFinite(parsed.count)
        ? Math.max(0, parsed.count)
        : 0,
  };
};

const hasLegacyDraftData = (selection: StoredLegacyLevelSelection): boolean =>
  selection.campaignTitle.trim() !== '' ||
  selection.level1s.length > 0 ||
  selection.level2s.length > 0 ||
  selection.level3s.length > 0 ||
  selection.selectedTagIds.length > 0 ||
  selection.smartTargetingSelectedRawCapacity > 0 ||
  selection.smartTargetingScoreClasses.length > 0 ||
  selection.targetAudienceExcelFileUuid != null ||
  selection.tags.length > 0 ||
  selection.count > 0;

const readLegacyLevelSelection = (): StoredLegacyLevelSelection | null => {
  try {
    const stored = localStorage.getItem(LEGACY_LEVEL_SELECTION_KEY);
    if (!stored) return null;
    const normalized = normalizeLegacyLevelSelection(JSON.parse(stored));
    return normalized && hasLegacyDraftData(normalized) ? normalized : null;
  } catch (error) {
    console.warn('❌ [CampaignDraft] Failed to read legacy selection:', error);
    return null;
  }
};

const readStoredCampaignDraft = (): Record<string, unknown> | null => {
  try {
    const stored = localStorage.getItem(CAMPAIGN_CREATION_DATA_KEY);
    if (!stored) return null;
    const parsed: unknown = JSON.parse(stored);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const draft = parsed as Record<string, unknown>;
    const segment = draft.segment ?? draft.level;
    if (!segment || typeof segment !== 'object' || Array.isArray(segment)) {
      return null;
    }
    return draft;
  } catch (error) {
    console.warn('❌ [CampaignDraft] Failed to read stored draft:', error);
    return null;
  }
};

export const hasStoredCampaignCreationDraft = (): boolean =>
  readStoredCampaignDraft() !== null;

// Older drafts stored the segment under a `level` field. Normalize it into
// the consolidated `segment` shape and persist the normalized form back so
// every later reader sees the authoritative layout.
const normalizeLegacyLevelField = (
  stored: Record<string, unknown>
): Record<string, unknown> => {
  const hasSegment =
    stored.segment &&
    typeof stored.segment === 'object' &&
    !Array.isArray(stored.segment);
  const hasLevel =
    stored.level &&
    typeof stored.level === 'object' &&
    !Array.isArray(stored.level);
  if (hasSegment || !hasLevel) return stored;

  const { level, ...rest } = stored;
  const normalized = { ...rest, segment: level };
  try {
    localStorage.setItem(
      CAMPAIGN_CREATION_DATA_KEY,
      JSON.stringify(normalized)
    );
  } catch (error) {
    console.warn('❌ [CampaignDraft] Failed to normalize legacy level:', error);
  }
  return normalized;
};

/**
 * Loads the single authoritative campaign draft from `campaign_creation_data`,
 * migrating a legacy `campaign_level_selection` value into a default draft
 * when no stored campaign draft exists. The legacy key is only removed after
 * the authoritative draft has been successfully persisted; on storage failure
 * the legacy data is retained and the migrated draft is returned in memory.
 */
export const loadCampaignCreationDraft = (): CampaignData | null => {
  const stored = readStoredCampaignDraft();
  if (stored) {
    // The persisted campaign draft wins over any stale legacy selection.
    const normalized = normalizeLegacyLevelField(stored);
    removeLegacyLevelSelection();
    return normalized as unknown as CampaignData;
  }

  const legacy = readLegacyLevelSelection();
  if (!legacy) return null;

  const migrated = createCampaignCreationDraft({
    segment: {
      campaignTitle: legacy.campaignTitle,
      level1: legacy.level1s[0] ?? '',
      level2s: legacy.level2s,
      level3s: legacy.level3s,
      targetAudienceExcelFileUuid: legacy.targetAudienceExcelFileUuid,
      audienceTargetingMethod: legacy.audienceTargetingMethod,
      selectedTagIds: legacy.selectedTagIds,
      smartTargetingSelectionDirty: legacy.selectedTagIds.length > 0,
      smartTargetingSelectedRawCapacity:
        legacy.smartTargetingSelectedRawCapacity,
      smartTargetingScoreClasses: legacy.smartTargetingScoreClasses,
      tags: legacy.tags,
      capacity: legacy.count,
    },
  });

  if (!persistCampaignCreationDraft(migrated)) {
    // Storage is unavailable: keep the legacy data untouched instead of
    // silently replacing it with an empty draft.
    return migrated;
  }
  removeLegacyLevelSelection();
  return migrated;
};

export const prepareCampaignCreationDraft = (draft: CampaignData): boolean => {
  const persisted = persistCampaignCreationDraft(draft);
  if (persisted) {
    removeLegacyLevelSelection();
  }
  return persisted;
};
