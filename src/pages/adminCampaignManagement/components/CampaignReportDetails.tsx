import React, { useCallback, useEffect, useState } from 'react';
import adminApi from '../../../services/adminApi';
import { AdminGetCampaignResponse } from '../../../types/admin';
import { BundleListItem } from '../../../types/bundle';
import { CampaignActionMetric } from '../../../types/campaign';
import { getReportsCopy } from '../../reports/translations';
import { downloadBlob } from '../../wallet/utils/download';
import {
  LINK_PLACEHOLDER,
  normalizeLinkPlaceholder,
} from '../../../utils/campaignUtils';
import ReportSmartTargetingTagsTable, {
  ReportSelectedTagsSummary,
} from '../../reports/components/ReportSmartTargetingTagsTable';
import {
  ReportField,
  ReportFieldGrid,
  ReportSection,
} from '../../reports/components/reportDetails/ReportModalPrimitives';
import {
  formatDisplayValue,
  formatNumberValue,
  formatPercentValue,
  joinValues,
  toNumericValue,
} from '../../reports/components/reportDetails/reportDetailsUtils';

interface Props {
  campaign: AdminGetCampaignResponse;
  language: string;
  formatDateTime: (value?: string | null) => string;
  resolveStatusLabel: (status?: string | null) => string;
}

type LoadState<T> = { data: T | null; loading: boolean; failed: boolean };
const empty = <T,>(): LoadState<T> => ({
  data: null,
  loading: false,
  failed: false,
});

