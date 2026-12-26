import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { expect, it, jest } from '@jest/globals';
import { apiService } from '../../../services/api';
import { getBundlesCopy } from '../translations';
import BundleOverviewSection from './BundleOverviewSection';
import BundleActionDataSection from './BundleActionDataSection';

jest.mock('../../../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token', user: {} }),
}));
jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));
jest.mock('../../../services/api', () => ({
  apiService: {
    setAccessToken: require('@jest/globals').jest.fn(),
    listBundleActionFiles: require('@jest/globals').jest.fn(),
    getBundleActionSummary: require('@jest/globals').jest.fn(),
    getBundleActionTagMetrics: require('@jest/globals').jest.fn(),
  },
}));

it('uses the bundle detail response counts in the overview', () => {
  render(
    <BundleOverviewSection
      copy={getBundlesCopy('en')}
      bundle={{
        id: 1,
        title: 'Bundle',
        objective: '',
        target_audience_persona: '',
        customer_id: 1,
        created_at: '',
        updated_at: '',
        statistics: {
          action_summary: {
            bundle_id: 1,
            has_active_action_files: true,
            action_count: 10,
            bundle_delivered_audience_count: 1000,
            eligible_delivered_count: 20,
            bundle_avg_atr: 0.5,
            updated_at: null,
          },
        },
      }}
    />
  );
  expect(
    screen.getByText('Bundle average ATR').closest('article')?.textContent
  ).toContain('1.00%');
});

it('uses the action-summary endpoint counts and keeps tag ATR unchanged', async () => {
  jest.mocked(apiService.listBundleActionFiles).mockResolvedValue({
    success: true,
    data: {
      items: [],
      pagination: { total: 0, page: 1, limit: 50, total_pages: 1 },
    },
  } as never);
  jest.mocked(apiService.getBundleActionSummary).mockResolvedValue({
    success: true,
    data: {
      action_count: 10,
      bundle_delivered_audience_count: 1000,
      eligible_delivered_count: 20,
      bundle_avg_atr: 0.5,
    },
  } as never);
  jest.mocked(apiService.getBundleActionTagMetrics).mockResolvedValue({
    success: true,
    data: [
      {
        tag_id: 1,
        tag_display_name: 'Tag',
        test_phase_avg_atr: 0.5,
        test_action_count: 10,
        test_eligible_delivered_count: 20,
        overall_avg_atr: 0.25,
        overall_action_count: 10,
        overall_eligible_delivered_count: 40,
      },
    ],
  } as never);
  render(<BundleActionDataSection bundleId={1} copy={getBundlesCopy('en')} />);
  await screen.findByText('1,000');
  const delivered = screen.getByText('Bundle delivered audience');
  expect(delivered.parentElement?.textContent).toContain('1,000');
  expect(
    screen.getByText('Bundle average ATR').parentElement?.textContent
  ).toContain('1%');
  const tagTable = screen.getByText('Tag ATR metrics').parentElement!;
  expect(within(tagTable).getByText(/50%/)).toBeTruthy();
  expect(apiService.getBundleActionSummary).toHaveBeenCalledWith(
    1,
    expect.any(AbortSignal)
  );
});

it('shows an unavailable rate when the detail response has no summary', () => {
  render(
    <BundleOverviewSection
      copy={getBundlesCopy('en')}
      bundle={{
        id: 2,
        title: 'Bundle',
        objective: '',
        target_audience_persona: '',
        customer_id: 1,
        created_at: '',
        updated_at: '',
      }}
    />
  );
  expect(
    screen.getByText('Bundle average ATR').closest('article')?.textContent
  ).toContain('—');
});
