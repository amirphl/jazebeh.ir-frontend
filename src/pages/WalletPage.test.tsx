import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, jest } from '@jest/globals';
import WalletPage from './WalletPage';
import apiService from '../services/api';

let mockLanguage = 'en';
jest.mock('../hooks/useLanguage', () => ({
  useLanguage: () => ({ language: mockLanguage }),
}));
jest.mock('../hooks/useAuth', () => ({
  useAuth: () => ({ accessToken: 'token', user: {} }),
}));
jest.mock('./wallet/hooks/useWalletBalance', () => ({
  useWalletBalance: () => ({ balances: {}, loading: false, error: null }),
}));
jest.mock('./wallet/hooks/useWalletHistory', () => ({
  useWalletHistory: () => ({
    items: [],
    page: 1,
    hasNext: false,
    loading: false,
    error: null,
    goNext: () => undefined,
    goPrev: () => undefined,
    refresh: () => undefined,
  }),
}));
jest.mock('./wallet/components/WalletHeader', () => () => null);
jest.mock('./wallet/components/BalanceSummary', () => () => null);
jest.mock('./wallet/components/HistoryTable', () => () => null);
jest.mock(
  './wallet/components/PaymentSummaryModal',
  () =>
    ({ isOpen, onConfirm }: { isOpen: boolean; onConfirm: () => void }) =>
      isOpen ? <button onClick={onConfirm}>Confirm charge</button> : null
);