const CampaignReportDetails: React.FC<Props> = ({
  campaign,
  language,
  formatDateTime,
  resolveStatusLabel,
}) => {
  const copy = getReportsCopy(language);
  const t = copy.modal;
  const fa = language === 'fa';
  const [bundle, setBundle] = useState<LoadState<BundleListItem>>(empty);
  const [metrics, setMetrics] =
    useState<LoadState<CampaignActionMetric>>(empty);
  const [media, setMedia] =
    useState<LoadState<{ url: string; type: string }>>(empty);
  const [tagSummary, setTagSummary] =
    useState<ReportSelectedTagsSummary | null>(null);
  const [exporting, setExporting] = useState<'report' | 'click' | null>(null);
  const [exportError, setExportError] = useState('');
  const onTagSummary = useCallback(
    (value: ReportSelectedTagsSummary | null) => setTagSummary(value),
    []
  );
  const loadAdminTags = useCallback<
    NonNullable<
      React.ComponentProps<typeof ReportSmartTargetingTagsTable>['loadTags']
    >
  >(
    (_bundleId, params, signal) =>
      adminApi.listBundleSmartTargetingTags(campaign.id, params, signal),
    [campaign.id]
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setBundle(
      campaign.bundle_id
        ? { data: null, loading: true, failed: false }
        : empty()
    );
    if (campaign.bundle_id) {
      adminApi
        .getCampaignBundle(campaign.id, controller.signal)
        .then(result => {
          if (active)
            setBundle({
              data: result.success ? result.data?.item || null : null,
              loading: false,
              failed: !result.success || !result.data?.item,
            });
        })
        .catch(() => {
          if (active) setBundle({ data: null, loading: false, failed: true });
        });
    }
    return () => {
      active = false;
      controller.abort();
    };
  }, [campaign.id, campaign.bundle_id]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setMetrics(
      campaign.id ? { data: null, loading: true, failed: false } : empty()
    );
    if (campaign.id) {
      adminApi
        .getCampaignActionMetrics(campaign.id, controller.signal)
        .then(result => {
          if (active)
            setMetrics({
              data: result.success ? result.data || null : null,
              loading: false,
              failed: !result.success || !result.data,
            });
        })
        .catch(() => {
          if (active) setMetrics({ data: null, loading: false, failed: true });
        });
    }
    return () => {
      active = false;
      controller.abort();
    };
  }, [campaign.id]);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    setMedia(
      campaign.media_uuid
        ? { data: null, loading: true, failed: false }
        : empty()
    );
    if (campaign.media_uuid) {
      adminApi
        .previewMultimediaByAdmin(campaign.media_uuid)
        .then(result => {
          if (!active) return;
          if (!result.success || !result.blob) {
            setMedia({ data: null, loading: false, failed: true });
            return;
          }
          objectUrl = URL.createObjectURL(result.blob);
          setMedia({
            data: { url: objectUrl, type: result.blob.type },
            loading: false,
            failed: false,
          });
        })
        .catch(() => {
          if (active) setMedia({ data: null, loading: false, failed: true });
        });
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [campaign.media_uuid]);

  const targeting = campaign.audience_targeting_method;
  const activeSummary =
    tagSummary?.campaignUuid === campaign.uuid &&
    tagSummary.bundleId === campaign.bundle_id
      ? tagSummary.summary
      : null;
  const targetingLabel =
    targeting === 'standard'
      ? t.segmentationMethodLevels
      : targeting === 'smart_targeting'
        ? t.segmentationMethodSmartTargeting
        : targeting === 'excel'
          ? t.segmentationMethodExcelFile
          : '-';
  const budget = toNumericValue(campaign.budget);
  const records = toNumericValue(campaign.statistics?.aggregatedTotalRecords);
  const delivered = toNumericValue(campaign.statistics?.aggregatedTotalSent);
  const deliveredCost =
    budget !== null && delivered !== null && records !== null && records > 0
      ? (budget * delivered) / records
      : null;
  const unavailable = fa
    ? 'دریافت اطلاعات ناموفق بود.'
    : 'Could not load details.';
  const phase =
    campaign.phase === 'test'
      ? copy.phaseTest
      : campaign.phase === 'execution'
        ? copy.phaseExecution
        : formatDisplayValue(campaign.phase);
  const platform = campaign.platform || 'sms';
  const hasAdlink = Boolean(campaign.adlink?.trim());
  const normalizedContent = campaign.content
    ? normalizeLinkPlaceholder(campaign.content)
    : '';
  const previewLink = campaign.short_link_domain?.trim()
    ? `${campaign.short_link_domain.trim()}/xxxxxx`
    : campaign.adlink?.trim().replace(/\{uid\}/g, 'xxxxxx') || '';
  const renderedContent = hasAdlink
    ? normalizedContent.split(LINK_PLACEHOLDER).join(previewLink)
    : normalizedContent;
  const platformName =
    copy.platforms[platform as keyof typeof copy.platforms] || platform;
  const exportReport = async (kind: 'report' | 'click') => {
    if (exporting) return;
    setExporting(kind);
    setExportError('');
    try {
      const response = await adminApi.exportCampaignReport(campaign.id, kind);
      if (!response.success || !response.blob) {
        const code = response.message.toUpperCase();
        setExportError(
          [
            'NOT_FOUND',
            'CAMPAIGN_NOT_FOUND',
            'AUDIENCE_REPORT_NOT_AVAILABLE',
          ].includes(code)
            ? kind === 'click'
              ? t.clickReportNotFound
              : t.exportNotFound
            : code === 'FORBIDDEN'
              ? t.exportForbidden
              : code === 'UNAUTHORIZED'
                ? t.exportUnauthorized
                : t.exportError
        );
        return;
      }
      downloadBlob(
        response.blob,
        response.filename ||
          (kind === 'report'
            ? `campaign_report_${campaign.uuid}.xlsx`
            : `campaign_click_report_${campaign.uuid}.csv`)
      );
    } catch {
      setExportError(t.exportError);
    } finally {
      setExporting(null);
    }
  };

  return (
    <>
      <ReportSection title={t.comment}>
        <ReportFieldGrid>
          <ReportField
            label={t.comment}
            value={formatDisplayValue(campaign.comment)}
            fullWidth
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection
        title={t.bundleSection}
        description={
          bundle.loading
            ? t.bundleLoading
            : bundle.failed
              ? unavailable
              : undefined
        }
      >
        <ReportFieldGrid>
          <ReportField
            label={t.bundleTitle}
            value={formatDisplayValue(
              bundle.data?.title || campaign.bundle_title
            )}
          />
          <ReportField label={t.phase} value={phase} />
          <ReportField
            label={t.bundleObjective}
            value={formatDisplayValue(bundle.data?.objective)}
          />
          <ReportField
            label={t.bundlePersona}
            value={formatDisplayValue(bundle.data?.target_audience_persona)}
          />
          <ReportField
            label={t.bundleTargetCustomerName}
            value={formatDisplayValue(bundle.data?.target_customer_name)}
          />
          <ReportField
            label={t.bundleCategory}
            value={formatDisplayValue(bundle.data?.job_category)}
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection title={t.campaignSection}>
        <ReportFieldGrid>
          <ReportField
            label={copy.table.campaignTitle}
            value={formatDisplayValue(campaign.title)}
          />
          <ReportField
            label={copy.table.createdAt}
            value={formatDateTime(campaign.created_at)}
          />
          <ReportField
            label={t.scheduleAt}
            value={formatDateTime(campaign.scheduleat)}
          />
          <ReportField
            label={t.updatedAt}
            value={formatDateTime(campaign.updated_at)}
          />
          <ReportField
            label={copy.table.status}
            value={resolveStatusLabel(campaign.status)}
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection title={t.segmentationSection}>
        <ReportFieldGrid>
          <ReportField label={t.segmentationMethod} value={targetingLabel} />
          {targeting === 'standard' && (
            <>
              <ReportField
                label={t.level1}
                value={formatDisplayValue(campaign.level1)}
              />
              <ReportField
                label={t.level2}
                value={joinValues(campaign.level2s)}
              />
              <ReportField
                label={t.level3v2}
                value={joinValues(campaign.level3s)}
              />
              <ReportField
                label={t.subsegments}
                value={joinValues(campaign.tags)}
              />
            </>
          )}
          {targeting === 'excel' && (
            <ReportField
              label={t.excelFileUuid}
              value={formatDisplayValue(
                campaign.target_audience_excel_file_uuid
              )}
            />
          )}
          {targeting === 'smart_targeting' && (
            <>
              <ReportField
                label={t.selectedTagCount}
                value={formatNumberValue(activeSummary?.selected_tag_count)}
              />
              <ReportField
                label={t.selectedRawCapacity}
                value={formatNumberValue(activeSummary?.selected_raw_capacity)}
              />
            </>
          )}
          <ReportField
            label={t.segmentPriceFactor}
            value={formatNumberValue(campaign.segment_price_factor, {
              maximumFractionDigits: 2,
            })}
          />
          <ReportField
            label={t.audienceGrades}
            value={joinValues(campaign.audience_grades)}
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection title={t.platformSection}>
        <ReportFieldGrid>
          <ReportField label={t.platform} value={platformName} />
          <ReportField
            label={t.lineNumber}
            value={formatDisplayValue(
              platform === 'sms'
                ? campaign.line_number
                : campaign.platform_settings_name
            )}
          />
          <ReportField
            label={platform === 'sms' ? t.linePriceFactor : t.platformBasePrice}
            value={formatNumberValue(
              platform === 'sms'
                ? campaign.line_number_price_factor
                : campaign.platform_base_price
            )}
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection title={t.contentSection}>
        <ReportFieldGrid>
          <ReportField
            label={copy.table.text}
            value={
              <p className='whitespace-pre-wrap break-words'>
                {renderedContent
                  ? platform === 'sms'
                    ? `${renderedContent}\nلغو۱۱`
                    : renderedContent
                  : '-'}
              </p>
            }
            fullWidth
          />
          <ReportField
            label={t.attachedMedia}
            fullWidth
            value={
              !campaign.media_uuid ? (
                t.mediaPreviewEmpty
              ) : media.loading ? (
                t.mediaPreviewLoading
              ) : media.failed || !media.data ? (
                t.mediaPreviewFailed
              ) : media.data.type.startsWith('video/') ? (
                <video
                  controls
                  src={media.data.url}
                  className='max-h-80 w-full'
                />
              ) : (
                <img
                  src={media.data.url}
                  alt={t.attachedMedia}
                  className='max-h-80 w-full object-contain'
                />
              )
            }
          />
          <ReportField
            label={t.adlink}
            value={
              campaign.adlink ? (
                <a
                  className='break-all text-primary-700 underline'
                  href={campaign.adlink}
                  target='_blank'
                  rel='noopener noreferrer'
                >
                  {campaign.adlink}
                </a>
              ) : (
                '-'
              )
            }
          />
          <ReportField
            label={t.shortLinkDomain}
            value={
              campaign.adlink
                ? formatDisplayValue(campaign.short_link_domain)
                : '-'
            }
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection title={t.budgetSection}>
        <ReportFieldGrid>
          <ReportField
            label={t.numAudience}
            value={formatNumberValue(campaign.num_audience)}
          />
          <ReportField
            label={t.budget}
            value={formatNumberValue(campaign.budget)}
          />
          <ReportField
            label={t.refund}
            value={formatNumberValue(
              campaign.statistics?.undeliveredRefundAmount
            )}
          />
          <ReportField
            label={t.campaignCost}
            value={formatNumberValue(deliveredCost, {
              maximumFractionDigits: 2,
            })}
          />
        </ReportFieldGrid>
      </ReportSection>
      <ReportSection
        title={t.performanceSection}
        description={
          metrics.loading
            ? fa
              ? 'در حال دریافت عملکرد...'
              : 'Loading performance...'
            : metrics.failed
              ? unavailable
              : undefined
        }
      >
        {
          <div className='mb-4 flex flex-wrap gap-2'>
            {
              <button
                type='button'
                className='rounded border px-3 py-2 text-sm'
                disabled={Boolean(exporting)}
                onClick={() => exportReport('report')}
              >
                {exporting === 'report' ? t.exportingReport : t.exportReport}
              </button>
            }
            {campaign.adlink?.trim() && (
              <button
                type='button'
                className='rounded border px-3 py-2 text-sm'
                disabled={Boolean(exporting)}
                onClick={() => exportReport('click')}
              >
                {exporting === 'click'
                  ? t.exportingClickReport
                  : t.exportClickReport}
              </button>
            )}
          </div>
        }
        {exportError && (
          <p role='alert' className='mb-4 text-sm text-red-600'>
            {exportError}
          </p>
        )}
        <ReportFieldGrid>
          <ReportField
            label={t.totalSentRecords}
            value={formatNumberValue(records)}
          />
          <ReportField
            label={t.totalSentSuccessfully}
            value={formatNumberValue(delivered ?? campaign.total_delivered)}
          />
          <ReportField
            label={t.totalClicks}
            value={formatNumberValue(campaign.total_clicks)}
          />
          <ReportField
            label={t.actionCount}
            value={formatNumberValue(metrics.data?.action_count)}
          />
          <ReportField
            label={t.clickRate}
            value={formatPercentValue(campaign.click_rate)}
          />
          <ReportField
            label={t.campaignAtr}
            value={formatPercentValue(metrics.data?.campaign_atr)}
          />
        </ReportFieldGrid>
        {targeting === 'smart_targeting' && (
          <ReportSmartTargetingTagsTable
            key={`${campaign.uuid}:${campaign.bundle_id ?? 'none'}`}
            campaignUuid={campaign.uuid}
            bundleId={campaign.bundle_id}
            accessToken={adminApi.getAccessToken()}
            loadTags={loadAdminTags}
            onSelectionSummary={onTagSummary}
          />
        )}
      </ReportSection>
    </>
  );
};

export default CampaignReportDetails;
