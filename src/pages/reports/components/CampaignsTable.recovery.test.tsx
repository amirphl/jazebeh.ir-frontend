import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { jest, it, expect, beforeEach } from '@jest/globals';
import CampaignsTable from './CampaignsTable';
import { getReportsCopy } from '../translations';
import { apiService } from '../../../services/api';
import { prepareCampaignCreationDraft } from '../../../utils/campaignCreationDraft';

jest.mock('../../../services/api');
jest.mock('../../../utils/campaignCreationDraft', () => ({
  ...require('@jest/globals').jest.requireActual(
    '../../../utils/campaignCreationDraft'
  ),
  prepareCampaignCreationDraft: require('@jest/globals').jest.fn(),
}));
jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token', user: { uuid: 'customer-1' } }),
}));
jest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({ showError: () => {}, showSuccess: () => {} }),
}));
jest.mock('../hooks/useCancelCampaign', () => ({
  useCancelCampaign: () => ({
    cancelCampaign: () => {},
    cancelling: {},
    cancelled: {},
  }),
}));

const copy = getReportsCopy('en');
beforeEach(() => {
  sessionStorage.clear();
  jest.mocked(prepareCampaignCreationDraft).mockReturnValue(false);
  jest.mocked(apiService.cloneCampaign).mockResolvedValue({
    success: true,
    data: { id: 8, uuid: 'cloned' },
  } as any);
  jest.mocked(apiService.getCampaign).mockImplementation(async uuid => ({
    success: true,
    message: 'Success',
    data: {
      id: uuid === 'cloned' ? 8 : 4,
      uuid,
      status: 'initiated',
      created_at: '2026-01-01T00:00:00Z',
      title: 'Fresh backend campaign',
      audience_targeting_method: 'standard',
    },
  }));
  jest.spyOn(window, 'confirm').mockReturnValue(true);
});

it.each(['clone', 'resume'] as const)(
  'retries %s draft storage without creating another campaign',
  async action => {
    const campaign = {
      id: 4,
      uuid: 'source',
      title: 'Source',
      status: 'in-progress',
      audience_targeting_method: 'standard',
    } as any;
    const view = render(
      <CampaignsTable
        items={[campaign]}
        copy={copy}
        formatDateTime={() => '-'}
        onTableScroll={() => {}}
        onDetails={() => {}}
        truncateText={value => value}
        bulkHideMode={false}
        bulkUnhideMode={false}
        bulkClickReportMode={false}
        selectedCampaignIds={[]}
        onToggleCampaignSelection={() => {}}
      />
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: action === 'clone' ? copy.clone.button : copy.resume.button,
      })
    );
    const retryLabel =
      action === 'clone' ? copy.clone.retryDraft : copy.resume.retryDraft;
    const retry = await screen.findByRole('button', { name: retryLabel });
    expect(screen.getByRole('alert').textContent).toContain(
      action === 'clone'
        ? copy.clone.draftSaveFailed
        : copy.resume.draftSaveFailed
    );
    expect(retry).toBeTruthy();
    view.unmount();
    if (action === 'resume') campaign.status = 'executed';
    render(
      <CampaignsTable
        items={[campaign]}
        copy={copy}
        formatDateTime={() => '-'}
        onTableScroll={() => {}}
        onDetails={() => {}}
        truncateText={value => value}
        bulkHideMode={false}
        bulkUnhideMode={false}
        bulkClickReportMode={false}
        selectedCampaignIds={[]}
        onToggleCampaignSelection={() => {}}
      />
    );
    localStorage.setItem(
      'campaign_creation_data',
      JSON.stringify({ segment: { campaignTitle: 'newer' } })
    );
    jest.mocked(window.confirm).mockReturnValue(false);
    fireEvent.click(screen.getByRole('button', { name: retryLabel }));
    expect(prepareCampaignCreationDraft).toHaveBeenCalledTimes(1);
    expect(apiService.cloneCampaign).toHaveBeenCalledTimes(
      action === 'clone' ? 1 : 0
    );
    jest.mocked(window.confirm).mockReturnValue(true);
    fireEvent.click(screen.getByRole('button', { name: retryLabel }));
    await waitFor(() =>
      expect(prepareCampaignCreationDraft).toHaveBeenCalledTimes(2)
    );
    expect(apiService.cloneCampaign).toHaveBeenCalledTimes(
      action === 'clone' ? 1 : 0
    );
    const calls = jest.mocked(prepareCampaignCreationDraft).mock.calls;
    expect(calls[0][0].uuid).toBe(action === 'clone' ? 'cloned' : 'source');
    expect(calls[0][0].segment.campaignTitle).toBe('Fresh backend campaign');
    expect(apiService.getCampaign).toHaveBeenCalledWith(
      action === 'clone' ? 'cloned' : 'source'
    );
    expect(calls[1][0]).toEqual(calls[0][0]);
    localStorage.clear();
  }
);

