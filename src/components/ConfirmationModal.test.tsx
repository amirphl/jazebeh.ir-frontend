import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, jest } from '@jest/globals';
import { LanguageProvider } from '../hooks/useLanguage';
import ConfirmationModal from './ConfirmationModal';

const renderModal = (onCancel: () => void, loading = false) =>
  render(
    <LanguageProvider>
      <ConfirmationModal
        isOpen
        onConfirm={jest.fn()}
        onCancel={onCancel}
        title='Confirm action'
        message='Are you sure?'
        confirmText='Confirm'
        cancelText='Cancel'
        loading={loading}
      />
    </LanguageProvider>
  );

describe('ConfirmationModal', () => {
  it('closes only when the backdrop is clicked', () => {
    const onCancel = jest.fn();
    renderModal(onCancel);

    const overlay = screen.getByTestId('confirmation-modal-overlay');
    fireEvent.click(screen.getByText('Are you sure?'));
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.click(overlay!);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('does not close from the backdrop while loading', () => {
    const onCancel = jest.fn();
    renderModal(onCancel, true);

    const overlay = screen.getByTestId('confirmation-modal-overlay');
    fireEvent.click(overlay);

    expect(onCancel).not.toHaveBeenCalled();
  });
});
