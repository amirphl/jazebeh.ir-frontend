import React from 'react';
import { beforeEach, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import CampaignDetailsModal from './CampaignDetailsModal';
import adminApi from '../../../services/adminApi';
import { AdminGetCampaignResponse } from '../../../types/admin';
import { getAdminCampaignManagementCopy } from '../translations';

jest.mock('../../../services/adminApi', () => {
  const { jest } = require('@jest/globals');
  return {
    __esModule: true,
    default: {
      getCampaignById: jest.fn(),
      getCampaignReview: jest.fn(),
      getCampaignBundle: jest.fn(),
      getCampaignActionMetrics: jest.fn(),
      previewMultimediaByAdmin: jest.fn(),
      getAccessToken: jest.fn(),
      listCampaignTagPerformance: jest.fn(),
      exportCampaignReport: jest.fn(),
    },
  };
});

jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));

const campaign: AdminGetCampaignResponse = {
  id: 7,
  uuid: 'send-7',
  status: 'executed',
  created_at: '2025-01-01',
  platform: 'sms',
  title: 'Send title',
  bundle_id: 42,
  audience_targeting_method: 'smart_targeting',
  budget: 1000,
  num_audience: 100,
  statistics: {
    aggregatedTotalRecords: 100,
    aggregatedTotalSent: 80,
    undeliveredRefundAmount: 200,
  },
};
const success = (data: unknown) => ({ success: true, message: 'OK', data });
const props = (item = campaign) => ({
  campaign: item,
  language: 'en',
  copy: getAdminCampaignManagementCopy('en'),
  resolveStatusLabel: (value?: string | null) => value || '-',
  formatDateTime: (value?: string | null) => value || '-',
  onClose: jest.fn(),
});

beforeEach(() => {
  jest.resetAllMocks();
  (adminApi.getCampaignById as any).mockImplementation((id: number) =>
    Promise.resolve(
      success({
        ...campaign,
        id,
        ...(id === 8
          ? {
              uuid: 'send-8',
              bundle_id: 43,
              audience_targeting_method: 'standard',
            }
          : {}),
      })
    )
  );
  (adminApi.getAccessToken as any).mockReturnValue('admin-token');
  (adminApi.listCampaignTagPerformance as any).mockResolvedValue(
    success({
      items: [
        {
          tag_id: 17,
          tag_display_title: 'Travel tag',
          tag_capacity: 1300,
          campaign_ctr: 0.25,
        },
      ],
      pagination: { page: 1, limit: 20, total_items: 1, total_pages: 1 },
      selected_tag_ids: [17],
      summary: { selected_tag_count: 1, selected_raw_capacity: 1300 },
      evaluation_available: true,
    })
  );
  (adminApi.getCampaignReview as any).mockResolvedValue(
    success({ status: 'approved', classification: 'safe' })
  );
  (adminApi.getCampaignBundle as any).mockResolvedValue(
    success({
      item: {
        title: 'Bundle title',
        objective: 'Increase sales',
        target_audience_persona: 'Small businesses',
        job_category: 'Retail',
      },
    })
  );
  (adminApi.getCampaignActionMetrics as any).mockResolvedValue(
    success({ action_count: 12, campaign_atr: 0.15 })
  );
});

it('keeps review and shows bundle, targeting, costs and action metrics', async () => {
  render(<CampaignDetailsModal {...props()} />);
  expect(await screen.findByText('Increase sales')).toBeTruthy();
  expect(screen.getByText('Small businesses')).toBeTruthy();
  expect(screen.getByText('Retail')).toBeTruthy();
  expect(screen.getByText('Smart Targeting')).toBeTruthy();
  expect(screen.getByText('15.00%')).toBeTruthy();
  expect(screen.getByText('800')).toBeTruthy();
  expect(await screen.findByText('safe')).toBeTruthy();
  expect(await screen.findByText('Travel tag')).toBeTruthy();
  expect(screen.getAllByText('1,300').length).toBeGreaterThan(0);
  expect(adminApi.listCampaignTagPerformance).toHaveBeenCalledWith(
    7,
    expect.objectContaining({
      page: 1,
      page_size: 20,
    }),
    expect.any(AbortSignal)
  );
  expect(adminApi.getCampaignReview).toHaveBeenCalledWith(7);
  expect(adminApi.getCampaignById).toHaveBeenCalledWith(
    7,
    expect.any(AbortSignal)
  );
  expect(adminApi.getCampaignBundle).toHaveBeenCalledWith(
    7,
    expect.any(AbortSignal)
  );
  expect(adminApi.getCampaignActionMetrics).toHaveBeenCalledWith(
    7,
    expect.any(AbortSignal)
  );
});

