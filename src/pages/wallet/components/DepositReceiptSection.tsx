import {
  MIN_DEPOSIT_CHARGE,
  MAX_DEPOSIT_CHARGE,
  DEPOSIT_CHARGE_STEP,
} from '../constants';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Button from '../../../components/ui/Button';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import { Download } from 'lucide-react';
import { downloadBlob } from '../utils/download';
import { useToast } from '../../../hooks/useToast';
import { getWalletCopy } from '../translations';
import apiService from '../../../services/api';
import { useDepositReceipts } from '../hooks/useDepositReceipts';
import {
  DepositReceiptItem,
  TransactionHistoryItem,
  ProformaPreviewResponse,
  UpdateDepositReceiptFileRequest,
} from '../../../types/payments';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { ProformaData } from '../utils/proforma';
import ProformaPreview from './ProformaPreview';

interface DepositReceiptSectionProps {
  accessToken: string | null | undefined;
  language: string;
  currencyLabel: string;
  amount: number | '';
}

type FilePayload = UpdateDepositReceiptFileRequest & { file?: File };

const isValidDepositAmount = (amount: number | ''): amount is number => {
  return (
    typeof amount === 'number' &&
    amount >= MIN_DEPOSIT_CHARGE &&
    amount <= MAX_DEPOSIT_CHARGE &&
    amount % DEPOSIT_CHARGE_STEP === 0
  );
};

