import React, { useEffect, useMemo, useRef, useState } from 'react';
import MobileExpandableFields from '../../../components/admin/MobileExpandableFields';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import { Download } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { useToast } from '../../../hooks/useToast';
import { useLanguage } from '../../../hooks/useLanguage';
import { adminPaymentsTranslations } from '../translations';
import { useAdminDepositReceipts } from '../hooks/useAdminDepositReceipts';
import { adminPaymentsApi } from '../api';
import { downloadBlob } from '../../wallet/utils/download';
import {
  AdminUpdateDepositReceiptStatusRequest,
  DepositReceiptItem,
} from '../../../types/payments';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { formatAdminPaymentsDateTime, formatAdminPaymentsRial } from '../utils';

interface AdminDepositReceiptsSectionProps {
  onReceiptStatusUpdated?: () => void;
}

const beforeTaxAmount = (amount: number) => Math.round(amount / 1.1);

const AdminDepositReceiptsSection: React.FC<
  AdminDepositReceiptsSectionProps
> = ({ onReceiptStatusUpdated }) => {
  const { language } = useLanguage();
  const copy = useMemo(
    () =>
      adminPaymentsTranslations[language as 'en' | 'fa'] ||
      adminPaymentsTranslations.en,
    [language]
  );
  const { showError, showSuccess } = useToast();
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const appliedFilters = useRef(JSON.stringify(['', '', '']));
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [langFilter, setLangFilter] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [pendingAction, setPendingAction] = useState<{
    receipt: DepositReceiptItem;
    action: 'approve' | 'reject';
  } | null>(null);
  const [pendingReason, setPendingReason] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  const {
    items,
    loading,
    loadingMore,
    hasMore,
    error,
    refresh,
    loadNextPage,
    mutateStatus,
  } = useAdminDepositReceipts({
    status: statusFilter || undefined,
    lang: langFilter || undefined,
    customer_name: customerName.trim() || undefined,
  });
  useEffect(() => {
    const node = loadMoreRef.current;
    if (
      !node ||
      typeof IntersectionObserver === 'undefined' ||
      !hasMore ||
      loading ||
      loadingMore ||
      error
    )
      return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) void loadNextPage();
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, error, loadNextPage]);
  const renderCustomerFullName = (receipt: DepositReceiptItem) => {
    const fullName = receipt.customer_full_name?.trim();
    return fullName || <span className='text-gray-400'>-</span>;
  };
  const renderNote = (note?: string | null) => {
    if (!note?.trim()) return <span className='text-gray-400'>-</span>;
    const characters = Array.from(note.replace(/\s+/g, ' ').trim());
    const preview = characters.slice(0, 80).join('');
    return (
      <button
        type='button'
        onClick={() => setSelectedNote(note)}
        className='max-w-full break-words text-start text-primary-700 underline hover:text-primary-900'
      >
        {preview}
        {characters.length > 80 ? '…' : ''}
      </button>
    );
  };

  const handleRefresh = () => {
    const filters = JSON.stringify([
      statusFilter,
      langFilter,
      customerName.trim(),
    ]);
    if (filters !== appliedFilters.current) {
      setExpanded(new Set());
      appliedFilters.current = filters;
    }
    return refresh({
      status: statusFilter || undefined,
      lang: langFilter || undefined,
      customer_name: customerName.trim() || undefined,
    });
  };

  const handleDownload = async (receipt: DepositReceiptItem) => {
    try {
      const res = await adminPaymentsApi.downloadDepositReceiptFile(
        receipt.uuid
      );
      if (!res.success || !res.blob) {
        showError(res.message || copy.receipts.errors.downloadFailed);
        return;
      }
      const fallbackName =
        res.filename || receipt.file_name || `${receipt.uuid}.pdf`;
      downloadBlob(res.blob, fallbackName);
    } catch (e) {
      showError(copy.receipts.errors.downloadFailed);
    }
  };

  const handleStatus = async (
    receipt: DepositReceiptItem,
    action: 'approve' | 'reject'
  ) => {
    setPendingAction({ receipt, action });
    setPendingReason('');
  };

  const confirmPendingAction = async () => {
    if (!pendingAction) return;
    if (updatingStatus) return;
    const payload: AdminUpdateDepositReceiptStatusRequest = {
      receipt_uuid: pendingAction.receipt.uuid,
      action: pendingAction.action,
      reason:
        pendingAction.action === 'reject'
          ? pendingReason || undefined
          : undefined,
    };
    setUpdatingStatus(true);
    try {
      const res = await adminPaymentsApi.updateDepositReceiptStatus(payload);
      if (!res.success) {
        showError(res.message || copy.receipts.errors.updateFailed);
      } else {
        showSuccess(copy.receipts.success.statusUpdated);
        mutateStatus(
          pendingAction.receipt.uuid,
          payload.action === 'approve' ? 'approved' : 'rejected'
        );
        handleRefresh();
        onReceiptStatusUpdated?.();
      }
    } catch {
      showError(copy.receipts.errors.updateFailed);
    } finally {
      setUpdatingStatus(false);
      setPendingAction(null);
      setPendingReason('');
    }
  };

  return (
    <div className='rounded-lg border border-gray-200 bg-white p-4 shadow-sm space-y-4'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <div>
          <h2 className='text-xl font-semibold'>{copy.receipts.title}</h2>
        </div>
        <div className='flex flex-wrap gap-2 text-sm'>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className='min-h-11 min-w-0 rounded border border-gray-300 px-2 py-1 text-base md:min-h-0 md:text-sm'
          >
            <option value=''>{copy.receipts.statusFilter}</option>
            <option value='pending'>pending</option>
            <option value='approved'>approved</option>
            <option value='rejected'>rejected</option>
          </select>
          <select
            value={langFilter}
            onChange={e => setLangFilter(e.target.value)}
            className='min-h-11 min-w-0 rounded border border-gray-300 px-2 py-1 text-base md:min-h-0 md:text-sm'
          >
            <option value=''>{copy.receipts.langFilter}</option>
            <option value='FA'>FA</option>
            <option value='EN'>EN</option>
          </select>
          <input
            type='text'
            value={customerName}
            placeholder={copy.receipts.customerFilter}
            onChange={e => setCustomerName(e.target.value)}
            className='min-h-11 min-w-0 w-full rounded border border-gray-300 px-2 py-1 text-base sm:w-40 md:min-h-0 md:text-sm'
          />
          <Button
            size='sm'
            variant='outline'
            onClick={handleRefresh}
            disabled={loading}
          >
            {copy.receipts.refresh}
          </Button>
        </div>
      </div>

      {error && <p className='text-sm text-red-600'>{error}</p>}

      <div className='space-y-3 lg:hidden'>
        {items.map(item => (
          <article
            key={item.uuid}
            className='min-w-0 rounded-lg border border-gray-200 p-3 text-sm'
          >
            <dl className='space-y-2 break-words'>
              <div>
                <dt className='font-medium'>
                  {copy.receipts.table.customerFullName}
                </dt>
                <dd>{renderCustomerFullName(item)}</dd>
              </div>
              <div>
                <dt className='font-medium'>{copy.receipts.table.amount}</dt>
                <dd>
                  {formatAdminPaymentsRial(beforeTaxAmount(item.amount), language)}
                </dd>
              </div>
              <div>
                <dt className='font-medium'>{copy.receipts.table.status}</dt>
                <dd className='capitalize'>{item.status}</dd>
              </div>
              <div>
                <dt className='font-medium'>{copy.receipts.table.created}</dt>
                <dd>
                  {formatAdminPaymentsDateTime(item.created_at, language)}
                </dd>
              </div>
            </dl>
            <MobileExpandableFields
              id={`receipt-fields-${item.uuid}`}
              expanded={expanded.has(item.uuid)}
              onToggle={() =>
                setExpanded(previous => {
                  const next = new Set(previous);
                  if (next.has(item.uuid)) next.delete(item.uuid);
                  else next.add(item.uuid);
                  return next;
                })
              }
              showMoreLabel={language === 'fa' ? 'نمایش بیشتر' : 'Show more'}
              showLessLabel={language === 'fa' ? 'نمایش کمتر' : 'Show less'}
            >
              <dl className='space-y-2 break-words'>
                <div>
                  <dt className='font-medium'>{copy.receipts.table.preview}</dt>
                  <dd>
                    {item.preview_base64 ? (
                      item.preview_type?.startsWith('image/') ? (
                        <img
                          src={`data:${item.preview_type};base64,${item.preview_base64}`}
                          alt={copy.receipts.table.preview}
                          className='max-h-32 max-w-full rounded object-contain'
                        />
                      ) : (
                        item.preview_type
                      )
                    ) : (
                      '-'
                    )}
                  </dd>
                </div>
                <div>
                  <dt className='font-medium'>{copy.receipts.table.note}</dt>
                  <dd className='whitespace-pre-wrap break-words'>
                    {renderNote(item.note)}
                  </dd>
                </div>
                <div>
                  <dt className='font-medium'>{copy.receipts.table.reason}</dt>
                  <dd>{item.rejection_note || item.status_reason || '-'}</dd>
                </div>
              </dl>
            </MobileExpandableFields>
            <div className='mt-3 flex flex-wrap gap-2'>
              <Button
                size='sm'
                variant='outline'
                onClick={() => handleDownload(item)}
                aria-label={copy.receipts.table.download}
                className='min-h-11'
              >
                <Download className='h-4 w-4' />
              </Button>
              <Button
                size='sm'
                variant='primary'
                onClick={() => handleStatus(item, 'approve')}
                disabled={item.status !== 'pending'}
                className='min-h-11'
              >
                {copy.receipts.table.approve}
              </Button>
              <Button
                size='sm'
                variant='danger'
                onClick={() => handleStatus(item, 'reject')}
                disabled={item.status !== 'pending'}
                className='min-h-11'
              >
                {copy.receipts.table.reject}
              </Button>
            </div>
          </article>
        ))}
        {items.length === 0 && !loading && (
          <p className='py-4 text-center text-gray-500'>
            {copy.receipts.noData}
          </p>
        )}
      </div>

      <div className='hidden overflow-auto lg:block'>
        <table className='min-w-full divide-y divide-gray-200 text-sm text-center'>
          <thead className='bg-gray-50 text-gray-700'>
            <tr>
              <th className='px-3 py-2'>
                {copy.receipts.table.customerFullName}
              </th>
              <th className='px-3 py-2'>{copy.receipts.table.amount}</th>
              <th className='px-3 py-2'>{copy.receipts.table.status}</th>
              {/* <th className='px-3 py-2'>{copy.receipts.table.lang}</th> */}
              <th className='px-3 py-2'>{copy.receipts.table.created}</th>
              <th className='px-3 py-2'>{copy.receipts.table.preview}</th>
              <th className='w-32 px-3 py-2'>
                {copy.receipts.table.note}
              </th>
              <th className='px-3 py-2'>{copy.receipts.table.download}</th>
              <th className='px-3 py-2'>{copy.receipts.table.approve}</th>
              <th className='px-3 py-2'>{copy.receipts.table.reject}</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-gray-100'>
            {items.map(item => (
              <tr key={item.uuid} className='bg-white'>
                <td className='px-3 py-2'>{renderCustomerFullName(item)}</td>
                <td className='px-3 py-2'>
                  {formatAdminPaymentsRial(beforeTaxAmount(item.amount), language)}
                </td>
                <td className='px-3 py-2 capitalize'>{item.status}</td>
                <td className='px-3 py-2'>
                  {formatAdminPaymentsDateTime(item.created_at, language)}
                </td>
                <td className='px-3 py-2'>
                  {item.preview_base64 ? (
                    item.preview_type?.startsWith('image/') ? (
                      <img
                        src={`data:${item.preview_type};base64,${item.preview_base64}`}
                        alt='preview'
                        className='h-12 w-12 object-cover rounded mx-auto'
                      />
                    ) : (
                      <span className='text-gray-500'>{item.preview_type}</span>
                    )
                  ) : (
                    <span className='text-gray-400'>-</span>
                  )}
                </td>
                <td className='w-32 max-w-[8rem] px-3 py-2 whitespace-pre-wrap break-words'>
                  {renderNote(item.note)}
                </td>
                <td className='px-3 py-2'>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => handleDownload(item)}
                  >
                    <Download className='h-4 w-4' />
                  </Button>
                </td>
                <td className='px-3 py-2'>
                  <Button
                    size='sm'
                    variant='primary'
                    onClick={() => handleStatus(item, 'approve')}
                    disabled={item.status !== 'pending'}
                  >
                    {copy.receipts.table.approve}
                  </Button>
                </td>
                <td className='px-3 py-2'>
                  <Button
                    size='sm'
                    variant='danger'
                    onClick={() => handleStatus(item, 'reject')}
                    disabled={item.status !== 'pending'}
                  >
                    {copy.receipts.table.reject}
                  </Button>
                </td>
              </tr>
            ))}
            {items.length === 0 && !loading && (
              <tr>
                <td className='px-3 py-4 text-center text-gray-500' colSpan={9}>
                  {copy.receipts.noData}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {hasMore && !error && (
        <div ref={loadMoreRef} className='py-3 text-center' aria-live='polite'>
          {loadingMore ? (
            <span className='text-sm text-gray-500'>
              {language === 'fa' ? 'در حال بارگذاری…' : 'Loading more…'}
            </span>
          ) : (
            <Button
              size='sm'
              variant='outline'
              onClick={() => void loadNextPage()}
            >
              {language === 'fa' ? 'بارگذاری بیشتر' : 'Load more'}
            </Button>
          )}
        </div>
      )}

      <SatrapDialog
        open={selectedNote !== null}
        title={copy.receipts.table.note}
        closeLabel={copy.receipts.cancel}
        presentation='sheet'
        desktopMaxWidthClassName='sm:max-w-md'
        onClose={() => setSelectedNote(null)}
      >
        <p className='whitespace-pre-wrap break-words' dir='auto'>
          {selectedNote}
        </p>
      </SatrapDialog>

      <ConfirmationModal
        isOpen={!!pendingAction}
        onConfirm={confirmPendingAction}
        onCancel={() => {
          if (updatingStatus) return;
          setPendingAction(null);
        }}
        title={
          pendingAction?.action === 'approve'
            ? copy.receipts.table.approve
            : copy.receipts.table.reject
        }
        confirmText={
          pendingAction?.action === 'approve'
            ? copy.receipts.table.approve
            : copy.receipts.table.reject
        }
        cancelText={copy.receipts.cancel || 'Close'}
        loading={updatingStatus}
      >
        <div className='space-y-3'>
          <p className='text-sm text-gray-700'>
            {pendingAction?.action === 'approve'
              ? copy.receipts.confirmApprove || 'Approve this receipt?'
              : copy.receipts.confirmReject || 'Reject this receipt?'}
          </p>
          {pendingAction?.action === 'reject' && (
            <div className='space-y-1'>
              <label className='text-xs text-gray-600'>
                {copy.receipts.table.reason}
              </label>
              <textarea
                className='w-full rounded border border-gray-300 px-2 py-1 text-base sm:text-sm'
                rows={3}
                value={pendingReason}
                onChange={e => setPendingReason(e.target.value)}
                placeholder={copy.receipts.table.reason}
              />
            </div>
          )}
        </div>
      </ConfirmationModal>
    </div>
  );
};

export default AdminDepositReceiptsSection;
