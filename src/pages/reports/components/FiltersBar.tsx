import React, { useEffect, useRef, useState } from 'react';
import DatePicker from 'react-multi-date-picker';
import DateObject from 'react-date-object';
import TimePicker from 'react-multi-date-picker/plugins/time_picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';
import {
  CampaignPlatform,
  ListSMSCampaignsParams,
} from '../../../types/campaign';
import { ReportsCopy } from '../translations';
import { useCampaignBundlePages } from '../../../components/campaign/content/useCampaignBundlePages';

export type ReportsOrderBy = NonNullable<ListSMSCampaignsParams['orderby']>;
export type ReportsPhaseFilter = ListSMSCampaignsParams['phase'] | '';
export type ReportsStatusFilter = ListSMSCampaignsParams['status'] | '';

interface FiltersBarProps {
  language: 'en' | 'fa';
  campaignTitleInput: string;
  onCampaignTitleChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  orderBy: ReportsOrderBy;
  onOrderChange: (order: ReportsOrderBy) => void;
  bundleIdFilter: number | null;
  onBundleIdChange: (id: number | null) => void;
  phaseFilter: ReportsPhaseFilter;
  onPhaseChange: (phase: ReportsPhaseFilter) => void;
  statusFilter: ReportsStatusFilter;
  onStatusChange: (status: ReportsStatusFilter) => void;
  platformFilter: CampaignPlatform | '';
  onPlatformChange: (platform: CampaignPlatform | '') => void;
  startDate: string;
  onStartDateChange: (value: string) => void;
  endDate: string;
  onEndDateChange: (value: string) => void;
  bulkHideMode: boolean;
  onBulkHideModeChange: (enabled: boolean) => void;
  bulkUnhideMode: boolean;
  onBulkUnhideModeChange: (enabled: boolean) => void;
  bulkClickReportMode: boolean;
  onBulkClickReportModeChange: (enabled: boolean) => void;
  showHiddenCampaigns: boolean;
  onShowHiddenCampaignsChange: (enabled: boolean) => void;
  accessToken: string | null;
  copy: ReportsCopy;
}