it('uses fresh campaign details and shows the report export without tracking results', async () => {
  (adminApi.getCampaignById as any).mockResolvedValue(
    success({ ...campaign, title: 'Fresh detail title', statistics: {} })
  );
  render(<CampaignDetailsModal {...props()} />);
  expect(await screen.findAllByText('Fresh detail title')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Export report' })).toBeTruthy();
});

it('keeps list details and review visible if the detail request fails', async () => {
  (adminApi.getCampaignById as any).mockResolvedValue({ success: false });
  render(<CampaignDetailsModal {...props()} />);
  expect(
    await screen.findByText('Failed to load campaign details.')
  ).toBeTruthy();
  expect(screen.getAllByText('Send title').length).toBeGreaterThan(0);
  expect(await screen.findByText('safe')).toBeTruthy();
});

it('uses the campaign id for downloads and displays unavailable report errors', async () => {
  (adminApi.exportCampaignReport as any).mockResolvedValue({
    success: false,
    message: 'NOT_FOUND',
  });
  render(<CampaignDetailsModal {...props()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Export report' }));
  expect(
    await screen.findByText('Campaign report was not found.')
  ).toBeTruthy();
  expect(adminApi.exportCampaignReport).toHaveBeenCalledWith(7, 'report');
});

it('shows request failures independently and classifies specified audiences', async () => {
  (adminApi.getCampaignById as any).mockResolvedValue(
    success({ ...campaign, audience_targeting_method: 'excel' })
  );
  (adminApi.getCampaignBundle as any).mockResolvedValue({
    success: false,
  });
  (adminApi.getCampaignActionMetrics as any).mockResolvedValue({
    success: false,
  });
  render(
    <CampaignDetailsModal
      {...props({ ...campaign, audience_targeting_method: 'excel' })}
    />
  );
  expect(await screen.findAllByText('Could not load details.')).toHaveLength(2);
  expect(screen.getByText('Excel File')).toBeTruthy();
  expect(await screen.findByText('safe')).toBeTruthy();
});

it('does not show a previous campaign response after switching', async () => {
  let resolveFirst: (value: unknown) => void = () => {};
  (adminApi.getCampaignBundle as any).mockImplementation((id: number) =>
    id === 7
      ? new Promise(resolve => {
          resolveFirst = resolve;
        })
      : Promise.resolve(
          success({
            item: { title: 'Second bundle', objective: 'Second objective' },
          })
        )
  );
  const { rerender } = render(<CampaignDetailsModal {...props()} />);
  rerender(
    <CampaignDetailsModal
      {...props({
        ...campaign,
        id: 8,
        uuid: 'send-8',
        bundle_id: 43,
        audience_targeting_method: 'standard',
      })}
    />
  );
  expect(await screen.findByText('Second objective')).toBeTruthy();
  resolveFirst(success({ item: { objective: 'Old objective' } }));
  await waitFor(() =>
    expect(screen.queryByText('Old objective')).not.toBeTruthy()
  );
});

it('ignores a late campaign detail response after switching', async () => {
  let resolveFirst: (value: unknown) => void = () => {};
  (adminApi.getCampaignById as any).mockImplementation((id: number) =>
    id === 7
      ? new Promise(resolve => {
          resolveFirst = resolve;
        })
      : Promise.resolve(
          success({
            ...campaign,
            id: 8,
            uuid: 'send-8',
            title: 'Current detail',
          })
        )
  );
  const { rerender } = render(<CampaignDetailsModal {...props()} />);
  rerender(
    <CampaignDetailsModal {...props({ ...campaign, id: 8, uuid: 'send-8' })} />
  );
  expect((await screen.findAllByText('Current detail')).length).toBeGreaterThan(
    0
  );
  resolveFirst(success({ ...campaign, title: 'Stale detail' }));
  await waitFor(() => expect(screen.queryByText('Stale detail')).toBeNull());
});

it('shows tag request failures without hiding the review', async () => {
  (adminApi.listCampaignTagPerformance as any).mockResolvedValue({
    success: false,
  });
  render(<CampaignDetailsModal {...props()} />);
  expect(await screen.findByText('safe')).toBeTruthy();
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByRole('button', { name: /retry/i })).toBeTruthy();
});

it('previews and releases the attached image', async () => {
  (adminApi.getCampaignById as any).mockResolvedValue(
    success({ ...campaign, media_uuid: 'image-1' })
  );
  const create = jest.fn(() => 'blob:campaign-image');
  const revoke = jest.fn();
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  URL.createObjectURL = create;
  URL.revokeObjectURL = revoke;
  (adminApi.previewMultimediaByAdmin as any).mockResolvedValue({
    success: true,
    blob: new Blob(['image'], { type: 'image/png' }),
  });
  try {
    const { unmount } = render(
      <CampaignDetailsModal
        {...props({ ...campaign, media_uuid: 'image-1' })}
      />
    );
    expect(await screen.findByAltText('Attached Media')).toBeTruthy();
    expect(adminApi.previewMultimediaByAdmin).toHaveBeenCalledWith('image-1');
    unmount();
    expect(revoke).toHaveBeenCalledWith('blob:campaign-image');
  } finally {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  }
});
