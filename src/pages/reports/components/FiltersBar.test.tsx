import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, jest } from '@jest/globals';
import { apiService } from '../../../services/api';
import { getReportsCopy } from '../translations';
import FiltersBar from './FiltersBar';

jest.mock('react-multi-date-picker', () => () => null);
afterEach(() => {
  jest.restoreAllMocks();
});

const defaultProps = (): React.ComponentProps<typeof FiltersBar> => {
  const props: React.ComponentProps<typeof FiltersBar> = {
    language: 'en',
    campaignTitleInput: '',
    onCampaignTitleChange: jest.fn(),
    orderBy: 'newest',
    onOrderChange: jest.fn(),
    bundleIdFilter: 23,
    onBundleIdChange: jest.fn(),
    phaseFilter: '',
    onPhaseChange: jest.fn(),
    statusFilter: '',
    onStatusChange: jest.fn(),
    platformFilter: '',
    onPlatformChange: jest.fn(),
    startDate: '',
    onStartDateChange: jest.fn(),
    endDate: '',
    onEndDateChange: jest.fn(),
    bulkHideMode: false,
    onBulkHideModeChange: jest.fn(),
    bulkUnhideMode: false,
    onBulkUnhideModeChange: jest.fn(),
    bulkClickReportMode: false,
    onBulkClickReportModeChange: jest.fn(),
    showHiddenCampaigns: false,
    onShowHiddenCampaignsChange: jest.fn(),
    accessToken: 'token',
    copy: getReportsCopy('en'),
  };
  return props;
};

it('shows and retries a saved-bundle detail failure without opening the menu or changing the filter', async () => {
  const list = jest.spyOn(apiService, 'listBundles').mockResolvedValue({
    success: true,
    data: {
      items: [{ id: 1, title: 'Other bundle' }],
      pagination: { total_pages: 1 },
    },
  } as any);
  jest
    .spyOn(apiService, 'getBundle')
    .mockResolvedValueOnce({
      success: false,
      error: { code: 'SERVICE_UNAVAILABLE' },
    } as any)
    .mockResolvedValue({
      success: true,
      data: { item: { id: 23, title: 'Recovered selection' } },
    } as any);
  const props = defaultProps();
  render(<FiltersBar {...props} />);
  await screen.findByRole('alert');
  fireEvent.click(
    screen.getByRole('button', { name: props.copy.bundleSelectionRetry })
  );
  await screen.findByRole('button', { name: 'Recovered selection' });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(props.onBundleIdChange).not.toHaveBeenCalled();
  expect(list).toHaveBeenCalledTimes(1);
});

it('resolves a linked bundle outside page one and retains its title through unrelated searches', async () => {
  const list = jest.spyOn(apiService, 'listBundles').mockImplementation(
    async ({ title }) =>
      ({
        success: true,
        data: {
          items: [{ id: 1, title: title ? 'Other match' : 'First bundle' }],
          pagination: { total_pages: 1 },
        },
      }) as Awaited<ReturnType<typeof apiService.listBundles>>
  );
  jest.spyOn(apiService, 'getBundle').mockResolvedValue({
    success: true,
    data: { item: { id: 23, title: 'Selected bundle' } },
  } as Awaited<ReturnType<typeof apiService.getBundle>>);
  const changeBundle = jest.fn();
  const props = { ...defaultProps(), onBundleIdChange: changeBundle };
  render(<FiltersBar {...props} />);
  fireEvent.click(
    await screen.findByRole('button', { name: 'Selected bundle' })
  );
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'Other' },
  });
  await screen.findByRole('option', { name: 'Other match' });
  expect(screen.getByRole('button', { name: 'Selected bundle' })).toBeTruthy();
  expect(changeBundle).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
  await waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(screen.getByRole('button', { name: 'Selected bundle' })).toBeTruthy();
});

it('shows a failed first page and retries the same query', async () => {
  const list = jest
    .spyOn(apiService, 'listBundles')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({
      success: true,
      data: {
        items: [{ id: 1, title: 'Recovered bundle' }],
        pagination: { total_pages: 1 },
      },
    } as any);
  const props = { ...defaultProps(), bundleIdFilter: null };
  render(<FiltersBar {...props} />);
  const trigger = await screen.findByRole('button', {
    name: props.copy.bundleAll,
  });
  fireEvent.click(trigger);
  expect(await screen.findByRole('alert')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: props.copy.bundleRetry }));
  await screen.findByRole('option', { name: 'Recovered bundle' });
  expect(screen.queryByRole('alert')).toBeNull();
  expect(list.mock.calls.map(([params]) => params)).toEqual([
    { page: 1, limit: 10 },
    { page: 1, limit: 10 },
  ]);
});
