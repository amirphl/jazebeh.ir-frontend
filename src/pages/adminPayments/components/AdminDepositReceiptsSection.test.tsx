import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, jest } from '@jest/globals';
import AdminDepositReceiptsSection from './AdminDepositReceiptsSection';

jest.mock(
  '../../../components/admin/SatrapDialog',
  () => (props: any) =>
    props.open ? (
      <div role='dialog' aria-label={props.title}>
        <button onClick={props.onClose}>{props.closeLabel}</button>
        {props.children}
      </div>
    ) : null
);
jest.mock('../../../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en' }),
}));
jest.mock('../../../hooks/useToast', () => ({
  useToast: () => ({
    showError: () => undefined,
    showSuccess: () => undefined,
  }),
}));
jest.mock('../hooks/useAdminDepositReceipts', () => ({
  useAdminDepositReceipts: () => ({
    items: ['one', 'two'].map(uuid => ({
      uuid,
      customer_full_name: uuid,
      amount: 100,
      currency: 'IRR',
      status: 'pending',
      created_at: '2026-01-01T00:00:00Z',
      status_reason: `reason ${uuid}`,
      note: uuid === 'one' ? `Customer note\n${'a'.repeat(100)}` : '',
    })),
    loading: false,
    error: null,
    refresh: () => undefined,
    mutateStatus: () => undefined,
  }),
}));

describe('receipt mobile records', () => {
  it('shows the customer note in the desktop table and expanded mobile record', () => {
    render(<AdminDepositReceiptsSection />);
    const table = screen.getByRole('table');
    expect(within(table).getByText('Attached note')).toBeTruthy();
    const preview = `Customer note ${'a'.repeat(66)}…`;
    const desktopNote = within(table).getByRole('button', { name: preview });
    fireEvent.click(desktopNote);
    let dialog = screen.getByRole('dialog', { name: 'Attached note' });
    expect(within(dialog).getByText(/Customer note/).textContent).toBe(
      `Customer note\n${'a'.repeat(100)}`
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    const rows = within(table).getAllByRole('row');
    expect(within(rows[2]).getAllByRole('cell')[5].textContent).toBe('-');
    const first = screen.getAllByRole('article')[0];
    fireEvent.click(within(first).getByRole('button', { name: 'Show more' }));
    fireEvent.click(within(first).getByRole('button', { name: preview }));
    dialog = screen.getByRole('dialog', { name: 'Attached note' });
    expect(within(dialog).getByText(/Customer note/).textContent).toBe(
      `Customer note\n${'a'.repeat(100)}`
    );
  });
  it('allows independent expansion and resets it only when applying changed filters', () => {
    render(<AdminDepositReceiptsSection />);
    const records = screen.getAllByRole('article');
    const first = within(records[0]).getByRole('button', { name: 'Show more' });
    const second = within(records[1]).getByRole('button', {
      name: 'Show more',
    });
    fireEvent.click(first);
    fireEvent.click(second);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(second.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(first.getAttribute('aria-expanded')).toBe('true');
    fireEvent.change(screen.getByPlaceholderText(/customer/i), {
      target: { value: 'one' },
    });
    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(second.getAttribute('aria-expanded')).toBe('false');
  });
});
