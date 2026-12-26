import React, { useEffect, useState } from 'react';
import { AdminLineNumberDTO } from '../../../types/admin';
import MobileExpandableFields from '../../../components/admin/MobileExpandableFields';
import { AdminLineNumbersCopy } from '../translations';
import { formatBooleanLabel, getDisplayValue } from '../utils';

interface LineNumbersTableProps {
  copy: AdminLineNumbersCopy;
  items: AdminLineNumberDTO[];
  loading: boolean;
  error: string | null;
  hasOrderChanges: boolean;
  savingOrder: boolean;
  updatingPriceFactorFor: string | null;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onSaveOrder: () => void;
  onUpdatePriceFactor: (
    lineNumber: string,
    priceFactor: string
  ) => Promise<boolean>;
}

const LineNumbersTable: React.FC<LineNumbersTableProps> = ({
  copy,
  items,
  loading,
  error,
  hasOrderChanges,
  savingOrder,
  updatingPriceFactorFor,
  onReorder,
  onSaveOrder,
  onUpdatePriceFactor,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [editingLineNumber, setEditingLineNumber] = useState<string | null>(
    null
  );
  const [priceFactor, setPriceFactor] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const currentIds = new Set(items.map(item => item.uuid || String(item.id)));
    setExpandedIds(current => {
      const next = new Set([...current].filter(id => currentIds.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [items]);

  const toggleExpanded = (id: string) => {
    setExpandedIds(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex == null) {
      return;
    }

    onReorder(dragIndex, targetIndex);
    setDragIndex(null);
  };

  const startEditing = (item: AdminLineNumberDTO) => {
    setEditingLineNumber(item.line_number);
    setPriceFactor(String(item.price_factor));
    setExpandedIds(current =>
      new Set(current).add(item.uuid || String(item.id))
    );
  };

  const cancelEditing = () => {
    setEditingLineNumber(null);
    setPriceFactor('');
  };

  const savePriceFactor = async (lineNumber: string) => {
    if (await onUpdatePriceFactor(lineNumber, priceFactor)) {
      cancelEditing();
    }
  };

  return (
    <section className='mt-6'>
      <div className='mb-3 flex items-center justify-between gap-4'>
        <div>
          <h2 className='text-lg font-medium text-gray-900'>
            {copy.table.title}
          </h2>
          <p className='mt-1 text-sm text-gray-500'>{copy.reorderHint}</p>
        </div>
        <button
          type='button'
          className='min-h-11 rounded bg-green-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-0'
          onClick={onSaveOrder}
          disabled={savingOrder || !hasOrderChanges || Boolean(error)}
        >
          {savingOrder ? copy.common.loading : copy.common.save}
        </button>
      </div>

      {loading ? (
        <div className='rounded border border-dashed border-gray-300 px-4 py-8 text-sm text-gray-500'>
          {copy.common.loading}
        </div>
      ) : (
        <div className='hidden overflow-x-auto rounded border border-gray-200 lg:block'>
          <table className='min-w-full text-sm'>
            <thead className='bg-gray-50 text-gray-700'>
              <tr>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.row}
                </th>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.lineNumber}
                </th>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.provider}
                </th>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.priority}
                </th>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.priceFactor}
                </th>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.active}
                </th>
                <th className='border-b px-3 py-2 text-center'>
                  {copy.table.actions}
                </th>
              </tr>
            </thead>
            <tbody>
              {error ? (
                <tr>
                  <td
                    colSpan={7}
                    className='px-3 py-6 text-center text-red-600'
                  >
                    {error}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className='px-3 py-6 text-center text-gray-500'
                  >
                    {copy.table.noItems}
                  </td>
                </tr>
              ) : (
                items.map((item, index) => (
                  <tr
                    key={item.uuid || item.id}
                    className='cursor-move border-b last:border-b-0 odd:bg-white even:bg-gray-50'
                    draggable={editingLineNumber !== item.line_number}
                    onDragStart={() => setDragIndex(index)}
                    onDragOver={event => event.preventDefault()}
                    onDrop={() => handleDrop(index)}
                    onDragEnd={() => setDragIndex(null)}
                  >
                    <td className='px-3 py-2'>{index + 1}</td>
                    <td className='px-3 py-2'>
                      {getDisplayValue(item.line_number, copy.common.empty)}
                    </td>
                    <td className='px-3 py-2'>
                      {getDisplayValue(item.provider, copy.common.empty)}
                    </td>
                    <td className='px-3 py-2'>
                      {getDisplayValue(item.priority, copy.common.empty)}
                    </td>
                    <td className='px-3 py-2'>
                      {editingLineNumber === item.line_number ? (
                        <input
                          aria-label={copy.table.priceFactor}
                          type='number'
                          min='0'
                          step='0.01'
                          className='w-24 rounded border border-gray-300 px-2 py-1'
                          value={priceFactor}
                          onChange={event => setPriceFactor(event.target.value)}
                          onClick={event => event.stopPropagation()}
                        />
                      ) : (
                        getDisplayValue(item.price_factor, copy.common.empty)
                      )}
                    </td>
                    <td className='px-3 py-2'>
                      {formatBooleanLabel(item.is_active, copy)}
                    </td>
                    <td className='px-3 py-2'>
                      {editingLineNumber === item.line_number ? (
                        <div className='flex gap-2'>
                          <button
                            type='button'
                            className='rounded bg-blue-600 px-3 py-1 text-white disabled:cursor-not-allowed disabled:opacity-60'
                            disabled={
                              updatingPriceFactorFor === item.line_number
                            }
                            onClick={() =>
                              void savePriceFactor(item.line_number)
                            }
                          >
                            {updatingPriceFactorFor === item.line_number
                              ? copy.common.loading
                              : copy.common.save}
                          </button>
                          <button
                            type='button'
                            className='rounded border border-gray-300 px-3 py-1 text-gray-700'
                            disabled={
                              updatingPriceFactorFor === item.line_number
                            }
                            onClick={cancelEditing}
                          >
                            {copy.common.cancel}
                          </button>
                        </div>
                      ) : (
                        <button
                          type='button'
                          className='rounded border border-gray-300 px-3 py-1 text-gray-700'
                          disabled={updatingPriceFactorFor !== null}
                          onClick={() => startEditing(item)}
                        >
                          {copy.common.update}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
      {!loading && (
        <div className='space-y-3 lg:hidden'>
          {error ? (
            <div className='rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700'>
              {error}
            </div>
          ) : items.length === 0 ? (
            <div className='rounded border border-gray-200 bg-white p-4 text-sm text-gray-500'>
              {copy.table.noItems}
            </div>
          ) : (
            items.map((item, index) => {
              const identity = item.uuid || String(item.id);
              const editing = editingLineNumber === item.line_number;

              return (
                <article
                  key={identity}
                  className='min-w-0 rounded border border-gray-200 bg-white p-4 shadow-sm'
                >
                  <div className='mb-3 flex min-w-0 items-start justify-between gap-3'>
                    <div className='min-w-0 break-words'>
                      <h3 className='font-semibold text-gray-900'>
                        {getDisplayValue(item.line_number, copy.common.empty)}
                      </h3>
                    </div>
                    <span className='shrink-0 rounded bg-gray-100 px-2 py-1 text-xs text-gray-600'>
                      {copy.table.row} {index + 1}
                    </span>
                  </div>
                  <dl className='grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-2 break-words text-sm [&_dd]:min-w-0 [&_dd]:break-words'>
                    <dt className='text-gray-500'>{copy.table.provider}</dt>
                    <dd>{getDisplayValue(item.provider, copy.common.empty)}</dd>
                    <dt className='text-gray-500'>{copy.table.priority}</dt>
                    <dd>{getDisplayValue(item.priority, copy.common.empty)}</dd>
                    <dt className='text-gray-500'>{copy.table.active}</dt>
                    <dd>{formatBooleanLabel(item.is_active, copy)}</dd>
                    <dt className='text-gray-500'>{copy.table.priceFactor}</dt>
                    <dd>
                      {getDisplayValue(item.price_factor, copy.common.empty)}
                    </dd>
                  </dl>
                  <div className='mt-3 flex flex-wrap gap-2'>
                    {!editing && (
                      <button
                        type='button'
                        className='min-h-11 rounded border border-gray-300 px-3 py-2 text-gray-700 disabled:opacity-60'
                        disabled={updatingPriceFactorFor !== null}
                        onClick={() => startEditing(item)}
                      >
                        {copy.common.update}
                      </button>
                    )}
                  </div>
                  <MobileExpandableFields
                    id={`line-number-fields-${identity}`}
                    expanded={expandedIds.has(identity)}
                    onToggle={() => toggleExpanded(identity)}
                    showMoreLabel={copy.common.showMore}
                    showLessLabel={copy.common.showLess}
                  >
                    <dl className='grid min-w-0 grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-3 gap-y-2 break-words text-sm [&_dd]:min-w-0 [&_dd]:break-words'>
                      <dt className='text-gray-500'>{copy.table.row}</dt>
                      <dd>{index + 1}</dd>
                      <dt className='text-gray-500'>{copy.table.lineNumber}</dt>
                      <dd>
                        {getDisplayValue(item.line_number, copy.common.empty)}
                      </dd>
                    </dl>
                    {editing && (
                      <div className='space-y-3'>
                        <label className='block text-sm font-medium text-gray-700'>
                          {copy.table.priceFactor}
                          <input
                            aria-label={`${copy.table.priceFactor} ${item.line_number}`}
                            type='number'
                            min='0'
                            step='0.01'
                            className='mt-1 min-h-11 w-full rounded border border-gray-300 px-3 text-base'
                            value={priceFactor}
                            onChange={event =>
                              setPriceFactor(event.target.value)
                            }
                            onClick={event => event.stopPropagation()}
                          />
                        </label>
                        <div className='flex flex-wrap gap-2'>
                          <button
                            type='button'
                            className='min-h-11 rounded bg-blue-600 px-3 py-2 text-white disabled:opacity-60'
                            disabled={
                              updatingPriceFactorFor === item.line_number
                            }
                            onClick={() =>
                              void savePriceFactor(item.line_number)
                            }
                          >
                            {updatingPriceFactorFor === item.line_number
                              ? copy.common.loading
                              : copy.common.save}
                          </button>
                          <button
                            type='button'
                            className='min-h-11 rounded border border-gray-300 px-3 py-2 text-gray-700 disabled:opacity-60'
                            disabled={
                              updatingPriceFactorFor === item.line_number
                            }
                            onClick={cancelEditing}
                          >
                            {copy.common.cancel}
                          </button>
                        </div>
                      </div>
                    )}
                  </MobileExpandableFields>
                </article>
              );
            })
          )}
        </div>
      )}
    </section>
  );
};

export default LineNumbersTable;
