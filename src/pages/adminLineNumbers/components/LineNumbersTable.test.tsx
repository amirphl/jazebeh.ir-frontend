import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, jest } from '@jest/globals';
import { AdminLineNumberDTO } from '../../../types/admin';
import { adminLineNumbersTranslations } from '../translations';
import LineNumbersTable from './LineNumbersTable';

const copy = adminLineNumbersTranslations.en;
const lineNumber: AdminLineNumberDTO = {
  id: 1,
  uuid: 'line-number-one',
  name: 'Primary sender',
  line_number: '100001',
  provider: 'persiafava',
  price_factor: 2.5,
  priority: 1,
  is_active: true,
  created_at: '2026-11-30T09:00:00Z',
  updated_at: '2026-11-30T09:00:00Z',
};

describe('LineNumbersTable mobile records', () => {
  it('opens editing in the expanded row and retains a draft when collapsed', () => {
    const onUpdatePriceFactor = jest.fn(
      () => new Promise<boolean>(() => undefined)
    );

    render(
      <LineNumbersTable
        copy={copy}
        items={[lineNumber]}
        loading={false}
        error={null}
        hasOrderChanges={false}
        savingOrder={false}
        updatingPriceFactorFor={null}
        onReorder={jest.fn()}
        onSaveOrder={jest.fn()}
        onUpdatePriceFactor={onUpdatePriceFactor}
      />
    );
    expect(screen.getAllByText('persiafava')).toHaveLength(2);

    const moreButton = screen.getByRole('button', {
      name: copy.common.showMore,
    });
    expect(moreButton.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(
      screen.getAllByRole('button', { name: copy.common.update })[0]
    );
    expect(moreButton.getAttribute('aria-expanded')).toBe('true');

    const editor = screen.getByRole('spinbutton', {
      name: `${copy.table.priceFactor} ${lineNumber.line_number}`,
    });
    fireEvent.change(editor, { target: { value: '3.75' } });
    fireEvent.click(screen.getByRole('button', { name: copy.common.showLess }));
    expect(moreButton.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(moreButton);
    expect((editor as HTMLInputElement).value).toBe('3.75');

    const saveButtons = screen.getAllByRole('button', {
      name: copy.common.save,
    });
    fireEvent.click(saveButtons[saveButtons.length - 1]);
    expect(onUpdatePriceFactor).toHaveBeenCalledWith('100001', '3.75');
  });
});