const FiltersBar: React.FC<FiltersBarProps> = ({
  language,
  campaignTitleInput,
  onCampaignTitleChange,
  orderBy,
  onOrderChange,
  bundleIdFilter,
  onBundleIdChange,
  phaseFilter,
  onPhaseChange,
  statusFilter,
  onStatusChange,
  platformFilter,
  onPlatformChange,
  startDate,
  onStartDateChange,
  endDate,
  onEndDateChange,
  bulkHideMode,
  onBulkHideModeChange,
  bulkUnhideMode,
  onBulkUnhideModeChange,
  bulkClickReportMode,
  onBulkClickReportModeChange,
  showHiddenCampaigns,
  onShowHiddenCampaignsChange,
  accessToken,
  copy,
}) => {
  const [bundleMenuOpen, setBundleMenuOpen] = useState(false);
  const bundleMenuRef = useRef<HTMLDivElement>(null);
  const [bundleTitleSearch, setBundleTitleSearch] = useState('');
  useEffect(() => {
    if (!bundleMenuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!bundleMenuRef.current?.contains(event.target as Node)) {
        setBundleMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () =>
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [bundleMenuOpen]);
  const {
    options: bundleOptions,
    selected: selectedBundle,
    loading: bundlesLoading,
    failed: bundlesFailed,
    selectedFailed,
    selectedLoading,
    retrySelected,
    hasMore,
    load: loadMore,
  } = useCampaignBundlePages(accessToken, bundleIdFilter, bundleTitleSearch);
  const isFa = language === 'fa';

  const selectCls =
    'w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500';
  const fieldCls = 'flex min-w-0 flex-col gap-1';
  const dateValueToPickerValue = (value: string) =>
    value ? new Date(value) : '';

  const toUtcIsoString = (value: DateObject) => {
    const normalizedValue = new DateObject({
      year: value.year,
      month: value.month.number,
      day: value.day,
      hour: value.hour,
      minute: value.minute,
      second: value.second,
      millisecond: value.millisecond,
      calendar: isFa ? persian : gregorian,
      locale: isFa ? persian_fa : gregorian_en,
    });

    if (isFa) {
      normalizedValue.convert(gregorian, gregorian_en);
    }

    const localDate = normalizedValue.toDate();
    if (Number.isNaN(localDate.getTime())) {
      throw new Error('Invalid report date filter');
    }
    return localDate.toISOString();
  };

  const handleDateChange =
    (onChange: (value: string) => void) => (value: DateObject | null) => {
      if (!value) {
        onChange('');
        return;
      }

      try {
        onChange(toUtcIsoString(value));
      } catch {
        onChange('');
      }
    };

  return (
    // Keep date-picker layers inside the filters and below report dialogs.
    <div className='relative z-20 mb-6 space-y-4'>
      <div>
        <h1 className='text-2xl font-bold text-gray-900'>{copy.title}</h1>
      </div>

      <div className='relative z-20 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4'>
        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByBundle}
          </label>
          <div className='relative' ref={bundleMenuRef}>
            <button
              type='button'
              className={`${selectCls} text-start`}
              disabled={bundlesLoading && !bundleOptions.length}
              onClick={() => setBundleMenuOpen(open => !open)}
            >
              {bundleIdFilter == null
                ? bundlesLoading && !bundleOptions.length
                  ? copy.bundleLoading
                  : copy.bundleAll
                : selectedBundle?.label || String(bundleIdFilter)}
            </button>
            {selectedLoading && (
              <p role='status' className='mt-2 text-sm'>
                {copy.bundleLoading}
              </p>
            )}
            {selectedFailed && (
              <div role='alert' className='mt-2 text-sm text-red-700'>
                <p>{copy.bundleSelectionLoadError}</p>
                <button
                  type='button'
                  onClick={retrySelected}
                  disabled={selectedLoading}
                  className='underline'
                >
                  {copy.bundleSelectionRetry}
                </button>
              </div>
            )}
            {bundleMenuOpen && (
              <div
                role='listbox'
                className='absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg'
                onScroll={event => {
                  const list = event.currentTarget;
                  if (
                    hasMore &&
                    !bundlesLoading &&
                    !bundlesFailed &&
                    list.scrollTop + list.clientHeight >= list.scrollHeight - 8
                  )
                    void loadMore();
                }}
              >
                <input
                  type='search'
                  value={bundleTitleSearch}
                  onChange={event => setBundleTitleSearch(event.target.value)}
                  placeholder={copy.bundleSearchPlaceholder}
                  aria-label={copy.bundleSearchPlaceholder}
                  className='sticky top-0 z-10 w-full border-b bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500'
                />
                <button
                  type='button'
                  role='option'
                  aria-selected={bundleIdFilter == null}
                  className='block w-full px-3 py-2 text-start text-sm hover:bg-gray-50'
                  onClick={() => {
                    onBundleIdChange(null);
                    setBundleMenuOpen(false);
                  }}
                >
                  {copy.bundleAll}
                </button>
                {bundleOptions.map(option => (
                  <button
                    key={option.value}
                    type='button'
                    role='option'
                    aria-selected={Number(option.value) === bundleIdFilter}
                    className='block w-full px-3 py-2 text-start text-sm hover:bg-gray-50'
                    onClick={() => {
                      onBundleIdChange(Number(option.value));
                      setBundleMenuOpen(false);
                    }}
                  >
                    {option.label}
                  </button>
                ))}
                {bundlesFailed && (
                  <div role='alert' className='px-3 py-2 text-sm text-red-700'>
                    <p>{copy.bundleLoadError}</p>
                    <button type='button' onClick={() => void loadMore()}>
                      {copy.bundleRetry}
                    </button>
                  </div>
                )}
                {!bundlesLoading &&
                  !bundlesFailed &&
                  bundleOptions.length === 0 && (
                    <p
                      role='status'
                      className='px-3 py-2 text-sm text-gray-500'
                    >
                      {copy.bundleSearchEmpty}
                    </p>
                  )}
                {bundlesLoading && (
                  <div
                    role='status'
                    className='px-3 py-2 text-sm text-gray-500'
                  >
                    {copy.bundleLoading}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByCampaign}
          </label>
          <input
            type='text'
            value={campaignTitleInput}
            onChange={onCampaignTitleChange}
            placeholder={copy.campaignFilterPlaceholder}
            className={selectCls}
          />
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByPhase}
          </label>
          <select
            value={phaseFilter}
            onChange={e => onPhaseChange(e.target.value as ReportsPhaseFilter)}
            className={selectCls}
          >
            <option value=''>{copy.phaseAll}</option>
            <option value='execution'>{copy.phaseExecution}</option>
            <option value='test'>{copy.phaseTest}</option>
          </select>
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByStatus}
          </label>
          <select
            value={statusFilter}
            onChange={e =>
              onStatusChange(e.target.value as ReportsStatusFilter)
            }
            className={selectCls}
          >
            <option value=''>{copy.statusAll}</option>
            <option value='initiated'>{copy.statuses.initiated}</option>
            <option value='in-progress'>{copy.statuses['in-progress']}</option>
            <option value='waiting-for-approval'>
              {copy.statuses['waiting-for-approval']}
            </option>
            <option value='approved'>{copy.statuses.approved}</option>
            <option value='rejected'>{copy.statuses.rejected}</option>
            <option value='running'>{copy.statuses.running}</option>
            <option value='cancelled'>{copy.statuses.cancelled}</option>
            <option value='cancelled-by-admin'>
              {copy.statuses['cancelled-by-admin']}
            </option>
            <option value='expired'>{copy.statuses.expired}</option>
            <option value='executed'>{copy.statuses.executed}</option>
          </select>
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByPlatform}
          </label>
          <select
            value={platformFilter}
            onChange={e =>
              onPlatformChange((e.target.value || '') as CampaignPlatform | '')
            }
            className={selectCls}
          >
            <option value=''>{copy.platformAll}</option>
            <option value='sms'>{copy.platforms.sms}</option>
            <option value='rubika'>{copy.platforms.rubika}</option>
            <option value='bale'>{copy.platforms.bale}</option>
            <option value='splus'>{copy.platforms.splus}</option>
          </select>
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByStartDate}
          </label>
          <DatePicker
            calendar={isFa ? persian : gregorian}
            locale={isFa ? persian_fa : gregorian_en}
            plugins={[
              <TimePicker
                hideSeconds={false}
                className='campaign-time-picker-24h'
              />,
            ]}
            value={dateValueToPickerValue(startDate)}
            onChange={handleDateChange(onStartDateChange)}
            format='YYYY/MM/DD HH:mm:ss'
            inputClass={selectCls}
            containerClassName='campaign-date-picker'
            placeholder={copy.startDatePlaceholder}
          />
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.filterByEndDate}
          </label>
          <DatePicker
            calendar={isFa ? persian : gregorian}
            locale={isFa ? persian_fa : gregorian_en}
            plugins={[
              <TimePicker
                hideSeconds={false}
                className='campaign-time-picker-24h'
              />,
            ]}
            value={dateValueToPickerValue(endDate)}
            onChange={handleDateChange(onEndDateChange)}
            format='YYYY/MM/DD HH:mm:ss'
            inputClass={selectCls}
            containerClassName='campaign-date-picker'
            placeholder={copy.endDatePlaceholder}
          />
        </div>

        <div className={fieldCls}>
          <label className='text-sm font-medium text-gray-700'>
            {copy.orderBy}
          </label>
          <select
            value={orderBy}
            onChange={e => onOrderChange(e.target.value as ReportsOrderBy)}
            className={selectCls}
          >
            <option value='newest'>{copy.orderOptions.newest}</option>
            <option value='oldest'>{copy.orderOptions.oldest}</option>
            <option value='phase_test_first'>
              {copy.orderOptions.phaseTestFirst}
            </option>
            <option value='phase_execution_first'>
              {copy.orderOptions.phaseExecutionFirst}
            </option>
            <option value='highest_click_rate'>
              {copy.orderOptions.highestClickRate}
            </option>
            <option value='lowest_click_rate'>
              {copy.orderOptions.lowestClickRate}
            </option>
            <option value='schedule_at_asc'>
              {copy.orderOptions.scheduleAtAsc}
            </option>
            <option value='schedule_at_desc'>
              {copy.orderOptions.scheduleAtDesc}
            </option>
            <option value='schedule_time_asc'>
              {copy.orderOptions.scheduleTimeAsc}
            </option>
            <option value='schedule_time_desc'>
              {copy.orderOptions.scheduleTimeDesc}
            </option>
          </select>
        </div>
      </div>

      <div className='flex flex-col gap-2 sm:flex-row'>
        <label className='inline-flex flex-1 items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm'>
          <input
            type='checkbox'
            checked={bulkHideMode}
            onChange={e => {
              onBulkHideModeChange(e.target.checked);
              if (e.target.checked) {
                onBulkUnhideModeChange(false);
                onBulkClickReportModeChange(false);
              }
            }}
            className='mt-1 h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500'
          />
          <span className='flex flex-col gap-1'>
            <span className='text-sm font-medium text-gray-900'>
              {copy.bulkHide.modeToggle}
            </span>
            <span className='text-sm text-gray-600'>
              {copy.bulkHide.modeHint}
            </span>
          </span>
        </label>

        {bundleIdFilter !== null ? (
          <label className='inline-flex flex-1 items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm'>
            <input
              type='checkbox'
              checked={bulkClickReportMode}
              onChange={e => {
                onBulkClickReportModeChange(e.target.checked);
                if (e.target.checked) {
                  onBulkHideModeChange(false);
                  onBulkUnhideModeChange(false);
                }
              }}
              className='mt-1 h-4 w-4 rounded border-gray-300 text-sky-600 focus:ring-sky-500'
            />
            <span className='flex flex-col gap-1'>
              <span className='text-sm font-medium text-gray-900'>
                {copy.bulkClickReport.modeToggle}
              </span>
              <span className='text-sm text-gray-600'>
                {copy.bulkClickReport.modeHint}
              </span>
            </span>
          </label>
        ) : null}

        <label className='inline-flex flex-1 items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm'>
          <input
            type='checkbox'
            checked={bulkUnhideMode}
            onChange={e => {
              onBulkUnhideModeChange(e.target.checked);
              if (e.target.checked) {
                onBulkHideModeChange(false);
                onBulkClickReportModeChange(false);
              }
            }}
            className='mt-1 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500'
          />
          <span className='flex flex-col gap-1'>
            <span className='text-sm font-medium text-gray-900'>
              {copy.bulkUnhide.modeToggle}
            </span>
            <span className='text-sm text-gray-600'>
              {copy.bulkUnhide.modeHint}
            </span>
          </span>
        </label>

        <label className='inline-flex flex-1 items-start gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm'>
          <input
            type='checkbox'
            checked={showHiddenCampaigns}
            onChange={e => onShowHiddenCampaignsChange(e.target.checked)}
            className='mt-1 h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500'
          />
          <span className='flex flex-col gap-1'>
            <span className='text-sm font-medium text-gray-900'>
              {copy.showHiddenCampaigns.toggle}
            </span>
            <span className='text-sm text-gray-600'>
              {copy.showHiddenCampaigns.hint}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
};

export default FiltersBar;
