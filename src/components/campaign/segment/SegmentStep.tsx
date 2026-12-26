import LineNumberCard from '../content/LineNumberCard';
import { useLineNumbers } from '../content/useLineNumbers';
import { contentI18n } from '../content/contentTranslations';
import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useCampaign } from '../../../hooks/useCampaign';
import { apiService } from '../../../services/api';
import { useAuth } from '../../../hooks/useAuth';
import TitleCard from './TitleCard';
import CapacityCard from './CapacityCard';
import LevelOneCard from './LevelOneCard';
import LevelTwoCard from './LevelTwoCard';
import SegmentPriceFactorsCard from './SegmentPriceFactorsCard';
import AudienceGradeCard from './AudienceGradeCard';
import PlatformSelectionCard from './PlatformSelectionCard';
import { useAudienceSpec } from './useAudienceSpec';
import {
  getLevel1Options,
  getLevel2Options,
  getLevel3Options,
  getItemTags,
  getAudienceSpecItem,
  calculateAudienceGradeCapacity,
} from './utils';
import {
  AudienceGrade,
  AudienceTargetingMethod,
  CampaignData,
  CampaignPhase,
  CampaignPlatform,
  SmartTargetingCapacityCalculationResponse,
} from '../../../types/campaign';
import { campaignLevelI18n } from './segmentTranslations';
import { useLanguage } from '../../../hooks/useLanguage';
import Button from '../../ui/Button';
import { useToast } from '../../../hooks/useToast';
import { useMediaUpload } from '../../../hooks/useMediaUpload';
import TargetAudienceExcelFileUploadCard, {
  isTargetAudienceExcelFile,
} from './TargetAudienceExcelFileUploadCard';
import BundleInfoCard from '../content/BundleInfoCard';
import SmartTargetingTagsTable from './SmartTargetingTagsTable';
import SmartTargetingExactCapacity from './SmartTargetingExactCapacity';
import SmartTargetingTestSamplingConfiguration from './SmartTargetingTestSamplingConfiguration';
import {
  normalizeCampaignResponseToDraft,
  prepareCampaignCreationDraft,
  type SmartTargetingDraftSelection,
} from '../../../utils/campaignCreationDraft';
import { serializeCampaignPayload } from '../../../utils/campaignUtils';
import { useCampaignValidation } from '../../../hooks/useCampaignValidation';
import {
  isSmartTargetingCapacityActive,
  isCurrentUsableSmartTargetingCapacity,
  getEffectiveScoreClassKey,
} from '../../../utils/smartTargetingCapacity';
import {
  getSmartTargetingExactCapacityInputKey,
  getSmartTargetingCapacityContextKey,
} from '../../../utils/smartTargetingExecutionCalculation';
import { useSmartTargetingTestSamplingSync } from './useSmartTargetingTestSamplingSync';
import { useRestoredCapacityMonitor } from './useRestoredCapacityMonitor';
import { getErrorMessage } from '../../../utils/errorHandler';

const isAudienceTargetingMethod = (
  value: unknown
): value is AudienceTargetingMethod =>
  value === 'standard' || value === 'smart_targeting' || value === 'excel';

const resolveAudienceTargetingMethod = (
  segment: Partial<CampaignData['segment']>
): AudienceTargetingMethod => {
  if (isAudienceTargetingMethod(segment.audienceTargetingMethod)) {
    return segment.audienceTargetingMethod;
  }
  return segment.targetAudienceExcelFileUuid != null ? 'excel' : 'standard';
};

// '-' is the placeholder retained for legacy job fields after their controls
// were removed; it must not make an otherwise empty campaign a local draft.
const hasDraftJobValue = (value: unknown): boolean =>
  typeof value === 'string' && value.trim() !== '' && value.trim() !== '-';

interface PersistedCampaignContext {
  uuid: string;
  bundleId: number | null;
  audienceTargetingMethod: AudienceTargetingMethod;
}

