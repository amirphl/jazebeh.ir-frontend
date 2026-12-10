import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, Download, LoaderCircle } from 'lucide-react';
import Button from '../../../components/ui/Button';
import { useTranslation } from '../../../hooks/useTranslation';
import { TransactionHistoryItem } from '../../../types/payments';
import apiService from '../../../services/api';
import { useToast } from '../../../hooks/useToast';
import { downloadBlob } from '../utils/download';
import { WalletCopy } from '../translations';

interface HistoryTableProps {
  items: TransactionHistoryItem[];
  loading: boolean;
  error: string | null;
  page: number;
  hasNext: boolean;
  accessToken?: string | null;
  language: string;
  currencyLabel: string;
  formatDatetime: (iso: string) => string;
  onNext: () => void;
  onPrev: () => void;
  onRefresh: () => void | Promise<void>;
  copy: WalletCopy;
}

type HistoryKind = 'charge-free' | 'charge-credit' | 'agency-share' | 'refund';
type InvoiceAction = 'download-file' | 'download-pdf' | 'notify' | 'disabled';

interface HistoryRow {
  id: string;
  source: TransactionHistoryItem;
  kind: HistoryKind;
  amount: number;
}

const getPositive = (value?: number | null) => Math.max(0, Number(value || 0));

const getDepositMethodLabel = (
  depositMethod: TransactionHistoryItem['deposit_method'],
  copy: WalletCopy
) => {
  const normalized =
    typeof depositMethod === 'string' ? depositMethod.trim() : '';
  if (!normalized) return '-';
  return copy.depositMethods[normalized] || normalized;
};

const buildHistoryRows = (items: TransactionHistoryItem[]): HistoryRow[] => {
  return items.flatMap(item => {
    const freeInc = getPositive(item.amount);
    const creditInc = getPositive(item.customer_credit);
    const agencyShare = getPositive(item.agency_share_with_tax);
    const refund = getPositive(item.refund);

    const rows: HistoryRow[] = [];
    if (freeInc > 0) {
      rows.push({
        id: `${item.uuid}-charge-free`,
        source: item,
        kind: 'charge-free',
        amount: freeInc,
      });
    }
    if (creditInc > 0) {
      rows.push({
        id: `${item.uuid}-charge-credit`,
        source: item,
        kind: 'charge-credit',
        amount: creditInc,
      });
    }
    if (agencyShare > 0) {
      rows.push({
        id: `${item.uuid}-agency-share`,
        source: item,
        kind: 'agency-share',
        amount: agencyShare,
      });
    }

    if (refund > 0) {
      rows.push({
        id: `${item.uuid}-refund`,
        source: item,
        kind: 'refund',
        amount: refund,
      });
    }

    return rows;
  });
};

