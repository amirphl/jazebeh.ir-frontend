import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { expect, it, jest } from '@jest/globals';
import type { BundleListItem } from '../../../types/bundle';
import { getBundlesCopy } from '../translations';
import BundlesTable from './BundlesTable';

jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));

it('shows summary ATR beside CTR on desktop and mobile, including zero and missing values', () => {
  const bundle = (
    id: number,
    actions: number | undefined,
    delivered: number | undefined
  ): BundleListItem => ({
    id,
    title: `Bundle ${id}`,
    objective: '',
    target_audience_persona: '',
    customer_id: 1,
    created_at: '',
    updated_at: '',
    statistics: {
      aggregatedTotalSent: 100,
      aggregatedTotalClicks: 20,
      action_summary: {
        bundle_id: id,
        has_active_action_files: true,
        action_count: actions,
        bundle_delivered_audience_count: delivered,
        eligible_delivered_count: 100,
        bundle_avg_atr: 0.8,
        updated_at: null,
      },
    },
  });
  render(
    <BundlesTable
      copy={getBundlesCopy('en')}
      isAgency={false}
      items={[
        bundle(1, 10, 1000),
        bundle(2, 0, 1000),
        bundle(3, 10, 0),
        bundle(4, undefined, 1000),
        bundle(5, 10, undefined),
      ]}
      page={1}
      limit={10}
      totalItems={5}
      totalPages={1}
      onPageChange={jest.fn()}
      onLimitChange={jest.fn()}
      onActionClick={jest.fn()}
    />
  );

  const table = screen.getByRole('table');
  const headers = within(table).getAllByRole('columnheader');
  const ctrIndex = headers.findIndex(
    header => header.textContent === 'Average Click Rate'
  );
  expect(headers[ctrIndex + 1].textContent).toBe('Average ATR');
  const rows = within(table).getAllByRole('row').slice(1);
  expect(
    rows.map(row => within(row).getAllByRole('cell')[ctrIndex + 1].textContent)
  ).toEqual(['1.00%', '0.00%', '—', '—', '—']);
  const cards = screen.getAllByRole('article');
  expect(
    cards.map(
      card =>
        within(card).getByText('Average ATR').nextElementSibling?.textContent
    )
  ).toEqual(['1.00%', '0.00%', '—', '—', '—']);
});
