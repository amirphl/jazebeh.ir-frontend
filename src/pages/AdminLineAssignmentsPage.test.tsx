import React from 'react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdminLineAssignmentsPage from './AdminLineAssignmentsPage';
import adminApi from '../services/adminApi';

jest.mock('../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: 'en', isRTL: false }),
}));
jest.mock('../services/adminApi', () => {
  const { jest: mockJest } = require('@jest/globals');
  return {
    __esModule: true,
    default: {
      listCustomersByAdmin: mockJest.fn(),
      listLineNumbers: mockJest.fn(),
      listLineNumberAssignments: mockJest.fn(),
      changeLineNumberAssignments: mockJest.fn(),
      clearLineNumberAssignments: mockJest.fn(),
    },
  };
});
const api = jest.mocked(adminApi);
const customer = {
  id: 1,
  company_name: 'Acme',
  representative_first_name: 'A',
  representative_last_name: 'B',
  representative_mobile: '123',
} as any;
const line = { id: 2, line_number: '10001', is_active: true } as any;
const empty = {
  success: true,
  message: 'OK',
  data: { items: [], page: 1, page_size: 50, has_more: false },
};
describe('assignment selectors', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.listCustomersByAdmin.mockResolvedValue({
      success: true,
      message: 'OK',
      data: { items: [customer], message: 'OK', total: 1 },
    });
    api.listLineNumbers.mockResolvedValue({
      success: true,
      message: 'OK',
      data: [line],
    });
    api.listLineNumberAssignments.mockResolvedValue(empty);
  });
  it('selects a customer and line and sends an assignment', async () => {
    api.changeLineNumberAssignments.mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        results: [{ customer_id: 1, line_number_id: 2, status: 'assigned' }],
      },
    });
    render(<AdminLineAssignmentsPage />);
    fireEvent.change(
      await screen.findByRole('combobox', { name: 'Customer' }),
      {
        target: { value: '1' },
      }
    );
    await waitFor(() =>
      expect(api.listLineNumberAssignments).toHaveBeenCalledWith(
        expect.objectContaining({})
      )
    );
    fireEvent.click(screen.getByText('Selected lines: 0'));
    const lineCheckbox = (await screen.findByLabelText(
      /10001/
    )) as HTMLInputElement;
    await waitFor(() => expect(lineCheckbox.disabled).toBe(false));
    fireEvent.click(lineCheckbox);
    fireEvent.click(screen.getByText('Apply changes'));
    await waitFor(() =>
      expect(api.changeLineNumberAssignments).toHaveBeenCalledWith('POST', [
        { customer_id: 1, line_number_id: 2 },
      ])
    );
  });
  it('offers ID entry when lookup access fails', async () => {
    api.listCustomersByAdmin.mockResolvedValue({
      success: false,
      message: 'Forbidden',
      error: { code: 'FORBIDDEN', details: null },
    });
    api.listLineNumbers.mockResolvedValue({
      success: false,
      message: 'Forbidden',
      error: { code: 'FORBIDDEN', details: null },
    });
    render(<AdminLineAssignmentsPage />);
    await screen.findAllByText(/list is unavailable/);
    expect(screen.getAllByLabelText('Customer').length).toBeGreaterThan(0);
  });
});

it('loads every page of existing customer assignments', async () => {
  api.listCustomersByAdmin.mockResolvedValue({
    success: true,
    message: 'OK',
    data: { items: [customer], message: 'OK', total: 1 },
  });
  api.listLineNumbers.mockResolvedValue({
    success: true,
    message: 'OK',
    data: [line],
  });
  api.listLineNumberAssignments.mockImplementation(async params => {
    if (!params.get('customer_id')) return empty;
    if (params.get('page') === '1')
      return { ...empty, data: { ...empty.data, has_more: true } };
    return {
      ...empty,
      data: {
        ...empty.data,
        items: [
          {
            id: 8,
            customer_id: 1,
            line_number_id: 2,
            line_number: '10001',
            provider: 'p',
            usage_type: 'advertising',
            is_active: true,
            created_at: '',
          },
        ],
      },
    };
  });
  render(<AdminLineAssignmentsPage />);
  fireEvent.change(await screen.findByRole('combobox', { name: 'Customer' }), {
    target: { value: '1' },
  });
  await screen.findByText('Selected lines: 1');
  fireEvent.click(screen.getByText('Selected lines: 1'));
  expect((screen.getByLabelText(/10001/) as HTMLInputElement).checked).toBe(
    true
  );
});