const LevelStep: React.FC<{
  capacityStartPending?: boolean;
  onCapacityStartPending?: (pending: boolean) => void;
  onAutoSelectingChange?: (pending: boolean) => void;
  onCapacityRecoveryErrorChange?: (error: string | null) => void;
}> = ({
  capacityStartPending = false,
  onCapacityStartPending,
  onAutoSelectingChange,
  onCapacityRecoveryErrorChange,
}) => {
  const { language } = useLanguage();
  const t =
    campaignLevelI18n[language as keyof typeof campaignLevelI18n] ||
    campaignLevelI18n.en;
  const {
    campaignData,
    updateLevel,
    updateContent,
    replaceCampaignData,
    resetCampaign,
    ensureCampaignCreated,
    isCampaignCreationPending,
  } = useCampaign();
  const capacityInputKey = getSmartTargetingCapacityContextKey(campaignData);
  const persistedCapacityInputsRef = useRef<{
    uuid: string;
    key: string;
  } | null>(
    (campaignData.segment.smartTargetingCapacitySavedInputs?.campaignUuid ===
      campaignData.uuid &&
      campaignData.segment.smartTargetingCapacitySavedInputs.contextKey ===
        capacityInputKey) ||
      campaignData.segment.smartTargetingExactCapacityInputKey ===
        getSmartTargetingExactCapacityInputKey(campaignData)
      ? { uuid: campaignData.uuid, key: capacityInputKey }
      : null
  );
  const capacityInputsArePersisted =
    (persistedCapacityInputsRef.current?.uuid === campaignData.uuid &&
      persistedCapacityInputsRef.current.key === capacityInputKey) ||
    (campaignData.segment.smartTargetingCapacitySavedInputs?.campaignUuid ===
      campaignData.uuid &&
      campaignData.segment.smartTargetingCapacitySavedInputs.contextKey ===
        capacityInputKey);
  const [autoSelecting, setAutoSelecting] = useState(false);
  const handleAutoSelecting = useCallback(
    (pending: boolean) => {
      setAutoSelecting(pending);
      onAutoSelectingChange?.(pending);
    },
    [onAutoSelectingChange]
  );
  const selectionLocked =
    campaignData.segment.smartTargetingAutoSelectionState != null ||
    autoSelecting ||
    capacityStartPending ||
    isSmartTargetingCapacityActive(
      campaignData.segment.smartTargetingCapacityCalculation
    );
  const { accessToken, user } = useAuth();
  const {
    errorCode: capacityRecoveryError,
    retry: retryCapacityLookup,
    isChecking: capacityLookupPending,
  } = useRestoredCapacityMonitor(
    accessToken,
    campaignData.uuid,
    campaignData.segment,
    updateLevel
  );
  useEffect(() => {
    onCapacityRecoveryErrorChange?.(capacityRecoveryError);
  }, [capacityRecoveryError, onCapacityRecoveryErrorChange]);
  useEffect(
    () => () => onCapacityRecoveryErrorChange?.(null),
    [onCapacityRecoveryErrorChange]
  );
  const { showError } = useToast();
  const { uploadMedia, isUploading } = useMediaUpload(accessToken);
  const showErrorRef = useRef(showError);
  const reportSamplingError = useCallback(
    (message: string) => showErrorRef.current(message),
    []
  );
  const isAgency = user?.account_type === 'marketing_agency';
  const campaignValidation = useCampaignValidation(campaignData, 1, isAgency);

  // Local state for selections
  const [campaignTitle, setCampaignTitle] = useState<string>(
    campaignData.segment.campaignTitle || ''
  );
  const [bundleTitleSearch, setBundleTitleSearch] = useState('');
  const [platform, setPlatform] = useState<CampaignPlatform>(
    campaignData.segment.platform || 'sms'
  );
  const {
    lineNumberOptions,
    isLoading: isLoadingLineNumbers,
    error: lineNumbersError,
  } = useLineNumbers(platform === 'sms' ? accessToken : null);

  const [level1, setLevel1] = useState<string>(
    campaignData.segment.level1 || ''
  );
  const [level2s, setLevel2s] = useState<string[]>(
    campaignData.segment.level2s || []
  );
  const [level3s, setLevel3s] = useState<string[]>(
    campaignData.segment.level3s || []
  );
  const level2sRef = useRef(level2s);
  const level3sRef = useRef(level3s);
  level2sRef.current = level2s;
  level3sRef.current = level3s;
  // Job fields are hidden in this form. Use the legacy placeholder when the
  // selected bundle does not provide either value, including for agencies.
  const jobCategory = campaignData.segment.jobCategory?.trim() || '-';
  const job = campaignData.segment.job?.trim() || '-';
  const [audienceGrades, setAudienceGrades] = useState<AudienceGrade[]>(
    campaignData.segment.audienceGrades ?? []
  );
  const [gradeCapacities, setGradeCapacities] = useState<
    Record<AudienceGrade, number>
  >({ A: 0, B: 0, C: 0 });
  const [segmentPriceFactors, setSegmentPriceFactors] = useState<
    Record<string, number>
  >({});
  const [targetAudienceExcelFileName, setTargetAudienceExcelFileName] =
    useState<string | null>(null);

  // These legacy required values are no longer collected in the segment form.
  // Populate old drafts that predate the new defaults before validation runs.
  useEffect(() => {
    const defaultJobCategory = campaignData.segment.jobCategory?.trim() || '-';
    const defaultJob = campaignData.segment.job?.trim() || '-';

    if (
      campaignData.segment.jobCategory !== defaultJobCategory ||
      campaignData.segment.job !== defaultJob
    ) {
      updateLevel({ jobCategory: defaultJobCategory, job: defaultJob });
    }
  }, [
    campaignData.segment.jobCategory,
    campaignData.segment.job,
    isAgency,
    updateLevel,
  ]);

  const isTargetAudienceExcelFileModeByValue = (value: unknown): boolean =>
    value !== null && value !== undefined;
  const audienceTargetingMethod = resolveAudienceTargetingMethod(
    campaignData.segment
  );
  const isTargetAudienceExcelFileMode = audienceTargetingMethod === 'excel';
  const isSmartTargetingMode = audienceTargetingMethod === 'smart_targeting';
  const isSmartTargetingTest =
    isSmartTargetingMode && campaignData.segment.phase === 'test';
  const [persistedCampaignContext, setPersistedCampaignContext] =
    useState<PersistedCampaignContext | null>(null);
  const canUseCampaignSmartTargetingApis =
    persistedCampaignContext?.uuid === campaignData.uuid &&
    persistedCampaignContext.bundleId ===
      (campaignData.segment.bundleId ?? null) &&
    persistedCampaignContext.audienceTargetingMethod === 'smart_targeting';

  const lastInitiatedFetchedRef = useRef(false);
  const lastInitiatedInFlightRef = useRef(false);
  const excelUploadSequenceRef = useRef(0);
  const targetingModeSequenceRef = useRef(0);
  const campaignDataRef = useRef(campaignData);
  // Fetch audience spec on mount
  const {
    spec: audienceSpec,
    loading: loadingSpec,
    error: specError,
  } = useAudienceSpec(platform);

  useEffect(() => {
    campaignDataRef.current = campaignData;
  }, [campaignData]);

  useEffect(() => {
    setPersistedCampaignContext(current => {
      if (!campaignData.uuid) return null;
      if (current?.uuid === campaignData.uuid) return current;
      // Local storage can contain segment edits that were never persisted.
      // A UUID alone is therefore not proof that the local bundle/mode matches
      // the server. Keep the context unknown until a fetch/create/update
      // establishes it explicitly.
      return null;
    });
  }, [campaignData.uuid]);

  const hasLocalDraftCampaign = useCallback(() => {
    const current = campaignDataRef.current;
    const currentSegment = current?.segment || {};
    const hasDraftData = (candidate: any): boolean => {
      const segment = candidate?.segment || candidate?.level || {};
      const content = candidate?.content || {};
      const budget = candidate?.budget || {};
      return (
        !!candidate?.uuid ||
        !!segment.campaignTitle ||
        !!segment.level1 ||
        (Array.isArray(segment.level2s) && segment.level2s.length > 0) ||
        (Array.isArray(segment.level3s) && segment.level3s.length > 0) ||
        isTargetAudienceExcelFileModeByValue(
          segment.targetAudienceExcelFileUuid
        ) ||
        segment.audienceTargetingMethod === 'smart_targeting' ||
        (Array.isArray(segment.selectedTagIds) &&
          segment.selectedTagIds.length > 0) ||
        (Array.isArray(segment.audienceGrades) &&
          segment.audienceGrades.length > 0) ||
        !!segment.sex ||
        (Array.isArray(segment.city) && segment.city.length > 0) ||
        (typeof segment.bundleId === 'number' && segment.bundleId > 0) ||
        hasDraftJobValue(segment.jobCategory) ||
        hasDraftJobValue(segment.job) ||
        !!content.text ||
        !!content.link ||
        !!content.scheduleAt ||
        !!content.lineNumber ||
        !!content.platformSettingsId ||
        !!content.mediaUuid ||
        (typeof budget.totalBudget === 'number' && budget.totalBudget > 0)
      );
    };

    const inState =
      hasDraftData(current) ||
      !!campaignTitle ||
      !!level1 ||
      (Array.isArray(level2s) && level2s.length > 0) ||
      (Array.isArray(level3s) && level3s.length > 0) ||
      hasDraftJobValue(jobCategory) ||
      hasDraftJobValue(job) ||
      isTargetAudienceExcelFileModeByValue(
        currentSegment.targetAudienceExcelFileUuid // NOTE: vs current.segment
      ) ||
      currentSegment.audienceTargetingMethod === 'smart_targeting' ||
      (Array.isArray(currentSegment.selectedTagIds) &&
        currentSegment.selectedTagIds.length > 0) ||
      !!targetAudienceExcelFileName;
    if (inState) return true;

    try {
      const stored = localStorage.getItem('campaign_creation_data');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (hasDraftData(parsed)) return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [
    campaignTitle,
    job,
    jobCategory,
    level1,
    level2s,
    level3s,
    targetAudienceExcelFileName,
  ]);

  const normalizeLastInitiatedCampaign = useCallback(
    (payload: any): CampaignData | null => {
      // Never override in-progress local edits with server data.
      if (hasLocalDraftCampaign()) return null;

      const campaign = payload?.item ?? payload?.data ?? payload;
      if (!campaign || typeof campaign !== 'object') return null;

      const status =
        typeof campaign.status === 'string'
          ? campaign.status.toLowerCase()
          : '';
      if (status && status !== 'initiated' && status !== 'in-progress')
        return null;

      return normalizeCampaignResponseToDraft(campaign);
    },
    [hasLocalDraftCampaign]
  );

  // Ensure API service has token
  useEffect(() => {
    if (accessToken) {
      apiService.setAccessToken(accessToken);
    }
  }, [accessToken]);

  useEffect(() => {
    showErrorRef.current = showError;
  }, [showError]);

  // Fetch last initiated campaign once per visit when no local draft exists
  useEffect(() => {
    if (lastInitiatedFetchedRef.current) return;
    if (lastInitiatedInFlightRef.current) return;
    if (!accessToken) return;
    if (hasLocalDraftCampaign()) return;

    lastInitiatedInFlightRef.current = true;
    let canceled = false;

    const fetchLastInitiatedCampaign = async () => {
      if (hasLocalDraftCampaign()) return;

      apiService.setAccessToken(accessToken);
      const response = await apiService.getLastInitiatedCampaign();
      if (canceled) return;
      // User might have started typing while the request was in-flight
      if (hasLocalDraftCampaign()) return;

      if (!response.success || !response.data) {
        if (!response.success && response.message) {
          showErrorRef.current(response.message);
        }
        return;
      }

      const sourceCampaign = response.data.item;
      if (!sourceCampaign) return;

      let normalized = normalizeLastInitiatedCampaign(sourceCampaign);
      if (!normalized || !normalized.uuid) return;

      let smartTargetingSelection: SmartTargetingDraftSelection | undefined;
      if (
        resolveAudienceTargetingMethod(normalized.segment) === 'smart_targeting'
      ) {
        const selectionResponse =
          await apiService.getCampaignSmartTargetingSelection(
            sourceCampaign.uuid
          );
        if (canceled || hasLocalDraftCampaign()) return;
        if (!selectionResponse.success || !selectionResponse.data) {
          showErrorRef.current(
            selectionResponse.message ||
              'Failed to restore the Smart Targeting selection'
          );
          return;
        }

        smartTargetingSelection = {
          selectedTagIds: Array.from(
            new Set(
              (selectionResponse.data.selected_tag_ids || []).filter(
                tagId => Number.isInteger(tagId) && tagId > 0
              )
            )
          ),
          selectedRawCapacity:
            typeof selectionResponse.data.summary?.selected_raw_capacity ===
              'number' &&
            Number.isFinite(
              selectionResponse.data.summary.selected_raw_capacity
            )
              ? Math.max(
                  0,
                  selectionResponse.data.summary.selected_raw_capacity
                )
              : 0,
        };
      }

      const sourceStatus = sourceCampaign.status?.toLowerCase();
      if (sourceStatus === 'in-progress') {
        normalized = normalizeCampaignResponseToDraft(sourceCampaign, {
          id: null,
          uuid: '',
          clearSchedule: true,
          smartTargetingSelection,
          smartTargetingSelectionDirty: Boolean(smartTargetingSelection),
        });
      } else if (smartTargetingSelection) {
        normalized = normalizeCampaignResponseToDraft(sourceCampaign, {
          smartTargetingSelection,
          smartTargetingSelectionDirty: false,
        });
      }

      // Avoid overriding if user created a draft while normalization/persist work is happening.
      if (hasLocalDraftCampaign()) return;

      prepareCampaignCreationDraft(normalized);

      persistedCapacityInputsRef.current = normalized.uuid
        ? {
            uuid: normalized.uuid,
            key: getSmartTargetingCapacityContextKey(normalized),
          }
        : null;
      normalized.segment.smartTargetingCapacitySavedInputs = normalized.uuid
        ? {
            campaignUuid: normalized.uuid,
            contextKey: getSmartTargetingCapacityContextKey(normalized),
          }
        : null;
      replaceCampaignData(normalized, 1);
      setPersistedCampaignContext(
        normalized.uuid
          ? {
              uuid: normalized.uuid,
              bundleId: normalized.segment.bundleId ?? null,
              audienceTargetingMethod: resolveAudienceTargetingMethod(
                normalized.segment
              ),
            }
          : null
      );

      setCampaignTitle(normalized.segment.campaignTitle || '');
      setPlatform(normalized.segment.platform || 'sms');
      setLevel1(normalized.segment.level1 || '');
      setLevel2s(normalized.segment.level2s || []);
      setLevel3s(normalized.segment.level3s || []);
      setTargetAudienceExcelFileName(
        normalized.segment.targetAudienceExcelFileUuid
          ? t.segmentationByTargetAudienceExcelFileUploaded
          : null
      );
      setAudienceGrades(normalized.segment.audienceGrades || []);

      lastInitiatedFetchedRef.current = true;
    };

    fetchLastInitiatedCampaign()
      .catch(err => {
        if (!canceled) {
          console.warn('Failed to fetch last initiated campaign', err);
        }
      })
      .finally(() => {
        if (!canceled) {
          lastInitiatedInFlightRef.current = false;
        }
      });

    return () => {
      canceled = true;
      lastInitiatedInFlightRef.current = false;
    };
  }, [
    accessToken,
    hasLocalDraftCampaign,
    normalizeLastInitiatedCampaign,
    replaceCampaignData,
    t.segmentationByTargetAudienceExcelFileUploaded,
  ]);

  useEffect(() => {
    if (!accessToken) return;
    let canceled = false;
    setSegmentPriceFactors({});

    const fetchPriceFactors = async () => {
      const response = await apiService.listLatestSegmentPriceFactors(platform);
      if (canceled) return;

      if (!response.success || !response.data) {
        showErrorRef.current(
          response.message || 'Failed to load segment price factors'
        );
        return;
      }
      const items = response.data.items || [];
      const nextMap: Record<string, number> = {};
      items.forEach(item => {
        if (item?.level3) {
          nextMap[item.level3] = item.price_factor;
        }
      });
      setSegmentPriceFactors(nextMap);
    };

    fetchPriceFactors();

    return () => {
      canceled = true;
    };
  }, [accessToken, platform]);

  const ensureDefaultLevelSelection = useCallback(() => {
    const hasLocalDraft = hasLocalDraftCampaign();
    if (!hasLocalDraft) return;
    if (!isTargetAudienceExcelFileMode) {
      return;
    }
    if (!audienceSpec) return;

    const level1Options = getLevel1Options(audienceSpec);
    if (level1Options.length === 0) return;

    const nextLevel1 = level1 || level1Options[0].value;
    const level2Options = getLevel2Options(audienceSpec, nextLevel1);
    const nextLevel2s =
      level2s.length > 0
        ? level2s
        : level2Options.slice(0, 1).map(opt => opt.value);

    const nextLevel3Set = new Set<string>(level3s);
    if (nextLevel3Set.size === 0 && nextLevel2s.length > 0) {
      const firstLevel3Options = getLevel3Options(
        audienceSpec,
        nextLevel1,
        nextLevel2s[0]
      );
      if (firstLevel3Options.length > 0) {
        nextLevel3Set.add(firstLevel3Options[0].value);
      }
    }
    const nextLevel3s = Array.from(nextLevel3Set);

    const hasChanged =
      nextLevel1 !== level1 ||
      nextLevel2s.length !== level2s.length ||
      nextLevel2s.some((item, idx) => item !== level2s[idx]) ||
      nextLevel3s.length !== level3s.length ||
      nextLevel3s.some((item, idx) => item !== level3s[idx]);

    if (!hasChanged) return;

    setLevel1(nextLevel1);
    setLevel2s(nextLevel2s);
    setLevel3s(nextLevel3s);
    updateLevel({
      level1: nextLevel1,
      level2s: nextLevel2s,
      level3s: nextLevel3s,
    });
  }, [
    audienceSpec,
    hasLocalDraftCampaign,
    isTargetAudienceExcelFileMode,
    level1,
    level2s,
    level3s,
    updateLevel,
  ]);

  useEffect(() => {
    if (!isTargetAudienceExcelFileMode) return;
    ensureDefaultLevelSelection();
  }, [ensureDefaultLevelSelection, isTargetAudienceExcelFileMode]);

  useEffect(() => {
    if (!isTargetAudienceExcelFileMode) {
      setTargetAudienceExcelFileName(null);
      return;
    }
    const targetAudienceExcelFileUuid =
      campaignData.segment.targetAudienceExcelFileUuid;
    if (targetAudienceExcelFileUuid == null) {
      setTargetAudienceExcelFileName(null);
      return;
    }
    if (!targetAudienceExcelFileUuid) {
      setTargetAudienceExcelFileName(null);
      return;
    }
    if (!targetAudienceExcelFileName) {
      setTargetAudienceExcelFileName(
        t.segmentationByTargetAudienceExcelFileUploaded
      );
    }
  }, [
    campaignData.segment.targetAudienceExcelFileUuid,
    isTargetAudienceExcelFileMode,
    targetAudienceExcelFileName,
    t.segmentationByTargetAudienceExcelFileUploaded,
  ]);

  // Auto-select single level3s and calculate capacity/tags when level2s or
  // level3s change. Results are persisted through campaign state only.
  useEffect(() => {
    if (isSmartTargetingMode) {
      setGradeCapacities({ A: 0, B: 0, C: 0 });
      return;
    }
    if (!audienceSpec || !level1 || level2s.length === 0) {
      setGradeCapacities({ A: 0, B: 0, C: 0 });
      return;
    }

    // Auto-select level3s where only one exists
    const newL3s = new Set<string>(level3s);
    level2s.forEach(l2 => {
      const l3Options = getLevel3Options(audienceSpec, level1, l2);
      if (l3Options.length === 1) {
        newL3s.add(l3Options[0].value);
      }
    });

    // Update level3s if auto-selection added new ones
    const l3Array = Array.from(newL3s);
    if (
      l3Array.length !== level3s.length ||
      !l3Array.every(l3 => level3s.includes(l3))
    ) {
      setLevel3s(l3Array);
      updateLevel({ level3s: l3Array });
      return; // Exit early to prevent duplicate updates
    }

    // Collect tags and grade capacities from the audience spec API.
    const nextGradeCapacities: Record<AudienceGrade, number> = {
      A: 0,
      B: 0,
      C: 0,
    };
    const tags = new Set<string>();

    level2s.forEach(l2 => {
      const l3Options = getLevel3Options(audienceSpec, level1, l2).map(
        opt => opt.value
      );
      const selectedForL3 = l3Array.filter(l3 => l3Options.includes(l3));

      selectedForL3.forEach(l3 => {
        // Tags and capacities come from the audience spec API.
        const item = getAudienceSpecItem(audienceSpec, level1, l2, l3);
        const itemTags = getItemTags(audienceSpec, level1, l2, l3);
        itemTags.forEach(tag => tags.add(tag));

        // Grade capacities come from the statistics on the selected API item.
        if (item) {
          (['A', 'B', 'C'] as AudienceGrade[]).forEach(grade => {
            nextGradeCapacities[grade] += calculateAudienceGradeCapacity(
              item,
              grade,
              platform
            );
          });
        }
      });
    });

    setGradeCapacities(nextGradeCapacities);
    const selectedGradeCapacity = audienceGrades.reduce(
      (sum, grade) => sum + nextGradeCapacities[grade],
      0
    );

    // Block when selected API items have no capacity or capacity is below 500.
    const capacityTooLow =
      !isTargetAudienceExcelFileMode &&
      l3Array.length > 0 &&
      selectedGradeCapacity < 500;

    // Targeting changes are persisted through campaign state only. Tags,
    // capacities and the Excel upload identifier are recomputed from the
    // audience specification rather than stored separately.
    updateLevel({
      level1: level1,
      level2s: level2s,
      level3s: l3Array,
      targetAudienceExcelFileUuid:
        campaignData.segment.targetAudienceExcelFileUuid ?? null,
      tags: Array.from(tags),
      capacity: selectedGradeCapacity,
      capacityTooLow: capacityTooLow,
      jobCategory,
      job,
    });
  }, [
    audienceSpec,
    level1,
    level2s,
    level3s,
    platform,
    campaignData.segment.targetAudienceExcelFileUuid,
    jobCategory,
    job,
    audienceGrades,
    isTargetAudienceExcelFileMode,
    isSmartTargetingMode,
    updateLevel,
  ]);

  const handleAudienceGradesChange = (grades: AudienceGrade[]) => {
    setAudienceGrades(grades);
    updateLevel({ audienceGrades: grades });
  };

  const handleBundleChange = (
    value: number | null,
    bundle?: { jobCategory: string; job: string }
  ) => {
    targetingModeSequenceRef.current += 1;
    const bundleChanged = value !== campaignData.segment.bundleId;
    updateLevel({
      bundleId: value,
      jobCategory: bundle?.jobCategory?.trim() || '-',
      job: bundle?.job?.trim() || '-',
      ...(bundleChanged
        ? {
            selectedTagIds: [],
            smartTargetingSelectedRawCapacity: 0,
            smartTargetingSelectionDirty: false,
            smartTargetingScoreClasses: ['A', 'B', 'C'],
            smartTargetingScoreClassesDirty: false,
            smartTargetingTestSamplingInputsDirty: false,
            smartTargetingCapacityCalculation: null,
            smartTargetingExactCapacityRequired: false,
            smartTargetingSortBy: '',
            smartTargetingSortDirection: 'desc',
            smartTargetingSelectionOrderPending: false,
            smartTargetingTestPreview: null,
            smartTargetingTestPreviewInputKey: null,
            smartTargetingTestPreviewStale: false,
          }
        : {}),
    });
  };

  const handlePhaseChange = (value: string) => {
    if (value === 'test' || value === 'execution') {
      updateLevel({
        phase: value as CampaignPhase,
        smartTargetingSelectionOrderPending:
          value === 'test' &&
          (campaignDataRef.current.segment.selectedTagIds?.length ?? 0) > 1,
      });
    }
  };

  const handleCampaignTitleChange = (value: string) => {
    setCampaignTitle(value);
    updateLevel({ campaignTitle: value });
  };

  const handleAutoSelectionStateChange = useCallback(
    (state: 'pending' | 'uncertain' | null, campaignUuid: string) => {
      if (campaignDataRef.current.uuid === campaignUuid)
        updateLevel({ smartTargetingAutoSelectionState: state }, campaignUuid);
    },
    [updateLevel]
  );

  const handleSmartTargetingSelectionChange = (
    tagIds: number[],
    selectedRawCapacity: number,
    source: 'local' | 'server'
  ) => {
    updateLevel({
      audienceTargetingMethod: 'smart_targeting',
      selectedTagIds: tagIds,
      smartTargetingSelectedRawCapacity: selectedRawCapacity,
      smartTargetingSelectionDirty: source === 'local',
      smartTargetingTestSamplingInputsDirty: source === 'local',
      smartTargetingSelectionOrderPending:
        campaignDataRef.current.segment.phase === 'test' && tagIds.length > 1,
      capacity: undefined,
      capacityTooLow:
        campaignDataRef.current.segment.phase !== 'test' &&
        tagIds.length > 0 &&
        selectedRawCapacity < 500,
    });
  };

  const handleCapacitySelectionPersisted = useCallback(
    (tagIds: number[], selectedRawCapacity: number) => {
      updateLevel({
        audienceTargetingMethod: 'smart_targeting',
        selectedTagIds: tagIds,
        smartTargetingSelectedRawCapacity: selectedRawCapacity,
        smartTargetingSelectionDirty: false,
      });
    },
    [updateLevel]
  );

  const handleSmartTargetingSortChange = useCallback(
    (
      sortBy: CampaignData['segment']['smartTargetingSortBy'],
      sortDirection: CampaignData['segment']['smartTargetingSortDirection']
    ) => {
      const current = campaignDataRef.current.segment;
      if (
        current.smartTargetingSortBy === sortBy &&
        current.smartTargetingSortDirection === sortDirection
      ) {
        return;
      }
      updateLevel({
        smartTargetingSortBy: sortBy,
        smartTargetingSortDirection: sortDirection,
        smartTargetingSelectionOrderPending:
          current.phase === 'test' && (current.selectedTagIds?.length ?? 0) > 1,
      });
    },
    [updateLevel]
  );

  const handleSmartTargetingSelectionOrderSyncChange = useCallback(
    (pending: boolean) => {
      // A selection update may be queued in the same render. The ref can
      // still contain the old value, so always enqueue the synchronization
      // result after that update.
      updateLevel({ smartTargetingSelectionOrderPending: pending });
    },
    [updateLevel]
  );

  const handleEnsureCampaignCreatedForCapacity = useCallback(
    async (signal?: AbortSignal) => {
      const current = campaignDataRef.current;
      if (current.uuid.trim()) {
        apiService.setAccessToken(accessToken || null);
        // The bundle/mode context only establishes which tag API to use. It
        // does not establish that sender, budget or other inputs are saved.
        const response = await apiService.updateCampaign(
          current.uuid,
          serializeCampaignPayload(current, {
            includeContent: false,
            includeBudget: current.budget.totalBudget > 0,
            finalize: false,
          }),
          signal
        );
        if (!response.success)
          return {
            success: false,
            errorCode: response.error?.code || 'CAMPAIGN_UPDATE_FAILED',
          };
        if (
          signal?.aborted ||
          campaignDataRef.current.uuid !== current.uuid ||
          getSmartTargetingCapacityContextKey(campaignDataRef.current) !==
            getSmartTargetingCapacityContextKey(current)
        ) {
          return { success: false, errorCode: 'CAMPAIGN_INPUTS_CHANGED' };
        }
        persistedCapacityInputsRef.current = {
          uuid: current.uuid,
          key: getSmartTargetingCapacityContextKey(current),
        };
        updateLevel(
          {
            smartTargetingCapacitySavedInputs: {
              campaignUuid: current.uuid,
              contextKey: getSmartTargetingCapacityContextKey(current),
            },
            smartTargetingSelectionDirty: false,
            smartTargetingScoreClassesDirty: false,
          },
          current.uuid
        );
        setPersistedCampaignContext({
          uuid: current.uuid,
          bundleId: current.segment.bundleId ?? null,
          audienceTargetingMethod: 'smart_targeting',
        });
        return {
          success: true,
          uuid: current.uuid,
          created: false,
          selectionPersisted: true,
        };
      }
      if (!campaignValidation.isStepCompleted(1)) {
        return { success: false, errorCode: 'INVALID_CAMPAIGN_DATA' };
      }

      apiService.setAccessToken(accessToken || null);
      const payload = serializeCampaignPayload(current, {
        includeBudget: current.budget.totalBudget > 0,
      });
      const response = await ensureCampaignCreated(() =>
        apiService.createCampaign(payload)
      );
      const uuid = response.data?.uuid?.trim();
      const id = response.data?.id;
      if (
        !response.success ||
        !uuid ||
        !Number.isInteger(id) ||
        (id ?? 0) < 1
      ) {
        return {
          success: false,
          errorCode:
            response.error?.code ||
            (response.success
              ? 'INVALID_RESPONSE'
              : 'CAMPAIGN_CREATION_FAILED'),
        };
      }

      if (
        signal?.aborted ||
        getSmartTargetingCapacityContextKey(campaignDataRef.current) !==
          getSmartTargetingCapacityContextKey(current)
      ) {
        return { success: false, errorCode: 'CAMPAIGN_INPUTS_CHANGED' };
      }
      persistedCapacityInputsRef.current = {
        uuid,
        key: getSmartTargetingCapacityContextKey(current),
      };
      updateLevel(
        {
          smartTargetingCapacitySavedInputs: {
            campaignUuid: uuid,
            contextKey: getSmartTargetingCapacityContextKey(current),
          },
          smartTargetingSelectionDirty: false,
          smartTargetingScoreClassesDirty: false,
        },
        uuid
      );
      setPersistedCampaignContext({
        uuid,
        bundleId: current.segment.bundleId ?? null,
        audienceTargetingMethod: 'smart_targeting',
      });

      return {
        success: true,
        uuid,
        created: true,
        selectionPersisted: true,
      };
    },
    [accessToken, campaignValidation, ensureCampaignCreated, updateLevel]
  );

  const handleSmartTargetingScoreClassesChange = useCallback(
    (scoreClasses: AudienceGrade[], source: 'local' | 'server') => {
      const current = campaignDataRef.current.segment;
      if (source === 'server' && scoreClasses.length === 0) {
        scoreClasses = ['A', 'B', 'C'];
      }
      const nextDirty = source === 'local';
      if (
        current.smartTargetingScoreClassesDirty === nextDirty &&
        JSON.stringify(current.smartTargetingScoreClasses || []) ===
          JSON.stringify(scoreClasses)
      ) {
        return;
      }
      updateLevel({
        smartTargetingScoreClasses: scoreClasses,
        smartTargetingScoreClassesDirty: nextDirty,
        smartTargetingTestSamplingInputsDirty: nextDirty,
      });
    },
    [updateLevel]
  );

  useSmartTargetingTestSamplingSync({
    campaignData,
    accessToken,
    enabled:
      isSmartTargetingTest &&
      canUseCampaignSmartTargetingApis &&
      campaignData.segment.smartTargetingAutoSelectionState == null &&
      !autoSelecting,
    updateLevel,
    showError: reportSamplingError,
  });

  const handleSmartTargetingCalculationChange = useCallback(
    (
      calculation: SmartTargetingCapacityCalculationResponse | null,
      source: 'lookup' | 'poll' | 'start' | 'stale',
      resultInputKey?: string
    ) => {
      const campaign = campaignDataRef.current;
      const current = campaign.segment;
      const currentKey = getSmartTargetingCapacityContextKey(campaign);
      const inputsMatch =
        resultInputKey === currentKey &&
        ((persistedCapacityInputsRef.current?.uuid === campaign.uuid &&
          persistedCapacityInputsRef.current.key === currentKey) ||
          (current.smartTargetingCapacitySavedInputs?.campaignUuid ===
            campaign.uuid &&
            current.smartTargetingCapacitySavedInputs.contextKey ===
              currentKey)) &&
        (!calculation ||
          getEffectiveScoreClassKey(calculation.selected_score_classes) ===
            getEffectiveScoreClassKey(current.smartTargetingScoreClasses));
      // A response for earlier inputs must never clear a newer invalidation.
      // An active job still owns the lock until it reaches a terminal status.
      const next =
        calculation &&
        !inputsMatch &&
        !isSmartTargetingCapacityActive(calculation)
          ? {
              ...calculation,
              status: 'recalculation_required',
              is_current: false,
              recalculation_required: true,
            }
          : calculation;
      const calculationIsCurrent =
        inputsMatch &&
        isCurrentUsableSmartTargetingCapacity(
          next,
          current.selectedTagIds,
          current.smartTargetingScoreClasses
        );
      if (
        JSON.stringify(current.smartTargetingCapacityCalculation ?? null) ===
          JSON.stringify(next) &&
        (!calculationIsCurrent ||
          current.smartTargetingExactCapacityRequired !== true)
      )
        return;
      updateLevel(
        {
          smartTargetingCapacityCalculation: next,
          ...(calculationIsCurrent
            ? {
                smartTargetingExactCapacityRequired: false,
                smartTargetingExactCapacityForceFreshCalculation: false,
                smartTargetingExactCapacityInvalidatedCalculationId: null,
                smartTargetingExactCapacityFreshCalculationId: null,
                smartTargetingExactCapacityInputKey:
                  getSmartTargetingExactCapacityInputKey(campaign),
              }
            : {}),
        },
        campaign.uuid
      );
    },
    [updateLevel]
  );

  const handleSegmentationModeChange = (
    mode: 'target-audience-excel-file' | 'levels' | 'smart-targeting'
  ) => {
    const modeSequence = targetingModeSequenceRef.current + 1;
    targetingModeSequenceRef.current = modeSequence;

    if (mode === 'levels') {
      setTargetAudienceExcelFileName(null);
      updateLevel({
        audienceTargetingMethod: 'standard',
        smartTargetingSelectionOrderPending: false,
      });
      return;
    }

    if (mode === 'smart-targeting') {
      setTargetAudienceExcelFileName(null);
      updateLevel({
        audienceTargetingMethod: 'smart_targeting',
        capacity: undefined,
        capacityTooLow: false,
      });

      const current = campaignDataRef.current;
      const canRestorePersistedSelection =
        Boolean(current.uuid) &&
        persistedCampaignContext?.uuid === current.uuid &&
        persistedCampaignContext.bundleId ===
          (current.segment.bundleId ?? null) &&
        current.segment.smartTargetingSelectionDirty !== true;

      if (canRestorePersistedSelection) {
        void apiService
          .getCampaignSmartTargetingSelection(current.uuid)
          .then(response => {
            const latest = campaignDataRef.current;
            if (
              targetingModeSequenceRef.current !== modeSequence ||
              latest.uuid !== current.uuid ||
              latest.segment.bundleId !== current.segment.bundleId ||
              !response.success ||
              !response.data
            ) {
              return;
            }

            const tagIds = Array.from(
              new Set(
                (response.data.selected_tag_ids || []).filter(
                  tagId => Number.isInteger(tagId) && tagId > 0
                )
              )
            );
            const selectedRawCapacity =
              typeof response.data.summary?.selected_raw_capacity ===
                'number' &&
              Number.isFinite(response.data.summary.selected_raw_capacity)
                ? Math.max(0, response.data.summary.selected_raw_capacity)
                : 0;
            handleSmartTargetingSelectionChange(
              tagIds,
              selectedRawCapacity,
              'server'
            );
          });
      }
      return;
    }

    updateLevel({
      audienceTargetingMethod: 'excel',
      smartTargetingSelectionOrderPending: false,
      targetAudienceExcelFileUuid:
        campaignData.segment.targetAudienceExcelFileUuid ?? '',
    });
    ensureDefaultLevelSelection();
  };

  const handleTargetAudienceExcelFileUpload = async (file: File) => {
    if (!isTargetAudienceExcelFile(file)) {
      showError(t.segmentationByTargetAudienceExcelFileInvalidType);
      return;
    }

    const uploadSequence = excelUploadSequenceRef.current + 1;
    excelUploadSequenceRef.current = uploadSequence;
    if (campaignData.segment.targetAudienceExcelFileUuid == null) {
      updateLevel({
        audienceTargetingMethod: 'excel',
        targetAudienceExcelFileUuid: '',
      });
    }
    setTargetAudienceExcelFileName(file.name);
    ensureDefaultLevelSelection();

    const uuid = await uploadMedia(file);
    if (
      excelUploadSequenceRef.current !== uploadSequence ||
      resolveAudienceTargetingMethod(campaignDataRef.current.segment) !==
        'excel'
    ) {
      return;
    }
    if (!uuid) {
      updateLevel({
        audienceTargetingMethod: 'excel',
        targetAudienceExcelFileUuid: '',
      });
      return;
    }

    updateLevel({
      audienceTargetingMethod: 'excel',
      targetAudienceExcelFileUuid: uuid,
    });
  };

  const handleTargetAudienceExcelFileClear = () => {
    excelUploadSequenceRef.current += 1;
    setTargetAudienceExcelFileName(null);
    updateLevel({
      audienceTargetingMethod: 'excel',
      targetAudienceExcelFileUuid: '',
    });
  };

  const handleLevel1Change = (value: string) => {
    setLevel1(value);
    setLevel2s([]);
    setLevel3s([]);

    updateLevel({
      level1: value,
      level2s: [],
      level3s: [],
      tags: [],
      capacity: 0,
      capacityTooLow: false,
    });
  };

  const handleLevel2Toggle = (l2: string) => {
    const removing = level2sRef.current.includes(l2);
    const nextLevel2s = removing
      ? level2sRef.current.filter(item => item !== l2)
      : [...level2sRef.current, l2];
    const removedLevel3s = removing
      ? getLevel3Options(audienceSpec || null, level1, l2).map(opt => opt.value)
      : [];
    const nextLevel3s = level3sRef.current.filter(
      item => !removedLevel3s.includes(item)
    );
    level2sRef.current = nextLevel2s;
    level3sRef.current = nextLevel3s;
    setLevel2s(nextLevel2s);
    setLevel3s(nextLevel3s);
    updateLevel({
      level2s: nextLevel2s,
      level3s: nextLevel3s,
      ...(removing ? { tags: [], capacity: 0, capacityTooLow: false } : {}),
    });
  };

  const handleLevel3Toggle = (l3: string) => {
    const nextLevel3s = level3sRef.current.includes(l3)
      ? level3sRef.current.filter(item => item !== l3)
      : [...level3sRef.current, l3];
    level3sRef.current = nextLevel3s;
    setLevel3s(nextLevel3s);
    updateLevel({
      level3s: nextLevel3s,
      tags: [],
      capacity: 0,
      capacityTooLow: false,
    });
  };

  const handlePlatformChange = (value: CampaignPlatform) => {
    const currentCampaign = campaignDataRef.current;
    if (currentCampaign.segment.platform === value) return;

    // Build the persisted version before updating React state. The serializer
    // omits empty optional fields, so the explicit empty values below are
    // required to clear targeting belonging to the previous platform.
    const nextCampaign: CampaignData = {
      ...currentCampaign,
      segment: {
        ...currentCampaign.segment,
        platform: value,
        audienceTargetingMethod: 'standard',
        level1: '',
        level2s: [],
        level3s: [],
        targetAudienceExcelFileUuid: null,
        tags: [],
        selectedTagIds: [],
        smartTargetingSelectedRawCapacity: 0,
        smartTargetingSelectionDirty: false,
        smartTargetingScoreClasses: ['A', 'B', 'C'],
        smartTargetingScoreClassesDirty: false,
        smartTargetingTestSamplingInputsDirty: false,
        smartTargetingCapacityCalculation: null,
        smartTargetingExactCapacityRequired: false,
        smartTargetingSortBy: '',
        smartTargetingSortDirection: 'desc',
        smartTargetingSelectionOrderPending: false,
        smartTargetingTestPreview: null,
        smartTargetingTestPreviewInputKey: null,
        smartTargetingTestPreviewStale: false,
        capacity: 0,
        capacityTooLow: false,
        audienceGrades: [],
        sex: '',
        city: [],
      },
      content: {
        ...currentCampaign.content,
        lineNumber: '',
        platformSettingsId: null,
        mediaUuid: null,
      },
    };

    targetingModeSequenceRef.current += 1;
    excelUploadSequenceRef.current += 1;
    setPlatform(value);
    setLevel1('');
    setLevel2s([]);
    setLevel3s([]);
    setGradeCapacities({ A: 0, B: 0, C: 0 });
    setAudienceGrades([]);
    setTargetAudienceExcelFileName(null);
    // Platform-specific settings selection from content step must be reset on platform switch.
    updateContent({
      lineNumber: '',
      platformSettingsId: null,
      mediaUuid: null,
    });
    updateLevel({
      platform: value,
      audienceTargetingMethod: 'standard',
      level1: '',
      level2s: [],
      level3s: [],
      targetAudienceExcelFileUuid: null,
      tags: [],
      selectedTagIds: [],
      smartTargetingSelectedRawCapacity: 0,
      smartTargetingSelectionDirty: false,
      smartTargetingScoreClasses: ['A', 'B', 'C'],
      smartTargetingScoreClassesDirty: false,
      smartTargetingTestSamplingInputsDirty: false,
      smartTargetingCapacityCalculation: null,
      smartTargetingExactCapacityRequired: false,
      smartTargetingSortBy: '',
      smartTargetingSortDirection: 'desc',
      smartTargetingSelectionOrderPending: false,
      smartTargetingTestPreview: null,
      smartTargetingTestPreviewInputKey: null,
      smartTargetingTestPreviewStale: false,
      capacity: 0,
      capacityTooLow: false,
      audienceGrades: [],
      sex: '',
      city: [],
    });

    if (currentCampaign.uuid.trim()) {
      const payload = {
        ...serializeCampaignPayload(nextCampaign, {
          includeContent: true,
          includeBudget: true,
          finalize: false,
        }),
        level1: '',
        level2s: [],
        level3s: [],
        tags: [],
        selected_tag_ids: [],
        audience_grades: [],
        sex: '',
        city: [],
      };
      void apiService.updateCampaign(currentCampaign.uuid, payload);
    }
  };

  const handleReset = () => {
    if (!hasLocalDraftCampaign()) return;
    setBundleTitleSearch('');
    targetingModeSequenceRef.current += 1;
    excelUploadSequenceRef.current += 1;

    // Keep form empty after reset instead of re-hydrating from last initiated campaign.
    lastInitiatedFetchedRef.current = true;
    lastInitiatedInFlightRef.current = false;

    setCampaignTitle('');
    setPlatform('sms');
    setLevel1('');
    setLevel2s([]);
    setLevel3s([]);
    setGradeCapacities({ A: 0, B: 0, C: 0 });
    setAudienceGrades([]);
    setTargetAudienceExcelFileName(null);

    resetCampaign();
  };

  const level1Options = getLevel1Options(audienceSpec || null);
  const level2Options = getLevel2Options(audienceSpec || null, level1);

  const segmentFields = (
    <fieldset disabled={selectionLocked} className='min-w-0 space-y-8'>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch'>
        {/* Bundle Info */}
        <div className='md:col-span-2'>
          <BundleInfoCard
            bundleId={campaignData.segment.bundleId}
            searchTerm={bundleTitleSearch}
            onSearchTermChange={setBundleTitleSearch}
            phase={campaignData.segment.phase}
            onBundleChange={handleBundleChange}
            onPhaseChange={handlePhaseChange}
            accessToken={accessToken}
            title={t.bundleInfoTitle}
            bundleLabel={t.bundle}
            bundlePlaceholder={t.bundlePlaceholder}
            bundleSearchPlaceholder={t.bundleSearchPlaceholder}
            bundleSearchEmpty={t.bundleSearchEmpty}
            selectedErrorLabel={t.bundleSelectionLoadError}
            selectedRetryLabel={t.bundleSelectionRetry}
            phaseLabel={t.phase}
            phasePlaceholder={t.phasePlaceholder}
            phaseTestLabel={t.phaseTest}
            phaseExecutionLabel={t.phaseExecution}
            loadingLabel={t.bundleLoading}
            errorLabel={t.bundleLoadError}
            emptyLabel={t.bundleEmpty}
            createLabel={t.bundleCreateAction}
          />
        </div>

        {/* Platform Selection */}
        <div className='md:col-span-2'>
          <PlatformSelectionCard
            title={t.platform}
            value={platform}
            onChange={handlePlatformChange}
            options={[
              { value: 'sms', label: t.platformSms },
              { value: 'rubika', label: t.platformRubika },
              { value: 'bale', label: t.platformBale },
              { value: 'splus', label: t.platformSplus },
            ]}
          />
        </div>

        {platform === 'sms' && (
          <div className='md:col-span-2'>
            <LineNumberCard
              value={campaignData.content.lineNumber || ''}
              options={lineNumberOptions}
              isLoading={isLoadingLineNumbers}
              error={lineNumbersError}
              onChange={value => updateContent({ lineNumber: value })}
              title={contentI18n[language].lineNumber}
              label={''}
              placeholder={contentI18n[language].lineNumberPlaceholder}
              helpText={''}
              priceFactorLabel={contentI18n[language].linePriceFactor}
              loadingText={contentI18n[language].lineLoading}
              emptyText={contentI18n[language].lineEmpty}
              unavailableText={contentI18n[language].lineUnavailable}
            />
          </div>
        )}
        {/* Campaign Title */}
        <div className='md:col-span-2'>
          <TitleCard
            title={campaignTitle || ''}
            onChange={handleCampaignTitleChange}
            label={t.campaignTitleLabel}
            placeholder={t.campaignTitlePlaceholder}
            validationMessage={t.campaignTitleValidation}
          />
        </div>

        <div className='md:col-span-2'>
          <div className='bg-white shadow-sm border border-gray-200 rounded-lg p-4'>
            <p className='text-sm font-medium text-gray-900 mb-3'>
              {t.segmentationMode}
            </p>
            <div className='flex flex-col gap-3 md:flex-row md:items-center md:gap-6'>
              <label className='inline-flex items-center gap-2 text-sm text-gray-700'>
                <input
                  type='radio'
                  name='segmentationMode'
                  checked={audienceTargetingMethod === 'standard'}
                  onChange={() => handleSegmentationModeChange('levels')}
                />
                <span>{t.segmentationByLevels}</span>
              </label>
              <label className='inline-flex items-center gap-2 text-sm text-gray-700'>
                <input
                  type='radio'
                  name='segmentationMode'
                  checked={isSmartTargetingMode}
                  onChange={() =>
                    handleSegmentationModeChange('smart-targeting')
                  }
                />
                <span>{t.segmentationBySmartTargeting}</span>
              </label>
              <label className='inline-flex items-center gap-2 text-sm text-gray-700'>
                <input
                  type='radio'
                  name='segmentationMode'
                  checked={isTargetAudienceExcelFileMode}
                  onChange={() =>
                    handleSegmentationModeChange('target-audience-excel-file')
                  }
                />
                <span>{t.segmentationByTargetAudienceExcelFile}</span>
              </label>
            </div>
          </div>
        </div>

        {isSmartTargetingMode ? (
          <div className='md:col-span-2'>
            <SmartTargetingTagsTable
              onAutoSelecting={handleAutoSelecting}
              onAutoSelectionStateChange={handleAutoSelectionStateChange}
              bundleId={campaignData.segment.bundleId}
              campaignUuid={campaignData.uuid || undefined}
              selectedTagIds={campaignData.segment.selectedTagIds || []}
              selectedRawCapacity={
                campaignData.segment.smartTargetingSelectedRawCapacity || 0
              }
              useCampaignEndpoints={canUseCampaignSmartTargetingApis}
              selectionIsDirty={
                campaignData.segment.smartTargetingSelectionDirty === true
              }
              preserveSelectionOrder={isSmartTargetingTest}
              initialSortBy={campaignData.segment.smartTargetingSortBy || ''}
              initialSortDirection={
                campaignData.segment.smartTargetingSortDirection || 'desc'
              }
              onSortChange={handleSmartTargetingSortChange}
              onSelectionOrderSyncChange={
                handleSmartTargetingSelectionOrderSyncChange
              }
              onSelectionChange={handleSmartTargetingSelectionChange}
              copy={t.smartTargeting}
            />
            {isSmartTargetingTest ? (
              <SmartTargetingTestSamplingConfiguration
                selectedTagCount={
                  campaignData.segment.selectedTagIds?.length ?? 0
                }
                sampleSizePerTag={campaignData.segment.sampleSizePerTag ?? 0}
                selectedScoreClasses={
                  campaignData.segment.smartTargetingScoreClasses || []
                }
                onSampleSizeChange={value =>
                  updateLevel({
                    sampleSizePerTag: value,
                    smartTargetingTestSamplingInputsDirty: true,
                  })
                }
                onScoreClassesChange={value =>
                  handleSmartTargetingScoreClassesChange(value, 'local')
                }
                copy={t.smartTargeting.testPreview}
              />
            ) : null}
            <SmartTargetingExactCapacity
              inputKey={capacityInputKey}
              inputsArePersisted={capacityInputsArePersisted}
              onStartPendingChange={onCapacityStartPending}
              campaignUuid={campaignData.uuid || undefined}
              selectedTagIds={campaignData.segment.selectedTagIds || []}
              selectedRawCapacity={
                campaignData.segment.smartTargetingSelectedRawCapacity || 0
              }
              selectionIsDirty={
                campaignData.segment.smartTargetingSelectionDirty === true
              }
              selectedScoreClasses={
                campaignData.segment.smartTargetingScoreClasses || []
              }
              scoreClassesAreDirty={
                campaignData.segment.smartTargetingScoreClassesDirty === true
              }
              initialCalculation={
                campaignData.segment.smartTargetingCapacityCalculation
              }
              canCreateCampaign={campaignValidation.isStepCompleted(1)}
              preserveSelectionOrder={isSmartTargetingTest}
              selectionOrderIsPending={
                autoSelecting ||
                (isSmartTargetingTest &&
                  campaignData.segment.smartTargetingSelectionOrderPending ===
                    true)
              }
              showScoreClassSelector={!isSmartTargetingTest}
              syncScoreClassesFromCalculation={!isSmartTargetingTest}
              ensureCampaignCreated={handleEnsureCampaignCreatedForCapacity}
              onSelectionPersisted={handleCapacitySelectionPersisted}
              onScoreClassesChange={handleSmartTargetingScoreClassesChange}
              onCalculationChange={handleSmartTargetingCalculationChange}
              copy={t.smartTargeting.exactCapacity}
            />
            {(campaignData.segment.selectedTagIds?.length ?? 0) === 0 ? (
              <p className='mt-2 text-sm text-red-600'>
                {t.smartTargeting.validationRequired}
              </p>
            ) : !isSmartTargetingTest &&
              (campaignData.segment.smartTargetingSelectedRawCapacity ?? 0) <
                500 ? (
              <p className='mt-2 text-sm text-red-600'>{t.capacityTooLow}</p>
            ) : null}
          </div>
        ) : isTargetAudienceExcelFileMode ? (
          <div className='md:col-span-2'>
            <TargetAudienceExcelFileUploadCard
              label={t.segmentationByTargetAudienceExcelFileTitle}
              help={t.segmentationByTargetAudienceExcelFileHelp}
              sampleFileHref='/sample-target-audience-uids.xls'
              sampleFileLabel={
                t.segmentationByTargetAudienceExcelFileSampleDownload
              }
              uploadingLabel={t.segmentationByTargetAudienceExcelFileUploading}
              uploadedLabel={t.segmentationByTargetAudienceExcelFileUploaded}
              removeLabel={t.segmentationByTargetAudienceExcelFileRemove}
              fileName={targetAudienceExcelFileName}
              isUploading={isUploading}
              onUpload={handleTargetAudienceExcelFileUpload}
              onClear={handleTargetAudienceExcelFileClear}
            />
            {!isUploading &&
              (!campaignData.segment.targetAudienceExcelFileUuid ||
                !campaignData.segment.targetAudienceExcelFileUuid.trim()) && (
                <p className='text-sm text-red-600 mt-2'>
                  {t.segmentationByTargetAudienceExcelFileRequired}
                </p>
              )}
            {specError && (
              <p className='text-sm text-red-600 mt-2'>{specError}</p>
            )}
          </div>
        ) : (
          <>
            {/* Level 1 Selection */}
            <div className='md:col-span-2'>
              {specError ? (
                <div className='text-sm text-red-600'>{specError}</div>
              ) : loadingSpec ? (
                <div className='text-sm text-gray-600'>{t.loading}</div>
              ) : (
                <LevelOneCard
                  label={t.level1Label || 'Level 1'}
                  labelDescription={t.level1Description || ''}
                  placeholder={t.level1Placeholder || 'Select Level 1'}
                  options={level1Options}
                  value={level1}
                  onChange={handleLevel1Change}
                />
              )}
            </div>

            {/* Level 2 and Level 3 Selection */}
            {level1 && !specError && !loadingSpec && (
              <div className='md:col-span-2'>
                <LevelTwoCard
                  spec={audienceSpec || null}
                  level1={level1}
                  label={t.level2Label}
                  help={t.level2Help}
                  options={level2Options}
                  selectedLevel2s={level2s}
                  selectedLevel3s={level3s}
                  onToggleLevel2={handleLevel2Toggle}
                  onToggleLevel3={handleLevel3Toggle}
                  validationMessage={t.level2Validation}
                />
                <SegmentPriceFactorsCard
                  level3s={level3s}
                  segmentPriceFactors={segmentPriceFactors}
                  label={t.segmentPriceFactors}
                  notSetLabel={t.notSet}
                />
                {level3s.length > 0 && (
                  <AudienceGradeCard
                    title={t.audienceGradeTitle}
                    gradeALabel={t.audienceGradeA}
                    gradeBLabel={t.audienceGradeB}
                    gradeCLabel={t.audienceGradeC}
                    selectedGrades={audienceGrades}
                    gradeCapacities={gradeCapacities}
                    onChange={handleAudienceGradesChange}
                    unitsLabel={t.users}
                  />
                )}
              </div>
            )}

            {/* Capacity Display — sum of selected grade capacities */}
            <div className='md:col-span-2'>
              <CapacityCard
                title={t.campaignCapacity}
                help={t.campaignCapacityHelp}
                isLoading={false}
                capacity={audienceGrades.reduce(
                  (sum, g) => sum + gradeCapacities[g],
                  0
                )}
                fallbackCapacity={audienceGrades.reduce(
                  (sum, g) => sum + gradeCapacities[g],
                  0
                )}
                unitsLabel={t.users}
                calculatingLabel={t.calculating}
                notSetLabel={t.notSet}
                lowCapacityLabel={t.capacityTooLow}
                error={null}
              />
            </div>
          </>
        )}

        <div className='md:col-span-2 flex items-center'>
          <Button
            variant='outline'
            onClick={handleReset}
            disabled={isCampaignCreationPending}
          >
            {t.reset}
          </Button>
        </div>
      </div>
    </fieldset>
  );

  return (
    <>
      {campaignData.segment.smartTargetingAutoSelectionState ===
        'uncertain' && (
        <div
          role='alert'
          className='mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700'
        >
          <p>{t.smartTargeting.autoSelectionUncertain}</p>
          <Button variant='outline' className='mt-3' onClick={handleReset}>
            {t.reset}
          </Button>
        </div>
      )}
      {capacityRecoveryError && (
        <div
          role='alert'
          className='mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700'
        >
          <p>
            {getErrorMessage(
              capacityRecoveryError,
              language,
              t.smartTargeting.exactCapacity.fetchError
            )}
          </p>
          <div className='mt-3 flex gap-3'>
            <Button
              variant='outline'
              onClick={retryCapacityLookup}
              disabled={capacityLookupPending}
            >
              {t.smartTargeting.retry}
            </Button>
            <Button variant='outline' onClick={handleReset}>
              {t.reset}
            </Button>
          </div>
        </div>
      )}
      {segmentFields}
    </>
  );
};

export default LevelStep;