const HistoryTable: React.FC<HistoryTableProps> = ({
  items,
  loading,
  error,
  page,
  hasNext,
  accessToken,
  currencyLabel,
  formatDatetime,
  onNext,
  onPrev,
  onRefresh,
  copy,
}) => {
  const { t } = useTranslation();
  const { showError, showSuccess } = useToast();
  const [loadingActionId, setLoadingActionId] = useState<string | null>(null);
  const notificationPendingRef = useRef(false);
  const structuredInvoiceRequestRef = useRef<AbortController | null>(null);
  const previousAccessTokenRef = useRef(accessToken);
  const rows = useMemo(() => buildHistoryRows(items), [items]);

  useEffect(() => {
    if (previousAccessTokenRef.current === accessToken) return;
    previousAccessTokenRef.current = accessToken;
    structuredInvoiceRequestRef.current?.abort();
    structuredInvoiceRequestRef.current = null;
    setLoadingActionId(current =>
      current && current.startsWith('structured:') ? null : current
    );
  }, [accessToken]);

  useEffect(
    () => () => {
      structuredInvoiceRequestRef.current?.abort();
      structuredInvoiceRequestRef.current = null;
    },
    []
  );

  const kindLabel = (kind: HistoryKind) => {
    switch (kind) {
      case 'charge-free':
        return copy.historyKindLabels.chargeFree;
      case 'charge-credit':
        return copy.historyKindLabels.chargeCredit;
      case 'agency-share':
        return copy.historyKindLabels.agencyShare;
      case 'refund':
        return copy.historyKindLabels.refund;
      default:
        return '-';
    }
  };

  const getInvoiceErrorMessage = (errorCodeOrMessage?: string) => {
    switch (errorCodeOrMessage) {
      case 'INVALID_TRANSACTION_UUID':
        return copy.invoiceErrors.invalidTransactionUuid;
      case 'TRANSACTION_NOT_FOUND':
        return copy.invoiceErrors.transactionNotFound;
      case 'FORBIDDEN':
        return copy.invoiceErrors.forbidden;
      case 'INVOICE_ISSUE_REQUEST_RATE_LIMITED':
        return copy.invoiceErrors.rateLimited;
      case 'INVOICE_ALREADY_ASSIGNED':
        return copy.invoiceErrors.alreadyAssigned;
      case 'INVOICE_ISSUE_REQUEST_FAILED':
        return copy.invoiceErrors.issueRequestFailed;
      case 'Unauthorized - Please log in again':
      case 'UNAUTHORIZED':
      case 'Unauthorized':
        return copy.invoiceErrors.unauthorized;
      default:
        return undefined;
    }
  };

  const getStructuredInvoiceErrorMessage = (code?: string) => {
    const normalized = (code || '').trim().toUpperCase();
    if (normalized.includes('FORBIDDEN') || normalized.includes('DENIED')) {
      return copy.invoiceErrors.structuredForbidden;
    }
    if (
      normalized.includes('NOT_FOUND') ||
      normalized.includes('UNAVAILABLE')
    ) {
      return copy.invoiceErrors.structuredUnavailable;
    }
    return getInvoiceErrorMessage(code);
  };

  const resolveInvoiceAction = (row: HistoryRow): InvoiceAction => {
    if (!accessToken || row.kind !== 'charge-free') return 'disabled';
    const hasInvoiceUUID = Boolean(row.source.customer_invoice_uuid);
    if (hasInvoiceUUID) return 'download-file';
    if (row.source.transaction_invoice_id != null) return 'download-pdf';
    return 'notify';
  };

  const handleDownloadInvoice = async (row: HistoryRow) => {
    if (
      row.kind !== 'charge-free' ||
      !accessToken ||
      !row.source.customer_invoice_uuid ||
      row.amount < 0
    )
      return;
    setLoadingActionId(row.id);
    apiService.setAccessToken(accessToken);

    try {
      const resp = await apiService.downloadMultimedia(
        row.source.customer_invoice_uuid
      );
      if (!resp.success || !resp.blob) {
        const errorCode = resp.message;
        showError(
          getInvoiceErrorMessage(errorCode) || copy.invoiceErrors.downloadFailed
        );
        return;
      }
      downloadBlob(resp.blob, resp.filename || `invoice-${row.source.uuid}`);
    } catch (e) {
      showError(
        getInvoiceErrorMessage(e instanceof Error ? e.message : undefined) ||
          copy.invoiceErrors.downloadFailed
      );
    } finally {
      setLoadingActionId(null);
    }
  };

  const handleDownloadStructuredInvoice = async (row: HistoryRow) => {
    if (
      row.kind !== 'charge-free' ||
      !accessToken ||
      row.source.transaction_invoice_id == null ||
      structuredInvoiceRequestRef.current
    )
      return;

    const controller = new AbortController();
    const requestKey = `structured:${row.id}`;
    structuredInvoiceRequestRef.current = controller;
    setLoadingActionId(requestKey);
    apiService.setAccessToken(accessToken);

    try {
      const response = await apiService.getTransactionInvoice(row.source.uuid, {
        signal: controller.signal,
      });
      if (structuredInvoiceRequestRef.current !== controller) return;

      if (!response.success || !response.blob) {
        const errorCode = response.message;
        if (errorCode === 'UNAUTHORIZED') return;
        showError(
          getStructuredInvoiceErrorMessage(errorCode) ||
            copy.invoiceErrors.downloadFailed
        );
        if (errorCode.toUpperCase().includes('NOT_FOUND')) {
          try {
            void Promise.resolve(onRefresh()).catch(() => {});
          } catch {
            // Keep the invoice feedback visible if history refresh fails.
          }
        }
        return;
      }

      downloadBlob(
        response.blob,
        response.filename || `invoice-${row.source.uuid}.pdf`
      );
    } catch (error) {
      if (structuredInvoiceRequestRef.current !== controller) return;
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        showError(
          getStructuredInvoiceErrorMessage(
            error instanceof Error ? error.message : undefined
          ) || copy.invoiceErrors.downloadFailed
        );
      }
    } finally {
      if (structuredInvoiceRequestRef.current === controller) {
        structuredInvoiceRequestRef.current = null;
        setLoadingActionId(null);
      }
    }
  };

  const handleNotifyInvoiceIssue = async (row: HistoryRow) => {
    if (
      row.kind !== 'charge-free' ||
      !accessToken ||
      row.source.customer_invoice_uuid ||
      row.source.transaction_invoice_id != null ||
      notificationPendingRef.current
    )
      return;
    notificationPendingRef.current = true;
    setLoadingActionId(row.id);
    apiService.setAccessToken(accessToken);

    try {
      const resp = await apiService.notifyInvoiceIssueRequest({
        transaction_uuid: row.source.uuid,
      });
      if (!resp.success) {
        const errorCode = resp.error?.code || resp.message;
        if (
          errorCode === 'CONFLICT_ERROR' ||
          errorCode === 'INVOICE_ALREADY_ASSIGNED' ||
          errorCode === 'TRANSACTION_INVOICE_CONFLICT'
        ) {
          showError(copy.invoiceErrors.alreadyAssigned);
          try {
            void Promise.resolve(onRefresh()).catch(() => {});
          } catch {
            // Preserve the conflict feedback if a refresh callback throws.
          }
          return;
        }
        showError(
          getInvoiceErrorMessage(errorCode) ||
            resp.message ||
            copy.invoiceErrors.issueRequestFailed
        );
        return;
      }
      showSuccess(copy.invoiceNotifySuccess);
    } catch (e) {
      showError(
        getInvoiceErrorMessage(e instanceof Error ? e.message : undefined) ||
          copy.invoiceErrors.issueRequestFailed
      );
    } finally {
      notificationPendingRef.current = false;
      setLoadingActionId(null);
    }
  };

  const handleInvoiceAction = async (row: HistoryRow) => {
    const action = resolveInvoiceAction(row);
    if (action === 'download-file') {
      await handleDownloadInvoice(row);
      return;
    }
    if (action === 'download-pdf') {
      await handleDownloadStructuredInvoice(row);
      return;
    }
    if (action === 'notify') {
      await handleNotifyInvoiceIssue(row);
    }
  };

  const renderInvoiceIcon = (row: HistoryRow) => {
    const action = resolveInvoiceAction(row);
    if (loadingActionId === `structured:${row.id}`)
      return <LoaderCircle className='h-4 w-4 animate-spin' />;
    if (action === 'download-file' || action === 'download-pdf')
      return <Download className='h-4 w-4' />;
    if (action === 'notify') return <BellRing className='h-4 w-4' />;
    return <Download className='h-4 w-4' />;
  };

  const isRowActionDisabled = (row: HistoryRow) => {
    return (
      resolveInvoiceAction(row) === 'disabled' ||
      loadingActionId === row.id ||
      loadingActionId === `structured:${row.id}`
    );
  };

  const getInvoiceActionLabel = (row: HistoryRow) => {
    const action = resolveInvoiceAction(row);
    if (action === 'notify') return copy.table.invoiceNotifyIssue;
    if (action === 'download-pdf') return copy.table.invoiceDownload;
    return copy.table.invoiceDownload;
  };

  return (
    <div className='pt-8'>
      <h2 className='text-lg font-medium text-gray-900 mb-4'>
        {copy.historyTitle}
      </h2>
      <div className='overflow-x-auto'>
        <table className='min-w-full divide-y divide-gray-200'>
          <thead className='bg-gray-50'>
            <tr>
              <th className='px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                {copy.table.row}
              </th>
              <th className='px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                {copy.table.datetime}
              </th>
              <th className='px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                {copy.table.kind}
              </th>
              <th className='px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                {copy.table.depositMethod}
              </th>
              <th className='px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                {copy.table.amount}
              </th>
              <th className='px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                {copy.table.invoice}
              </th>
            </tr>
          </thead>
          <tbody className='bg-white divide-y divide-gray-200'>
            {error && (
              <tr>
                <td colSpan={6} className='px-4 py-6 text-center text-red-600'>
                  {error}
                </td>
              </tr>
            )}
            {!error && rows.length === 0 && !loading && (
              <tr>
                <td colSpan={6} className='px-4 py-6 text-center text-gray-500'>
                  {copy.table.noTransactions}
                </td>
              </tr>
            )}
            {rows.map((row, idx) => {
              return (
                <tr key={row.id} className='hover:bg-gray-50'>
                  <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-900 text-center'>
                    {idx + 1}
                  </td>
                  <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-900 text-center'>
                    {formatDatetime(row.source.datetime)}
                  </td>
                  <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-900 text-center'>
                    {kindLabel(row.kind)}
                  </td>
                  <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-900 text-center'>
                    {getDepositMethodLabel(row.source.deposit_method, copy)}
                  </td>
                  <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-900 text-center'>
                    {`${row.amount.toLocaleString()} ${currencyLabel}`}
                  </td>
                  <td className='px-4 py-3 whitespace-nowrap text-sm text-gray-900 text-center'>
                    {row.kind === 'charge-free' ? (
                      <Button
                        size='sm'
                        variant='outline'
                        onClick={() => handleInvoiceAction(row)}
                        disabled={isRowActionDisabled(row)}
                        aria-label={
                          loadingActionId === `structured:${row.id}`
                            ? copy.loading
                            : getInvoiceActionLabel(row)
                        }
                        aria-busy={loadingActionId === `structured:${row.id}`}
                        title={getInvoiceActionLabel(row)}
                      >
                        {renderInvoiceIcon(row)}
                      </Button>
                    ) : (
                      <span className='text-gray-400'>-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className='flex justify-between items-center mt-4'>
        <Button
          variant='outline'
          onClick={onPrev}
          disabled={loading || page === 1}
        >
          {t('common.previous')}
        </Button>
        <Button
          variant='outline'
          onClick={onNext}
          disabled={loading || !hasNext}
        >
          {t('common.next')}
        </Button>
      </div>
    </div>
  );
};

export default HistoryTable;