it.each(['initiated', 'in-progress'] as const)(
  'loads an %s campaign from the backend without cloning it',
  async status => {
    const campaign = {
      id: 4,
      uuid: 'source',
      title: 'Stale report title',
      status,
      audience_targeting_method: 'standard',
    } as any;
    jest.mocked(apiService.getCampaign).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        id: 4,
        uuid: 'source',
        status,
        created_at: '2026-01-01',
        title: 'Fresh backend campaign',
        audience_targeting_method: 'standard',
      },
    });
    render(
      <CampaignsTable
        items={[campaign]}
        copy={copy}
        formatDateTime={() => '-'}
        onTableScroll={() => {}}
        onDetails={() => {}}
        truncateText={value => value}
        bulkHideMode={false}
        bulkUnhideMode={false}
        bulkClickReportMode={false}
        selectedCampaignIds={[]}
        onToggleCampaignSelection={() => {}}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: copy.resume.button }));

    await waitFor(() =>
      expect(prepareCampaignCreationDraft).toHaveBeenCalledTimes(1)
    );
    expect(apiService.getCampaign).toHaveBeenCalledWith('source');
    expect(apiService.cloneCampaign).not.toHaveBeenCalled();
    expect(
      jest.mocked(prepareCampaignCreationDraft).mock.calls[0][0]
    ).toMatchObject({
      id: 4,
      uuid: 'source',
      segment: { campaignTitle: 'Fresh backend campaign' },
    });
  }
);

it.each(['details', 'selection'] as const)(
  'retries clone after %s lookup fails without creating another campaign, including after remount',
  async failure => {
    const campaign = {
      id: 4,
      uuid: 'source',
      status: 'in-progress',
      audience_targeting_method: 'standard',
    } as any;
    if (failure === 'details') {
      jest
        .mocked(apiService.getCampaign)
        .mockResolvedValueOnce({ success: false, message: 'offline' });
    } else {
      jest.mocked(apiService.getCampaign).mockResolvedValue({
        success: true,
        message: 'ok',
        data: {
          id: 8,
          uuid: 'cloned',
          status: 'initiated',
          created_at: '2026-01-01',
          audience_targeting_method: 'smart_targeting',
        },
      });
      jest
        .mocked(apiService.getCampaignSmartTargetingSelection)
        .mockResolvedValueOnce({ success: false, message: 'offline' } as any)
        .mockResolvedValue({
          success: true,
          data: { selected_tag_ids: [1] },
        } as any);
    }
    const renderTable = () =>
      render(
        <CampaignsTable
          items={[campaign]}
          copy={copy}
          formatDateTime={() => '-'}
          onTableScroll={() => {}}
          onDetails={() => {}}
          truncateText={value => value}
          bulkHideMode={false}
          bulkUnhideMode={false}
          bulkClickReportMode={false}
          selectedCampaignIds={[]}
          onToggleCampaignSelection={() => {}}
        />
      );
    const view = renderTable();
    fireEvent.click(screen.getByRole('button', { name: copy.clone.button }));
    await screen.findByText(/ID: 8/);
    await waitFor(() =>
      expect(
        (
          screen.getByRole('button', {
            name: copy.clone.retryDraft,
          }) as HTMLButtonElement
        ).disabled
      ).toBe(false)
    );
    view.unmount();
    renderTable();
    fireEvent.click(
      screen.getByRole('button', { name: copy.clone.retryDraft })
    );
    await waitFor(() =>
      expect(prepareCampaignCreationDraft).toHaveBeenCalledTimes(1)
    );
    expect(apiService.cloneCampaign).toHaveBeenCalledTimes(1);
    expect(
      jest.mocked(prepareCampaignCreationDraft).mock.calls[0][0].uuid
    ).toBe('cloned');
  }
);
