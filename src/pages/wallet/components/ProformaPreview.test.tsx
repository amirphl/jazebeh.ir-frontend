import React from 'react';
import { expect, it } from '@jest/globals';
import { render, screen, within } from '@testing-library/react';
import ProformaPreview from './ProformaPreview';

it('displays pro forma monetary values in rials without converting quantity', () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  render(
    <ProformaPreview
      language='en'
      onClose={() => {}}
      data={{
        amount: 100,
        tax: 10,
        amount_with_tax: 110,
        service: {
          quantity: 2,
          unit_price: 50,
          discount_amount: 5,
          line_total: 95,
        },
      }}
    />
  );
  const row = screen.getByRole('row', { name: /950/ });
  expect(within(row).getByText('2')).toBeTruthy();
  expect(within(row).getByText('500 rial')).toBeTruthy();
  expect(within(row).getByText('50 rial')).toBeTruthy();
  expect(screen.getByText('Amounts in rial')).toBeTruthy();
  expect(screen.getByText('1,100 rial')).toBeTruthy();
});