const DepositReceiptSection: React.FC<DepositReceiptSectionProps> = ({
  accessToken,
  language,
  currencyLabel,
  amount,
}) => {
  const { showError, showSuccess } = useToast();
  const langCode = (language || 'en').toLowerCase() === 'fa' ? 'FA' : 'EN';
  const copy = useMemo(() => getWalletCopy(language), [language]);
  const { items, loading, loadingMore, error, refresh, pagination, pageSize, setPageSize, hasMore, loadNextPage } = useDepositReceipts(
    accessToken,
    langCode
  );

  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === 'undefined' || !hasMore || loading || loadingMore || error) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void loadNextPage();
    }, { rootMargin: '200px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, error, loadNextPage]);

  const [filePayload, setFilePayload] = useState<FilePayload | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [note, setNote] = useState('');
  const [selectedReceiptNote, setSelectedReceiptNote] = useState<string | null>(null);
  const [invoiceLoading, setInvoiceLoading] = useState<string | null>(null);
  const [receiptTransactions, setReceiptTransactions] = useState<Record<string, TransactionHistoryItem>>({});
  const [invoiceLookup, setInvoiceLookup] = useState<'idle' | 'loading' | 'failed'>('idle');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [proformaAmountLoading, setProformaAmountLoading] = useState(false);
  const [proformaPreview, setProformaPreview] = useState<ProformaData | null>(
    null
  );
  const [lastProformaAmount, setLastProformaAmount] = useState<number | null>(
    null
  );
  const lastProformaPayloadRef = useRef<{
    data: ProformaData;
    lang: string;
  } | null>(null);
  const [downloadLoadingId, setDownloadLoadingId] = useState<string | null>(
    null
  );

  const amountValid = isValidDepositAmount(amount);
  const taxedAmount = amountValid ? Math.round(amount * 1.1) : null;
  useEffect(() => {
    if (!accessToken) return;
    const unresolved = new Map(items.filter(item =>
      item.status.toLowerCase() === 'approved' &&
      (!item.customer_invoice_uuid && (item.transaction_invoice_id == null || !item.transaction_uuid))
    ).map(item => [item.uuid, item]));
    if (!unresolved.size) {
      setInvoiceLookup('idle');
      setReceiptTransactions({});
      return;
    }
    let cancelled = false;
    setInvoiceLookup('loading');
    const loadTransactions = async () => {
      const matches: Record<string, TransactionHistoryItem> = {};
      let page = 1;
      try {
        apiService.setAccessToken(accessToken);
        while (unresolved.size && !cancelled) {
          const response = await apiService.getPaymentHistory({ page, page_size: 100 });
          if (!response.success || !response.data) throw new Error('Invoice lookup failed');
          const data = response.data;
          for (const transaction of data.items || []) {
            for (const [receiptUuid, receipt] of unresolved) {
              if (transaction.receipt_uuid === receiptUuid || (receipt.transaction_uuid && transaction.uuid === receipt.transaction_uuid)) {
                matches[receiptUuid] = transaction;
                unresolved.delete(receiptUuid);
              }
            }
          }
          if (!data.pagination?.has_next) break;
          page += 1;
        }
        if (!cancelled) {
          setReceiptTransactions(matches);
          setInvoiceLookup('idle');
        }
      } catch {
        if (!cancelled) {
          setReceiptTransactions(matches);
          setInvoiceLookup('failed');
        }
      }
    };
    void loadTransactions();
    return () => { cancelled = true; };
  }, [accessToken, items]);
  const getLocalizedStatus = (status: string) => {
    const trimmed = status?.trim();
    if (!trimmed) return '-';
    const normalized =
      trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
    return copy.statuses[trimmed] || copy.statuses[normalized] || trimmed;
  };
  const getLocalizedRejectionReason = (reason?: string | null) => {
    const trimmed = reason?.trim();
    if (!trimmed) return null;
    return copy.depositRejectionReasons[trimmed] || trimmed;
  };
  const renderReceiptNote = (receiptNote?: string | null) => {
    if (!receiptNote?.trim()) return <span className='text-gray-400'>-</span>;
    const normalizedNote = receiptNote.replace(/\s+/g, ' ').trim();
    const characters = Array.from(normalizedNote);
    const preview = characters.slice(0, 80).join('');
    return (
      <button
        type='button'
        onClick={() => setSelectedReceiptNote(receiptNote)}
        className='max-w-full break-words text-start text-primary-700 underline hover:text-primary-900'
      >
        {preview}{characters.length > 80 ? '…' : ''}
      </button>
    );
  };
  const renderInvoiceActions = (receipt: DepositReceiptItem) => {
    const transaction = receiptTransactions[receipt.uuid];
    const transactionUuid = receipt.transaction_uuid || transaction?.uuid;
    const structuredInvoiceId = receipt.transaction_invoice_id ?? transaction?.transaction_invoice_id;
    const uploadedInvoiceUuid = receipt.customer_invoice_uuid || transaction?.customer_invoice_uuid;
    if (!(structuredInvoiceId != null && transactionUuid) && !uploadedInvoiceUuid) {
      const isApproved = receipt.status.toLowerCase() === 'approved';
      const label = isApproved && invoiceLookup === 'loading'
        ? (langCode === 'FA' ? 'در حال بررسی فاکتور…' : 'Checking invoice…')
        : isApproved && invoiceLookup === 'failed'
          ? (langCode === 'FA' ? 'بررسی فاکتور ناموفق بود' : 'Could not check invoice')
          : isApproved && !transactionUuid
            ? (langCode === 'FA' ? 'اتصال به تراکنش مشخص نیست' : 'Transaction link unavailable')
            : (langCode === 'FA' ? 'فاکتور در اطلاعات تراکنش موجود نیست' : 'Invoice not present in transaction data');
      return <span className='text-xs text-gray-500'>{label}</span>;
    }
    const download = async (structured: boolean) => {
      if (!accessToken) return;
      setInvoiceLoading(receipt.uuid);
      apiService.setAccessToken(accessToken);
      try {
        const response = structured && transactionUuid
          ? await apiService.getTransactionInvoice(transactionUuid)
          : await apiService.downloadMultimedia(uploadedInvoiceUuid!);
        if (!response.success || !response.blob) {
          showError(response.message || copy.invoiceErrors.downloadFailed);
          return;
        }
        downloadBlob(response.blob, response.filename || `invoice-${receipt.uuid}${structured ? '.pdf' : ''}`);
      } catch {
        showError(copy.invoiceErrors.downloadFailed);
      } finally {
        setInvoiceLoading(null);
      }
    };
    return <div className='flex flex-wrap justify-center gap-2'>
      {structuredInvoiceId != null && transactionUuid && <Button size='sm' variant='outline' disabled={invoiceLoading === receipt.uuid} onClick={() => download(true)}>{copy.table.invoiceDownload} (PDF)</Button>}
      {uploadedInvoiceUuid && <Button size='sm' variant='outline' disabled={invoiceLoading === receipt.uuid} onClick={() => download(false)}>{copy.table.invoiceDownload}</Button>}
    </div>;
  };

  const handleFileSelect = async (file: File) => {
    if (!file) return;
    if (!amountValid) {
      showError(copy.depositNeedAmount);
      return;
    }
    const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!allowed.includes(file.type)) {
      showError(copy.depositUploadLabel);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showError(copy.depositFileTooLarge);
      return;
    }
    const base64 = await readFileAsBase64(file);
    setFilePayload({
      file_name: file.name,
      content_type: file.type,
      file_size: file.size,
      file_base64: base64,
      file,
    });
  };

  const onPickFile = () => {
    if (!amountValid) {
      showError(copy.depositNeedAmount);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleSubmit = () => {
    if (!amountValid) {
      showError(copy.depositNeedAmount);
      return;
    }
    if (!filePayload) {
      showError(copy.depositNeedFile);
      return;
    }
    setConfirmOpen(true);
  };

  const confirmSubmit = async () => {
    if (!accessToken || !filePayload || taxedAmount === null) return;
    setSubmitting(true);
    apiService.setAccessToken(accessToken);
    try {
      const resp = await apiService.submitDepositReceipt({
        amount: taxedAmount,
        note,
        lang: langCode,
        file_name: filePayload.file_name,
        content_type: filePayload.content_type,
        file_size: filePayload.file_size,
        file_base64: filePayload.file_base64,
      });
      if (!resp.success) {
        showError(resp.message || 'Failed to submit receipt');
        return;
      }
      showSuccess(copy.depositSubmit);
      setFilePayload(null);
      setNote('');
      refresh(langCode);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setSubmitting(false);
      setConfirmOpen(false);
    }
  };

  const handleDownloadFile = async (receipt: DepositReceiptItem) => {
    if (!accessToken) return;
    setDownloadLoadingId(receipt.uuid);
    apiService.setAccessToken(accessToken);
    try {
      const resp = await apiService.downloadDepositReceiptFile(receipt.uuid);
      if (!resp.success || !resp.blob) {
        showError(resp.message || copy.depositDownloadFile);
        return;
      }
      const fallbackName =
        resp.filename || receipt.file_name || `receipt-${receipt.uuid}.pdf`;
      downloadBlob(resp.blob, fallbackName);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setDownloadLoadingId(null);
    }
  };

  const handleProformaByAmount = async () => {
    if (!accessToken) return;
    if (!amountValid || taxedAmount === null) {
      showError(copy.depositNeedAmount);
      return;
    }

    if (
      lastProformaAmount === taxedAmount &&
      lastProformaPayloadRef.current?.lang === langCode
    ) {
      setProformaPreview(lastProformaPayloadRef.current.data);
      return;
    }

    setProformaAmountLoading(true);
    apiService.setAccessToken(accessToken);
    try {
      const resp = await apiService.previewProformaInvoiceByAmount(
        taxedAmount,
        langCode
      );
      if (!resp.success || !resp.data) {
        showError(resp.message || copy.depositProforma);
        return;
      }
      const payload = (resp.data as ProformaPreviewResponse).data || resp.data;
      lastProformaPayloadRef.current = { data: payload, lang: langCode };
      setLastProformaAmount(taxedAmount);
      setProformaPreview(payload);
    } catch (e) {
      showError(e instanceof Error ? e.message : 'Network error');
    } finally {
      setProformaAmountLoading(false);
    }
  };

  return (
    <div
      className='space-y-4 border border-gray-200 rounded-lg p-4'
      dir={language.toLowerCase() === 'fa' ? 'rtl' : 'ltr'}
    >
      <div className='flex flex-col md:flex-row md:items-center md:justify-between gap-3'>
        <div className='space-y-1'>
          <h3 className='text-lg font-semibold text-gray-900'>
            {copy.depositTitle}
          </h3>
          <p className='text-xs text-gray-500'>{copy.depositSizeHint}</p>
          {amountValid && taxedAmount !== null ? (
            <div className='space-y-1 text-sm text-gray-700'>
              <p>
                {copy.modalChargeAmount}{' '}
                {amount.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')}{' '}
                {currencyLabel}
              </p>
              <p>
                {copy.modalTax}{' '}
                {(taxedAmount - amount).toLocaleString(
                  language === 'fa' ? 'fa-IR' : 'en-US'
                )}{' '}
                {currencyLabel}
              </p>
              <p className='font-semibold text-gray-900'>
                {copy.depositTransferTotal}{' '}
                {taxedAmount.toLocaleString(
                  language === 'fa' ? 'fa-IR' : 'en-US'
                )}{' '}
                {currencyLabel}
              </p>
            </div>
          ) : (
            <p className='text-sm text-gray-700'>{copy.depositNeedAmount}</p>
          )}
        </div>
        <div className='flex items-center gap-3'>
          <Button
            variant='outline'
            onClick={onPickFile}
            disabled={!amountValid}
          >
            {copy.depositSelectFile}
          </Button>
          <input
            type='file'
            accept='image/jpeg,image/png,application/pdf'
            className='hidden'
            ref={fileInputRef}
            onChange={e => {
              const f = e.target.files?.[0];
              if (f) handleFileSelect(f);
            }}
          />
          <Button
            variant='primary'
            onClick={handleSubmit}
            disabled={submitting || !amountValid}
          >
            {copy.depositSubmit}
          </Button>
        </div>
      </div>

      {filePayload && (
        <div className='text-sm text-gray-700'>
          {filePayload.file_name} • {(filePayload.file_size / 1024).toFixed(1)}{' '}
          KB
        </div>
      )}

      <div className='flex flex-wrap gap-3'>
        <Button
          variant='outline'
          onClick={handleProformaByAmount}
          disabled={proformaAmountLoading || !amountValid}
        >
          {proformaAmountLoading ? 'Loading…' : copy.depositProforma}
        </Button>
      </div>

      <div className='space-y-2'>
        <div className='flex items-center justify-between'>
          <h4 className='font-semibold text-gray-900'>
            {copy.depositTableTitle}
          </h4>
          {loading && <span className='text-sm text-gray-500'>Loading…</span>}
          {error && <span className='text-sm text-red-600'>{error}</span>}
        </div>
        <div className='space-y-3 md:hidden'>
          {items.map(item => (
            <article key={item.uuid} className='rounded-lg border border-gray-200 bg-white p-3 text-sm'>
              <dl className='grid grid-cols-1 gap-2'>
                <div className='flex justify-between gap-3'>
                  <dt className='font-medium text-gray-600'>{copy.depositColumnAmount}</dt>
                  <dd className='text-end'>{item.amount.toLocaleString()} {currencyLabel}</dd>
                </div>
                <div className='flex justify-between gap-3'>
                  <dt className='font-medium text-gray-600'>{copy.depositColumnStatus}</dt>
                  <dd>{getLocalizedStatus(item.status)}</dd>
                </div>
                <div className='flex justify-between gap-3'>
                  <dt className='font-medium text-gray-600'>{copy.depositColumnCreated}</dt>
                  <dd className='text-end'>{new Date(item.created_at).toLocaleString()}</dd>
                </div>
                <div>
                  <dt className='font-medium text-gray-600'>{copy.depositColumnRejection}</dt>
                  <dd className='break-words'>{getLocalizedRejectionReason(item.rejection_note || item.status_reason) || '-'}</dd>
                </div>
                <div>
                  <dt className='font-medium text-gray-600'>{copy.depositColumnNote}</dt>
                  <dd>{renderReceiptNote(item.note)}</dd>
                </div>
                <div className='flex items-center justify-between gap-3'>
                  <dt className='font-medium text-gray-600'>{copy.depositColumnPreview}</dt>
                  <dd>
                    {item.preview_base64 && item.preview_type?.startsWith('image/') ? (
                      <img src={`data:${item.preview_type};base64,${item.preview_base64}`} alt='preview' className='h-12 w-12 rounded object-cover' />
                    ) : item.preview_type || copy.depositNoFile}
                  </dd>
                </div>
              </dl>
              <div className='mt-3 flex justify-end border-t border-gray-100 pt-3'>
                {renderInvoiceActions(item)}
                <Button size='sm' variant='outline' onClick={() => handleDownloadFile(item)} disabled={downloadLoadingId === item.uuid} aria-label={copy.depositDownloadFile}>
                  <Download className='h-4 w-4' />
                </Button>
              </div>
            </article>
          ))}
          {items.length === 0 && !loading && !error && <p className='py-4 text-center text-sm text-gray-500'>{copy.table.noTransactions}</p>}
        </div>
        <div className='hidden max-w-full overflow-x-auto md:block'>
          <table className='w-full min-w-[900px] table-fixed divide-y divide-gray-200 text-sm text-center'>
            <thead className='bg-gray-50 text-center'>
              <tr>
                <th className='px-3 py-2 text-gray-600'>
                  {copy.depositColumnAmount}
                </th>
                <th className='px-3 py-2 text-gray-600'>
                  {copy.depositColumnStatus}
                </th>
                <th className='px-3 py-2 text-gray-600'>
                  {copy.depositColumnCreated}
                </th>
                <th className='px-3 py-2 text-gray-600'>
                  {copy.depositColumnPreview}
                </th>
                <th className='w-[16%] px-3 py-2 text-gray-600'>
                  {copy.depositColumnRejection}
                </th>
                <th className='w-[20%] px-3 py-2 text-gray-600'>
                  {copy.depositColumnNote}
                </th>
                <th className='px-3 py-2 text-gray-600'>
                  {copy.depositColumnDownload}
                </th>
                <th className='px-3 py-2 text-gray-600'>{copy.table.invoice}</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-gray-100 text-center'>
              {items.map(item => (
                <tr key={item.uuid} className='bg-white'>
                  <td className='px-3 py-2'>
                    {item.amount.toLocaleString()} {currencyLabel}
                  </td>
                  <td className='px-3 py-2'>
                    {getLocalizedStatus(item.status)}
                  </td>
                  <td className='px-3 py-2'>
                    {new Date(item.created_at).toLocaleString()}
                  </td>
                  <td className='px-3 py-2'>
                    {item.preview_base64 ? (
                      item.preview_type &&
                      item.preview_type.startsWith('image/') ? (
                        <img
                          src={`data:${item.preview_type};base64,${item.preview_base64}`}
                          alt='preview'
                          className='h-12 w-12 object-cover rounded'
                        />
                      ) : (
                        <span className='text-gray-500'>
                          {item.preview_type || copy.depositNoFile}
                        </span>
                      )
                    ) : (
                      <span className='text-gray-400'>
                        {copy.depositNoFile}
                      </span>
                    )}
                  </td>
                  <td className='px-3 py-2 break-words'>
                    {getLocalizedRejectionReason(
                      item.rejection_note || item.status_reason
                    ) || <span className='text-gray-400'>-</span>}
                  </td>
                  <td className='px-3 py-2 whitespace-pre-wrap break-words'>
                    {renderReceiptNote(item.note)}
                  </td>
                  <td className='px-3 py-2'>
                    <Button
                      size='sm'
                      variant='outline'
                      onClick={() => handleDownloadFile(item)}
                      disabled={downloadLoadingId === item.uuid}
                      aria-label={copy.depositDownloadFile}
                    >
                      <Download className='h-4 w-4' />
                    </Button>
                  </td>
                  <td className='px-3 py-2'>{renderInvoiceActions(item)}</td>
                </tr>
              ))}
              {items.length === 0 && !loading && !error && (
                <tr>
                  <td
                    className='px-3 py-4 text-center text-gray-500'
                    colSpan={8}
                  >
                    {copy.table.noTransactions}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className='flex flex-wrap items-center justify-between gap-2 text-sm text-gray-600'>
          <label>
            {langCode === 'FA' ? 'تعداد در هر صفحه' : 'Receipts per page'}{' '}
            <select value={pageSize} onChange={event => setPageSize(Number(event.target.value))} className='rounded border border-gray-300 p-1'>
              {[3, 10, 25, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
          {pagination && <span>{items.length} / {pagination.total} · {langCode === 'FA' ? 'صفحه' : 'Page'} {pagination.page} / {pagination.total_pages}</span>}
          {loadingMore && <span>{langCode === 'FA' ? 'در حال بارگذاری…' : 'Loading…'}</span>}
          {error && <button type='button' className='underline' onClick={() => pagination ? loadNextPage() : refresh()}>{langCode === 'FA' ? 'تلاش مجدد' : 'Retry'}</button>}
        </div>
        {hasMore && <div ref={loadMoreRef} aria-hidden='true' />}
      </div>

      {proformaPreview && (
        <ProformaPreview
          data={proformaPreview}
          language={language}
          onClose={() => setProformaPreview(null)}
        />
      )}

      <SatrapDialog
        open={selectedReceiptNote !== null}
        title={copy.depositColumnNote}
        closeLabel={copy.close}
        presentation='sheet'
        desktopMaxWidthClassName='sm:max-w-md'
        onClose={() => setSelectedReceiptNote(null)}
      >
        <p className='whitespace-pre-wrap break-words' dir='auto'>
          {selectedReceiptNote}
        </p>
      </SatrapDialog>

      <ConfirmationModal
        isOpen={confirmOpen}
        onConfirm={confirmSubmit}
        onCancel={() => setConfirmOpen(false)}
        title={copy.depositConfirmTitle}
        confirmText={copy.depositSubmit}
        cancelText={copy.pay}
        loading={submitting}
      >
        <p className='text-sm text-gray-700'>{copy.depositConfirmBody}</p>
        <div className='mt-4' dir={langCode === 'FA' ? 'rtl' : 'ltr'}>
          <label
            htmlFor='deposit-receipt-note'
            className='block text-sm font-medium text-gray-700'
          >
            {copy.depositNote}
          </label>
          <textarea
            id='deposit-receipt-note'
            value={note}
            onChange={e =>
              setNote(Array.from(e.target.value).slice(0, 2000).join(''))
            }
            rows={3}
            disabled={submitting}
            className='mt-1 block w-full rounded-md border border-gray-300 p-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 disabled:opacity-60'
          />
          <p className='mt-1 text-xs text-gray-500'>
            {Array.from(note).length} / 2000
          </p>
        </div>
      </ConfirmationModal>
    </div>
  );
};

export default DepositReceiptSection;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] || '';
      resolve(base64);
    };
    reader.onerror = err => reject(err);
    reader.readAsDataURL(file);
  });
}
