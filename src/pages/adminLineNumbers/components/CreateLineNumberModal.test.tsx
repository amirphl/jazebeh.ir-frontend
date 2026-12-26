import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AdminLineNumberFormValues } from '../types';
import { adminLineNumbersTranslations } from '../translations';
import CreateLineNumberModal from './CreateLineNumberModal';

const copy = adminLineNumbersTranslations.en;
const values: AdminLineNumberFormValues = {
  name: 'Primary sender',
  lineNumber: '100001',
  provider: 'candoo',
  priceFactor: '1.2',
  priority: '1',
  isActive: true,
};

describe('CreateLineNumberModal', () => {
  beforeEach(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
  });

  it('uses a named scrollable form dialog with touch-sized inputs and actions', () => {
    const onSubmit = jest.fn();
    const onChange: React.ComponentProps<
      typeof CreateLineNumberModal
    >['onChange'] = jest.fn();
    render(
      <CreateLineNumberModal
        copy={copy}
        values={values}
        formError={null}
        isOpen
        isConfirmOpen={false}
        isSubmitting={false}
        onClose={jest.fn()}
        onCloseConfirm={jest.fn()}
        onSubmit={onSubmit}
        onConfirm={jest.fn()}
        onChange={onChange}
      />
    );

    expect(
      screen.getByRole('dialog', { name: copy.form.title })
    ).not.toBeNull();
    const lineInput = screen.getByLabelText(copy.form.fields.lineNumber);
    expect(lineInput.className).toContain('min-h-11');
    expect(lineInput.className).toContain('text-base');
    fireEvent.change(screen.getByLabelText(copy.form.fields.provider), {
      target: { value: 'persiafava' },
    });
    expect(onChange).toHaveBeenCalledWith('provider', 'persiafava');
    fireEvent.click(screen.getByRole('button', { name: copy.common.submit }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('keeps confirmation explicit and exposes the nested named dialog', () => {
    const onConfirm = jest.fn();
    render(
      <CreateLineNumberModal
        copy={copy}
        values={values}
        formError={null}
        isOpen={false}
        isConfirmOpen
        isSubmitting={false}
        onClose={jest.fn()}
        onCloseConfirm={jest.fn()}
        onSubmit={jest.fn()}
        onConfirm={onConfirm}
        onChange={jest.fn()}
      />
    );

    expect(
      screen.getByRole('dialog', { name: copy.confirm.title })
    ).not.toBeNull();
    expect(
      within(
        screen.getByRole('dialog', { name: copy.confirm.title })
      ).getByText('candoo')
    ).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: copy.common.confirm }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
