import React from 'react';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import { AdminLineNumberFormValues } from '../types';
import { AdminLineNumbersCopy } from '../translations';
import { formatBooleanLabel, getDisplayValue } from '../utils';
import { SMSProvider } from '../../../types/admin';

interface CreateLineNumberModalProps {
  copy: AdminLineNumbersCopy;
  values: AdminLineNumberFormValues;
  formError: string | null;
  isOpen: boolean;
  isConfirmOpen: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onCloseConfirm: () => void;
  onSubmit: () => void;
  onConfirm: () => void;
  onChange: <TKey extends keyof AdminLineNumberFormValues>(
    key: TKey,
    value: AdminLineNumberFormValues[TKey]
  ) => void;
}

const CreateLineNumberModal: React.FC<CreateLineNumberModalProps> = ({
  copy,
  values,
  formError,
  isOpen,
  isConfirmOpen,
  isSubmitting,
  onClose,
  onCloseConfirm,
  onSubmit,
  onConfirm,
  onChange,
}) => (
  <>
    <SatrapDialog
      open={isOpen}
      title={copy.form.title}
      closeLabel={copy.common.close}
      desktopMaxWidthClassName='sm:max-w-lg'
      desktopHeaderTone='plain'
      desktopCloseButtonMode='label'
      closeDisabled={isSubmitting}
      onClose={onClose}
    >
      <div className='space-y-4 sm:px-0 sm:py-0'>
        {formError ? (
          <div className='rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700'>
            {formError}
          </div>
        ) : null}

        <div>
          <label
            htmlFor='line-number-name'
            className='mb-1 block text-sm font-medium text-gray-700'
          >
            {copy.form.fields.name}
          </label>
          <input
            id='line-number-name'
            className='min-h-11 w-full rounded border border-gray-300 px-3 text-base sm:min-h-0 sm:text-sm'
            value={values.name}
            onChange={event => onChange('name', event.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor='line-number-value'
            className='mb-1 block text-sm font-medium text-gray-700'
          >
            {copy.form.fields.lineNumber}
          </label>
          <input
            id='line-number-value'
            className='min-h-11 w-full rounded border border-gray-300 px-3 text-base sm:min-h-0 sm:text-sm'
            value={values.lineNumber}
            onChange={event => onChange('lineNumber', event.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor='line-number-provider'
            className='mb-1 block text-sm font-medium text-gray-700'
          >
            {copy.form.fields.provider}
          </label>
          <select
            id='line-number-provider'
            className='min-h-11 w-full rounded border border-gray-300 px-3 text-base sm:min-h-0 sm:text-sm'
            value={values.provider}
            onChange={event =>
              onChange('provider', event.target.value as SMSProvider)
            }
          >
            <option value='payamsms'>payamsms</option>
            <option value='candoo'>candoo</option>
            <option value='persiafava'>persiafava</option>
          </select>
        </div>

        <div>
          <label
            htmlFor='line-number-price-factor'
            className='mb-1 block text-sm font-medium text-gray-700'
          >
            {copy.form.fields.priceFactor}
          </label>
          <input
            id='line-number-price-factor'
            type='number'
            step='0.01'
            className='min-h-11 w-full rounded border border-gray-300 px-3 text-base sm:min-h-0 sm:text-sm'
            value={values.priceFactor}
            onChange={event => onChange('priceFactor', event.target.value)}
          />
        </div>

        <div>
          <label
            htmlFor='line-number-priority'
            className='mb-1 block text-sm font-medium text-gray-700'
          >
            {copy.form.fields.priority}
          </label>
          <input
            id='line-number-priority'
            type='number'
            className='min-h-11 w-full rounded border border-gray-300 px-3 text-base sm:min-h-0 sm:text-sm'
            value={values.priority}
            onChange={event => onChange('priority', event.target.value)}
          />
        </div>

        <label className='flex min-h-11 items-center gap-2 text-sm text-gray-700'>
          <input
            type='checkbox'
            checked={values.isActive}
            onChange={event => onChange('isActive', event.target.checked)}
          />
          {copy.form.fields.active}
        </label>
        <div className='sticky bottom-0 -mx-4 mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-100 bg-white px-4 py-4 sm:-mx-6 sm:px-6'>
          <button
            type='button'
            className='min-h-11 rounded border border-gray-300 px-4 py-2 text-gray-700 disabled:opacity-60 sm:min-h-0'
            onClick={onClose}
            disabled={isSubmitting}
          >
            {copy.common.cancel}
          </button>
          <button
            type='button'
            className='min-h-11 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-60 sm:min-h-0'
            onClick={onSubmit}
            disabled={isSubmitting}
          >
            {copy.common.submit}
          </button>
        </div>
      </div>
    </SatrapDialog>

    <SatrapDialog
      open={isConfirmOpen}
      presentation='sheet'
      desktopMaxWidthClassName='sm:max-w-md'
      desktopHeaderTone='plain'
      title={copy.confirm.title}
      closeLabel={copy.common.close}
      closeDisabled={isSubmitting}
      onClose={onCloseConfirm}
    >
      <div className='space-y-3 text-sm text-gray-700'>
        <p>{copy.confirm.summary}</p>
        <div>
          <strong>{copy.confirm.fields.name}: </strong>
          {getDisplayValue(values.name.trim(), copy.common.empty)}
        </div>
        <div>
          <strong>{copy.confirm.fields.lineNumber}: </strong>
          {getDisplayValue(values.lineNumber.trim(), copy.common.empty)}
        </div>
        <div>
          <strong>{copy.confirm.fields.provider}: </strong>
          {values.provider}
        </div>
        <div>
          <strong>{copy.confirm.fields.priceFactor}: </strong>
          {getDisplayValue(values.priceFactor.trim(), copy.common.empty)}
        </div>
        <div>
          <strong>{copy.confirm.fields.priority}: </strong>
          {getDisplayValue(values.priority.trim(), copy.common.empty)}
        </div>
        <div>
          <strong>{copy.confirm.fields.active}: </strong>
          {formatBooleanLabel(values.isActive, copy)}
        </div>
      </div>
      <div className='sticky bottom-0 -mx-4 mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-100 bg-white px-4 py-4 sm:-mx-6 sm:px-6'>
        <button
          type='button'
          className='min-h-11 rounded border border-gray-300 px-4 py-2 text-gray-700 disabled:opacity-60 sm:min-h-0'
          onClick={onCloseConfirm}
          disabled={isSubmitting}
        >
          {copy.common.cancel}
        </button>
        <button
          type='button'
          className='min-h-11 rounded bg-red-600 px-4 py-2 text-white disabled:opacity-60 sm:min-h-0'
          onClick={onConfirm}
          disabled={isSubmitting}
        >
          {isSubmitting ? copy.common.loading : copy.common.confirm}
        </button>
      </div>
    </SatrapDialog>
  </>
);

export default CreateLineNumberModal;