describe('wallet charge submission', () => {
  it('does not mount a structured invoice preview dialog', () => {
    render(<WalletPage />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('accepts 10,000 Toman for gateway payment', async () => {
    const charge = jest
      .spyOn(apiService, 'startWalletCharge')
      .mockResolvedValue({ success: false, message: 'test error' });
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '10000' } });
    expect(screen.queryByText(/must be at least/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Pay (Gateway)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm charge' }));
    await waitFor(() => expect(charge).toHaveBeenCalledWith(11_000, 'en'));
    charge.mockRestore();
  });

  it('rejects gateway amounts below 10,000 Toman', () => {
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '9000' } });
    expect(
      screen.getByText('Amount must be at least 10,000 Toman')
    ).toBeTruthy();
    expect(
      (
        screen.getByRole('button', {
          name: 'Pay (Gateway)',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it('keeps the existing minimum for deposit receipt payments', () => {
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '100000' } });
    fireEvent.click(
      screen.getByRole('button', { name: 'Pay via Deposit Receipt' })
    );
    expect(
      screen.getByText('Amount must be at least 1,000,000 Toman')
    ).toBeTruthy();
    expect(
      (
        screen.getByRole('button', {
          name: 'Pay (Gateway)',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
  });

  it.each([
    '1000000.00',
    '۱۰۰۰۰۰۰٫۰۰',
    '-1000000',
    '+1000000',
    '1e6',
    '1000000abc',
    '1000000,00',
    '1,000,000,00',
    '١٬٠٠٠٬٠٠٠٬٠٠',
    '1,,000,000',
    '1,000,000,',
  ])(
    'rejects invalid amount syntax without reusing the previous amount: %s',
    value => {
      mockLanguage = 'en';
      render(<WalletPage />);
      const input = screen.getByRole('textbox') as HTMLInputElement;
      fireEvent.change(input, { target: { value: '1000000' } });
      fireEvent.change(input, { target: { value } });
      expect(screen.getByText('Please enter a valid number')).toBeTruthy();
      expect(
        (
          screen.getByRole('button', {
            name: 'Pay (Gateway)',
          }) as HTMLButtonElement
        ).disabled
      ).toBe(true);
      expect(
        (
          screen.getByRole('button', {
            name: 'Pay via Deposit Receipt',
          }) as HTMLButtonElement
        ).disabled
      ).toBe(true);
      expect(screen.queryByText('1 million Toman')).toBeNull();
      fireEvent.change(input, { target: { value: '١٬٢٠٠٬٠٠٠' } });
      expect(input.value).toBe('1,200,000');
      expect(screen.queryByText('Please enter a valid number')).toBeNull();
      expect(
        (
          screen.getByRole('button', {
            name: 'Pay (Gateway)',
          }) as HTMLButtonElement
        ).disabled
      ).toBe(false);
    }
  );

  it('keeps an oversized numeric paste intact and blocks payment without reusing an earlier amount', () => {
    mockLanguage = 'en';
    const charge = jest.spyOn(apiService, 'startWalletCharge');
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1000000' } });
    const digits = '1'.repeat(100_000);
    fireEvent.change(input, { target: { value: digits } });
    expect(input.value.replace(/,/g, '')).toBe(digits);
    expect(
      screen.getByText('Amount must be at most 2,000,000,000 Toman')
    ).toBeTruthy();
    const pay = screen.getByRole('button', {
      name: 'Pay (Gateway)',
    }) as HTMLButtonElement;
    expect(pay.disabled).toBe(true);
    fireEvent.click(pay);
    expect(charge).not.toHaveBeenCalled();
    charge.mockRestore();
  });

  it('updates visible validation messages when the language changes', () => {
    mockLanguage = 'en';
    const { rerender } = render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1151000' } });
    expect(
      screen.getByText('Amount must be a multiple of 10,000 Toman')
    ).toBeTruthy();
    mockLanguage = 'fa';
    rerender(<WalletPage />);
    expect(
      screen.getByText('مبلغ باید مضربی از ۱۰٬۰۰۰ تومان باشد')
    ).toBeTruthy();
    mockLanguage = 'en';
    rerender(<WalletPage />);
    expect(
      screen.getByText('Amount must be a multiple of 10,000 Toman')
    ).toBeTruthy();
  });

  it('offers and selects the larger recommended amounts in order', () => {
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    const amounts = [
      '100,000,000',
      '200,000,000',
      '500,000,000',
      '1,000,000,000',
      '2,000,000,000',
    ];
    const buttons = screen
      .getAllByRole('button')
      .filter(button =>
        amounts.some(amount => button.textContent === `${amount} Toman`)
      );
    expect(buttons.map(button => button.textContent)).toEqual(
      amounts.map(amount => `${amount} Toman`)
    );
    for (const [index, button] of buttons.entries()) {
      fireEvent.click(button);
      expect(input.value).toBe(amounts[index]);
    }
  });

  it('keeps an amount above the limit and shows a validation error', () => {
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2000000001' } });
    expect(input.value).toBe('2,000,000,001');
    expect(
      screen.getByText('Amount must be at most 2,000,000,000 Toman')
    ).toBeTruthy();
    expect(
      (
        screen.getByRole('button', {
          name: 'Pay (Gateway)',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    fireEvent.change(input, { target: { value: '99999999999999999999' } });
    expect(input.value).toBe('99,999,999,999,999,999,999');
    expect(
      screen.getByText('Amount must be at most 2,000,000,000 Toman')
    ).toBeTruthy();
  });

  it('explains the deposit increment while accepting the gateway increment', () => {
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '1150000' } });
    expect(screen.queryByText(/multiple of/)).toBeNull();
    fireEvent.click(
      screen.getByRole('button', { name: 'Pay via Deposit Receipt' })
    );
    expect(
      screen.getByText('Deposit amount must be a multiple of 100,000 Toman')
    ).toBeTruthy();
    expect(
      (
        screen.getByRole('button', {
          name: 'Pay (Gateway)',
        }) as HTMLButtonElement
      ).disabled
    ).toBe(false);
    fireEvent.change(input, { target: { value: '1200000' } });
    expect(screen.queryByText(/multiple of/)).toBeNull();
  });

  it('sends a numeric amount with existing tax at the new maximum', async () => {
    const charge = jest
      .spyOn(apiService, 'startWalletCharge')
      .mockResolvedValue({ success: false, message: 'test error' });
    render(<WalletPage />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(input, { target: { value: '2,000,000,000' } });
    expect(input.value).toBe('2,000,000,000');
    fireEvent.click(screen.getByRole('button', { name: 'Pay (Gateway)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm charge' }));
    await waitFor(() =>
      expect(charge).toHaveBeenCalledWith(2_200_000_000, 'en')
    );
    jest.restoreAllMocks();
  });
});
