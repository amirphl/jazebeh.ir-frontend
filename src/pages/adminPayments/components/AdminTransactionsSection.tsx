import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Download, FileText, FileUp, Trash2, UserCircle } from 'lucide-react';
import Button from '../../../components/ui/Button';
import MobileExpandableFields from '../../../components/admin/MobileExpandableFields';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import ConfirmationModal from '../../../components/ConfirmationModal';
import { useLanguage } from '../../../hooks/useLanguage';
import { useToast } from '../../../hooks/useToast';
import { adminPaymentsTranslations } from '../translations';
import { useAdminTransactions } from '../hooks/useAdminTransactions';
import { AdminTransactionItem } from '../../../types/payments';
import { AdminTransactionInvoice } from '../../../types/payments';
import { adminPaymentsApi } from '../api';
import { formatAdminPaymentsDateTime, formatAdminPaymentsRial } from '../utils';
import { getAdminInvoiceLifecycleState } from '../utils/invoiceLifecycle';
import AdminSavedInvoicePreview from './AdminSavedInvoicePreview';
import { getWalletCopy } from '../../wallet/translations';
import AdminHtmlInvoiceEditor, {
  AdminHtmlInvoiceDraft,
} from './AdminHtmlInvoiceEditor';
import {
  buildAdminTransactionInvoiceRequest,
  buildAdminTransactionInvoiceUpdateRequest,
  isInvoiceDraftValid,
} from '../utils/invoicePayload';

const DEFAULT_PAGE_SIZE = 20;
const TOAST_DURATION_MS = 15_000;
const isUuid = (value?: string | null) =>
  Boolean(
    value &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  );

type InvoiceLookup =
  | { status: 'loading' }
  | { status: 'absent' }
  | { status: 'saved'; invoice: AdminTransactionInvoice }
  | { status: 'error'; message: string };

const toRfc3339 = (value: string): string | undefined => {
  if (!value) return undefined;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
};

// Temporary assumption until the transaction API supplies the tax-inclusive total.
const afterTaxAmount = (amount: number) => amount + Math.round(amount * 0.1);

interface AdminTransactionsSectionProps {
  refreshSignal?: number;
}

const AdminTransactionsSection: React.FC<AdminTransactionsSectionProps> = ({
  refreshSignal,
}) => {
  const { language } = useLanguage();
  const copy = useMemo(
    () =>
      adminPaymentsTranslations[language as 'en' | 'fa'] ||
      adminPaymentsTranslations.en,
    [language]
  );
  const { showError, showSuccess } = useToast();
  const {
    data,
    loading,
    params,
    refresh,
    setInvoiceAttached,
    setTransactionInvoiceId,
  } = useAdminTransactions({
    page: 1,
    page_size: DEFAULT_PAGE_SIZE,
  });

  const appliedFilters = useRef(
    JSON.stringify(['', '', '', DEFAULT_PAGE_SIZE])
  );
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [selectedNote, setSelectedNote] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [selectedTx, setSelectedTx] = useState<AdminTransactionItem | null>(
    null
  );
  const [selectedCustomerTx, setSelectedCustomerTx] =
    useState<AdminTransactionItem | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedHtmlTx, setSelectedHtmlTx] =
    useState<AdminTransactionItem | null>(null);
  const [htmlDrafts, setHtmlDrafts] = useState<
    Map<string, AdminHtmlInvoiceDraft>
  >(() => new Map());
  const [attaching, setAttaching] = useState(false);
  const attachingRef = useRef(false);
  const [fileLoadingUuid, setFileLoadingUuid] = useState<string | null>(null);
  const fileLoadingRef = useRef(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    transaction: AdminTransactionItem;
    format: 'file' | 'html';
  } | null>(null);
  const [invoiceLookups, setInvoiceLookups] = useState<
    Map<string, InvoiceLookup>
  >(() => new Map());
  const invoiceLookupsRef = useRef(invoiceLookups);
  const mountedRef = useRef(false);
  const lookupQueueRef = useRef<Array<() => Promise<void>>>([]);
  const lookupPromisesRef = useRef(new Map<string, Promise<InvoiceLookup>>());
  const activeLookupsRef = useRef(0);
  const [htmlMutationUuid, setHtmlMutationUuid] = useState<string | null>(null);
  const htmlMutationRef = useRef<string | null>(null);
  const [htmlConflictUuid, setHtmlConflictUuid] = useState<string | null>(null);
  const [editingSavedHtmlInvoice, setEditingSavedHtmlInvoice] = useState(false);
  const [htmlInvoiceFieldError, setHtmlInvoiceFieldError] = useState<{
    uuid: string;
    kind: 'number-conflict' | 'invalid' | 'immutable';
  } | null>(null);

  const renderNote = (note?: string | null) => {
    if (!note?.trim()) return <span className='text-gray-400'>-</span>;
    const characters = Array.from(note.replace(/\s+/g, ' ').trim());
    return (
      <button
        type='button'
        onClick={() => setSelectedNote(note)}
        className='max-w-full break-words text-start text-primary-700 underline hover:text-primary-900'
        dir='auto'
      >
        {characters.slice(0, 80).join('')}
        {characters.length > 80 ? '…' : ''}
      </button>
    );
  };

  const setInvoiceLookup = useCallback(
    (uuid: string, lookup: InvoiceLookup) => {
      const next = new Map(invoiceLookupsRef.current);
      next.set(uuid, lookup);
      invoiceLookupsRef.current = next;
      if (mountedRef.current) setInvoiceLookups(next);
    },
    []
  );

  const pumpLookupQueue = useCallback(() => {
    while (activeLookupsRef.current < 4 && lookupQueueRef.current.length) {
      const task = lookupQueueRef.current.shift();
      if (!task) continue;
      activeLookupsRef.current += 1;
      void task().finally(() => {
        activeLookupsRef.current -= 1;
        pumpLookupQueue();
      });
    }
  }, []);

  const lookupTransactionInvoice = useCallback(
    (uuid: string, force = false): Promise<InvoiceLookup> => {
      const pending = lookupPromisesRef.current.get(uuid);
      if (pending) return pending;
      const cached = invoiceLookupsRef.current.get(uuid);
      if (!force && cached && cached.status !== 'loading') {
        return Promise.resolve(cached);
      }

      setInvoiceLookup(uuid, { status: 'loading' });
      let resolveLookup!: (lookup: InvoiceLookup) => void;
      const promise = new Promise<InvoiceLookup>(resolve => {
        resolveLookup = resolve;
      });
      lookupPromisesRef.current.set(uuid, promise);
      lookupQueueRef.current.push(async () => {
        try {
          const response = await adminPaymentsApi.getTransactionInvoice(uuid);
          const lookup: InvoiceLookup =
            response.success && response.data
              ? { status: 'saved', invoice: response.data }
              : response.error?.code === 'TRANSACTION_INVOICE_NOT_FOUND'
                ? { status: 'absent' }
                : { status: 'error', message: response.message };
          setInvoiceLookup(uuid, lookup);
          resolveLookup(lookup);
        } catch (error) {
          const lookup: InvoiceLookup = {
            status: 'error',
            message: error instanceof Error ? error.message : 'Lookup failed',
          };
          setInvoiceLookup(uuid, lookup);
          resolveLookup(lookup);
        } finally {
          lookupPromisesRef.current.delete(uuid);
        }
      });
      pumpLookupQueue();
      return promise;
    },
    [pumpLookupQueue, setInvoiceLookup]
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const getErrorMessage = useCallback(
    (errorCode?: string) => {
      switch (errorCode) {
        case 'INVALID_PAGE':
          return copy.transactions.errors.invalidPage;
        case 'INVALID_PAGE_SIZE':
          return copy.transactions.errors.invalidPageSize;
        case 'INVALID_START_DATE':
          return copy.transactions.errors.invalidStartDate;
        case 'INVALID_END_DATE':
          return copy.transactions.errors.invalidEndDate;
        case 'START_DATE_AFTER_END_DATE':
          return copy.transactions.errors.startDateAfterEndDate;
        case 'TRANSACTION_NOT_FOUND':
          return copy.transactions.errors.transactionNotFound;
        case 'PAYMENT_REQUEST_NOT_FOUND':
          return copy.transactions.errors.paymentRequestNotFound;
        case 'INVOICE_UUID_REQUIRED':
          return copy.transactions.errors.invoiceUuidRequired;
        case 'INVOICE_UUID_INVALID':
          return copy.transactions.errors.invoiceUuidInvalid;
        case 'INVOICE_UUID_MISMATCH':
          return copy.transactions.errors.invoiceUuidMismatch;
        case 'UNAUTHORIZED':
        case 'MISSING_ADMIN_ID':
          return copy.transactions.errors.unauthorized;
        case 'NETWORK_ERROR':
          return copy.transactions.errors.network;
        default:
          return '';
      }
    },
    [copy.transactions.errors]
  );

  const loadTransactions = useCallback(
    async (overrides?: Record<string, any>) => {
      const res = await refresh(overrides);
      if (!res || res.success) return;
      showError(
        getErrorMessage(res.error?.code) ||
          res.message ||
          copy.transactions.errors.listFailed,
        TOAST_DURATION_MS
      );
    },
    [refresh, showError, copy.transactions.errors.listFailed, getErrorMessage]
  );

  const applyFilters = async () => {
    const startRfc3339 = toRfc3339(startDate);
    const endRfc3339 = toRfc3339(endDate);
    if (startRfc3339 && endRfc3339 && startRfc3339 > endRfc3339) {
      showError(
        copy.transactions.errors.startDateAfterEndDate,
        TOAST_DURATION_MS
      );
      return;
    }

    const filters = JSON.stringify([
      customerName.trim(),
      startRfc3339 || '',
      endRfc3339 || '',
      pageSize,
    ]);
    if (filters !== appliedFilters.current || (params.page || 1) !== 1) {
      setExpanded(new Set());
      appliedFilters.current = filters;
    }
    await loadTransactions({
      page: 1,
      page_size: pageSize,
      customer_name: customerName.trim() || undefined,
      start_date: startRfc3339,
      end_date: endRfc3339,
    });
  };

  const changePage = async (nextPage: number) => {
    setExpanded(new Set());
    await loadTransactions({ page: nextPage, page_size: pageSize });
  };

  const handleAttachInvoice = async () => {
    if (!selectedTx) return;
    if (attachingRef.current) return;
    if (!selectedFile) {
      showError(copy.transactions.errors.fileRequired, TOAST_DURATION_MS);
      return;
    }

    attachingRef.current = true;
    setAttaching(true);
    try {
      const association = await lookupTransactionInvoice(selectedTx.uuid, true);
      if (association.status !== 'absent') {
        showError(
          association.status === 'error'
            ? copy.transactions.htmlInvoice.lookupFailed
            : copy.transactions.htmlInvoice.invoiceConflict,
          TOAST_DURATION_MS
        );
        return;
      }
      const uploadRes = await adminPaymentsApi.uploadMultimediaByAdmin(
        selectedTx.customer_id,
        selectedFile
      );
      if (!uploadRes.success || !uploadRes.data?.uuid) {
        showError(
          getErrorMessage(uploadRes.error?.code) ||
            uploadRes.message ||
            copy.transactions.errors.uploadFailed,
          TOAST_DURATION_MS
        );
        return;
      }

      const linkRes = await adminPaymentsApi.addInvoiceToTransaction({
        transaction_uuid: selectedTx.uuid,
        customer_invoice_uuid: uploadRes.data.uuid,
      });

      if (!linkRes.success) {
        if (linkRes.error?.code === 'TRANSACTION_INVOICE_CONFLICT') {
          await Promise.all([
            lookupTransactionInvoice(selectedTx.uuid, true),
            loadTransactions(),
          ]);
          showError(
            copy.transactions.htmlInvoice.invoiceConflict,
            TOAST_DURATION_MS
          );
          return;
        }
        showError(
          getErrorMessage(linkRes.error?.code) ||
            linkRes.message ||
            copy.transactions.errors.addInvoiceFailed,
          TOAST_DURATION_MS
        );
        return;
      }

      setInvoiceAttached(selectedTx.uuid, uploadRes.data.uuid);
      setHtmlDrafts(previous => {
        const next = new Map(previous);
        next.delete(selectedTx.uuid);
        return next;
      });
      showSuccess(copy.transactions.success.invoiceAttached, TOAST_DURATION_MS);
      setSelectedTx(null);
      setSelectedFile(null);
    } catch (e) {
      showError(
        getErrorMessage(e instanceof Error ? e.message : undefined) ||
          copy.transactions.errors.addInvoiceFailed,
        TOAST_DURATION_MS
      );
    } finally {
      attachingRef.current = false;
      setAttaching(false);
    }
  };

  const handleViewFileInvoice = async (item: AdminTransactionItem) => {
    if (!item.customer_invoice_uuid || fileLoadingRef.current) return;
    fileLoadingRef.current = true;
    setFileLoadingUuid(item.uuid);
    try {
      const response = await adminPaymentsApi.downloadMultimediaByAdmin(
        item.customer_invoice_uuid
      );
      if (!response.success || !response.blob) {
        showError(
          response.message || copy.transactions.errors.fileViewFailed,
          TOAST_DURATION_MS
        );
        return;
      }
      const url = URL.createObjectURL(response.blob);
      if (response.blob.type.startsWith('image/')) {
        setImagePreviewUrl(url);
        return;
      }
      if (response.blob.type === 'application/pdf') {
        const opened = window.open(url, '_blank', 'noopener,noreferrer');
        if (opened) {
          opened.focus();
          window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
          return;
        }
      }
      const link = document.createElement('a');
      link.href = url;
      link.download = response.filename || `invoice-${item.uuid}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      showError(copy.transactions.errors.fileViewFailed, TOAST_DURATION_MS);
    } finally {
      fileLoadingRef.current = false;
      setFileLoadingUuid(null);
    }
  };

  useEffect(() => {
    if (!imagePreviewUrl) return;
    return () => URL.revokeObjectURL(imagePreviewUrl);
  }, [imagePreviewUrl]);

  const openFileInvoiceAction = async (item: AdminTransactionItem) => {
    if (item.customer_invoice_uuid) {
      await handleViewFileInvoice(item);
      return;
    }
    if (!item.transaction_invoice_id) {
      setSelectedTx(item);
      setSelectedFile(null);
    } else {
      showError(
        copy.transactions.htmlInvoice.invoiceConflict,
        TOAST_DURATION_MS
      );
    }
  };

  const openHtmlInvoiceAction = async (item: AdminTransactionItem) => {
    setEditingSavedHtmlInvoice(false);
    setHtmlInvoiceFieldError(null);
    if (item.customer_invoice_uuid && !item.transaction_invoice_id) {
      showError(copy.transactions.invoice.mutuallyExclusive, TOAST_DURATION_MS);
      return;
    }
    if (!item.transaction_invoice_id) {
      setSelectedHtmlTx(item);
      return;
    }
    const lookup = await lookupTransactionInvoice(item.uuid, true);
    if (
      lookup.status === 'saved' ||
      (lookup.status === 'absent' && !item.transaction_invoice_id)
    ) {
      setSelectedHtmlTx(item);
    } else if (lookup.status === 'absent') {
      await loadTransactions();
      showError(copy.transactions.htmlInvoice.unavailable, TOAST_DURATION_MS);
    } else if (lookup.status === 'error') {
      showError(copy.transactions.htmlInvoice.lookupFailed, TOAST_DURATION_MS);
    }
  };

  const handleSubmitHtmlInvoice = async (
    item: AdminTransactionItem,
    draft: AdminHtmlInvoiceDraft,
    effectiveAmounts: { subtotal: string; tax: string; payable: string }
  ) => {
    if (htmlMutationRef.current || !isInvoiceDraftValid(draft)) return;
    const current = invoiceLookupsRef.current.get(item.uuid);
    const savedInvoice = current?.status === 'saved' ? current.invoice : null;
    const updatePayload = savedInvoice
      ? buildAdminTransactionInvoiceUpdateRequest(savedInvoice, draft)
      : null;
    if (
      savedInvoice &&
      !updatePayload?.invoice_date &&
      !updatePayload?.invoice_number
    ) {
      return;
    }
    setHtmlInvoiceFieldError(null);
    htmlMutationRef.current = item.uuid;
    setHtmlMutationUuid(item.uuid);
    try {
      const response = savedInvoice
        ? await adminPaymentsApi.updateTransactionInvoice(
            item.uuid,
            updatePayload!
          )
        : await adminPaymentsApi.createTransactionInvoice(
            buildAdminTransactionInvoiceRequest(
              item.uuid,
              draft,
              effectiveAmounts
            )
          );
      if (response.success && response.data) {
        setTransactionInvoiceId(item.uuid, response.data.id);
        setInvoiceLookup(item.uuid, {
          status: 'saved',
          invoice: response.data,
        });
        setHtmlConflictUuid(null);
        setHtmlInvoiceFieldError(null);
        if (savedInvoice) {
          setHtmlDrafts(previous => {
            const next = new Map(previous);
            next.delete(item.uuid);
            return next;
          });
          setEditingSavedHtmlInvoice(false);
          showSuccess(copy.transactions.htmlInvoice.updated, TOAST_DURATION_MS);
        } else {
          setHtmlDrafts(previous => {
            const next = new Map(previous);
            next.delete(item.uuid);
            return next;
          });
          showSuccess(copy.transactions.htmlInvoice.created, TOAST_DURATION_MS);
        }
        return;
      }

      if (response.error?.code === 'TRANSACTION_INVOICE_CONFLICT') {
        if (!savedInvoice) setHtmlConflictUuid(item.uuid);
        await Promise.all([
          lookupTransactionInvoice(item.uuid, true),
          loadTransactions(),
        ]);
        showError(
          copy.transactions.htmlInvoice.invoiceConflict,
          TOAST_DURATION_MS
        );
        return;
      }
      if (response.error?.code === 'TRANSACTION_INVOICE_NUMBER_CONFLICT') {
        setHtmlInvoiceFieldError({ uuid: item.uuid, kind: 'number-conflict' });
        return;
      }
      if (response.error?.code === 'TRANSACTION_INVOICE_INVALID') {
        setHtmlInvoiceFieldError({ uuid: item.uuid, kind: 'invalid' });
        return;
      }
      if (response.error?.code === 'TRANSACTION_INVOICE_IMMUTABLE_FIELD') {
        setHtmlInvoiceFieldError({ uuid: item.uuid, kind: 'immutable' });
        return;
      }
      showError(
        response.message || copy.transactions.htmlInvoice.createFailed,
        TOAST_DURATION_MS
      );
    } catch {
      showError(copy.transactions.htmlInvoice.createFailed, TOAST_DURATION_MS);
    } finally {
      htmlMutationRef.current = null;
      setHtmlMutationUuid(null);
    }
  };

  const handleDeleteHtmlInvoice = async () => {
    if (!deleteTarget || htmlMutationRef.current) {
      return;
    }
    const { transaction } = deleteTarget;
    if (deleteTarget.format === 'file') {
      htmlMutationRef.current = transaction.uuid;
      setHtmlMutationUuid(transaction.uuid);
      try {
        const response = await adminPaymentsApi.deleteTransactionFileInvoice(
          transaction.uuid
        );
        await loadTransactions();
        if (response.success) {
          setDeleteTarget(null);
          showSuccess(
            response.data?.detached
              ? copy.transactions.invoice.deleted
              : copy.transactions.invoice.alreadyDetached,
            TOAST_DURATION_MS
          );
        } else {
          const code = response.error?.code;
          const message =
            code === 'TRANSACTION_UUID_INVALID'
              ? copy.transactions.invoice.invalidTransaction
              : code === 'TRANSACTION_NOT_FOUND'
                ? copy.transactions.invoice.transactionNotFound
                : code === 'TRANSACTION_INVOICE_CONFLICT'
                  ? copy.transactions.invoice.structuredInvoiceExists
                  : code === 'INVOICE_ASSOCIATION_INVALID' ||
                      code === 'INVOICE_UUID_INVALID'
                    ? copy.transactions.invoice.invalidAssociation
                    : response.message ||
                      copy.transactions.invoice.deleteFailed;
          showError(message, TOAST_DURATION_MS);
          setDeleteTarget(null);
        }
      } catch {
        await loadTransactions();
        showError(copy.transactions.invoice.deleteFailed, TOAST_DURATION_MS);
        setDeleteTarget(null);
      } finally {
        htmlMutationRef.current = null;
        setHtmlMutationUuid(null);
      }
      return;
    }
    htmlMutationRef.current = transaction.uuid;
    setHtmlMutationUuid(transaction.uuid);
    try {
      const response = await adminPaymentsApi.deleteTransactionInvoice(
        transaction.uuid
      );
      if (response.success) {
        setHtmlConflictUuid(null);
        setDeleteTarget(null);
        setTransactionInvoiceId(transaction.uuid, null);
        setInvoiceLookup(transaction.uuid, { status: 'absent' });
        await Promise.all([
          lookupTransactionInvoice(transaction.uuid, true),
          loadTransactions(),
        ]);
        showSuccess(copy.transactions.htmlInvoice.deleted, TOAST_DURATION_MS);
        return;
      }
      if (response.error?.code === 'TRANSACTION_INVOICE_CONFLICT') {
        await lookupTransactionInvoice(transaction.uuid, true);
      }
      showError(
        response.message || copy.transactions.htmlInvoice.deleteFailed,
        TOAST_DURATION_MS
      );
    } catch {
      showError(copy.transactions.htmlInvoice.deleteFailed, TOAST_DURATION_MS);
    } finally {
      htmlMutationRef.current = null;
      setHtmlMutationUuid(null);
    }
  };

  useEffect(() => {
    if (refreshSignal === undefined) return;
    refresh();
    // refreshSignal intentionally triggers list recall after receipt status updates.
    // Use stable `refresh` to avoid callback-identity loops from `loadTransactions`.
  }, [refreshSignal, refresh]);

  const selectedInvoiceLookup = selectedHtmlTx
    ? invoiceLookups.get(selectedHtmlTx.uuid)
    : undefined;
  const selectedHtmlTransaction = selectedHtmlTx
    ? data.items.find(item => item.uuid === selectedHtmlTx.uuid) ||
      selectedHtmlTx
    : null;
  const hasDraftConflict = Boolean(
    selectedHtmlTx &&
    htmlConflictUuid === selectedHtmlTx.uuid &&
    htmlDrafts.has(selectedHtmlTx.uuid)
  );
  const selectedSavedInvoice =
    !hasDraftConflict && selectedInvoiceLookup?.status === 'saved'
      ? selectedInvoiceLookup.invoice
      : undefined;

  return (
    <div className='rounded-lg border border-gray-200 bg-white p-4 shadow-sm space-y-4'>
      <div className='flex flex-col gap-3 md:flex-row md:items-center md:justify-between'>
        <h2 className='text-xl font-semibold'>{copy.transactions.title}</h2>
        <div className='flex flex-wrap gap-2 text-sm'>
          <input
            type='text'
            value={customerName}
            placeholder={copy.transactions.customerNameFilter}
            onChange={e => setCustomerName(e.target.value)}
            className='min-h-11 min-w-0 w-full rounded border border-gray-300 px-2 py-1 text-base sm:w-40 lg:min-h-0 lg:text-sm'
          />
          <input
            type='datetime-local'
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className='min-h-11 min-w-0 max-w-full rounded border border-gray-300 px-2 py-1 text-base lg:min-h-0 lg:text-sm'
            title={copy.transactions.startDate}
          />
          <input
            type='datetime-local'
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className='min-h-11 min-w-0 max-w-full rounded border border-gray-300 px-2 py-1 text-base lg:min-h-0 lg:text-sm'
            title={copy.transactions.endDate}
          />
          <select
            value={pageSize}
            onChange={e => setPageSize(Number(e.target.value))}
            className='min-h-11 min-w-0 max-w-full rounded border border-gray-300 px-2 py-1 text-base lg:min-h-0 lg:text-sm'
            title={copy.transactions.pageSize}
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
          <Button size='sm' variant='outline' onClick={applyFilters}>
            {copy.transactions.applyFilters}
          </Button>
        </div>
      </div>

      <div className='space-y-3 lg:hidden'>
        {data.items.map(item => {
          const alreadyAttached = Boolean(item.customer_invoice_uuid);
          const hasHtml = Boolean(item.transaction_invoice_id);
          const invoiceConflict = alreadyAttached && hasHtml;
          const invalidFile =
            alreadyAttached && !isUuid(item.customer_invoice_uuid);
          const invoiceLookup = invoiceLookups.get(item.uuid);
          const lifecycle = getAdminInvoiceLifecycleState({
            hasFile: alreadyAttached,
            hasHtml,
            hasDraft: htmlDrafts.has(item.uuid),
            pending:
              (attaching && selectedTx?.uuid === item.uuid) ||
              htmlMutationUuid === item.uuid,
          });
          return (
            <article
              key={item.uuid}
              className='min-w-0 rounded-lg border border-gray-200 p-3 text-sm'
            >
              <dl className='space-y-2 break-words'>
                <div>
                  <dt className='font-medium'>
                    {copy.transactions.customerInfo.customerId}
                  </dt>
                  <dd>{item.customer_id}</dd>
                </div>
                <div>
                  <dt className='font-medium'>
                    {copy.transactions.table.amount}
                  </dt>
                  <dd>
                    {formatAdminPaymentsRial(item.amount, language)}
                  </dd>
                </div>
                <div>
                  <dt className='font-medium'>
                    {copy.transactions.table.datetime}
                  </dt>
                  <dd>
                    {formatAdminPaymentsDateTime(item.datetime, language)}
                  </dd>
                </div>
              </dl>
              <MobileExpandableFields
                id={`transaction-fields-${item.uuid}`}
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
                <dl className='break-words'>
                  <dt className='font-medium'>
                    {copy.transactions.customerInfo.fullName}
                  </dt>
                  <dd>
                    {item.customer_full_name ||
                      item.customer?.full_name ||
                      copy.transactions.customerInfo.missingValue}
                  </dd>
                  {item.receipt_method && <dd>{language === 'fa' ? 'فیش واریز' : 'Deposit receipt'}</dd>}
                </dl>
              </MobileExpandableFields>
              {item.note?.trim() && (
                <dl className='mt-2'>
                  <dt className='font-medium'>{copy.receipts.table.note}</dt>
                  <dd>{renderNote(item.note)}</dd>
                </dl>
              )}
              <div className='mt-3 flex flex-wrap gap-2'>
                {(invoiceConflict || invalidFile) && (
                  <span role='status'>
                    {copy.transactions.invoice.associationConflict}
                  </span>
                )}
                <Button
                  size='sm'
                  variant='outline'
                  className='min-h-11'
                  onClick={() => setSelectedCustomerTx(item)}
                  aria-label={copy.transactions.customerInfo.openModal}
                >
                  <UserCircle className='h-4 w-4' />
                </Button>
                <Button
                  size='sm'
                  variant='outline'
                  className='min-h-11'
                  disabled={
                    (!alreadyAttached && !lifecycle.canCreateFile) ||
                    fileLoadingUuid === item.uuid
                  }
                  onClick={() => openFileInvoiceAction(item)}
                  aria-label={
                    alreadyAttached
                      ? copy.transactions.invoice.view
                      : copy.transactions.invoice.openModal
                  }
                >
                  {alreadyAttached ? (
                    <Download className='h-4 w-4' />
                  ) : (
                    <FileUp className='h-4 w-4' />
                  )}
                </Button>
                <Button
                  size='sm'
                  variant='outline'
                  className='min-h-11'
                  disabled={
                    (alreadyAttached && !hasHtml) ||
                    invoiceLookup?.status === 'loading' ||
                    htmlMutationUuid === item.uuid ||
                    (!hasHtml && !lifecycle.canCreateHtml)
                  }
                  onClick={() => openHtmlInvoiceAction(item)}
                  aria-label={
                    invoiceLookup?.status === 'error'
                      ? copy.transactions.htmlInvoice.lookupFailed
                      : hasHtml
                        ? copy.transactions.htmlInvoice.savedInvoice
                        : lifecycle.canCreateHtml
                          ? copy.transactions.htmlInvoice.openModal
                          : copy.transactions.invoice.mutuallyExclusive
                  }
                >
                  <FileText className='h-4 w-4' />
                </Button>
                {alreadyAttached && !invoiceConflict && !invalidFile && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='min-h-11'
                    onClick={() =>
                      setDeleteTarget({
                        transaction: item,
                        format: 'file',
                      })
                    }
                    aria-label={copy.transactions.invoice.delete}
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                )}
                {hasHtml && !invoiceConflict && !invalidFile && (
                  <Button
                    size='sm'
                    variant='outline'
                    className='min-h-11'
                    onClick={() =>
                      setDeleteTarget({ transaction: item, format: 'html' })
                    }
                    aria-label={copy.transactions.htmlInvoice.deleteHtmlTitle}
                    disabled={htmlMutationUuid === item.uuid}
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                )}
              </div>
            </article>
          );
        })}
        {data.items.length === 0 && !loading && (
          <p className='py-4 text-center text-gray-500'>
            {copy.transactions.errors.noData}
          </p>
        )}
      </div>
      <div className='hidden overflow-auto lg:block'>
        <table className='min-w-full divide-y divide-gray-200 text-sm text-center'>
          <thead className='bg-gray-50 text-gray-700'>
            <tr>
              <th className='px-3 py-2'>{copy.transactions.table.datetime}</th>
              <th className='px-3 py-2'>
                {copy.transactions.table.customerId}
              </th>
              <th className='px-3 py-2'>{copy.receipts.table.note}</th>
              <th className='px-3 py-2'>{copy.transactions.table.amount}</th>
              <th className='px-3 py-2'>
                {copy.transactions.table.customerInfo}
              </th>
              {/* <th className='px-3 py-2'>{copy.transactions.table.status}</th> */}
              {/* <th className='px-3 py-2'>{copy.transactions.table.operation}</th> */}
              {/* <th className='px-3 py-2'>{copy.transactions.table.source}</th> */}
              {/* <th className='px-3 py-2'>
                {copy.transactions.table.externalRef}
              </th> */}
              <th className='px-3 py-2'>{copy.transactions.table.invoice}</th>
              <th className='px-3 py-2'>
                {copy.transactions.table.htmlInvoice}
              </th>
            </tr>
          </thead>
          <tbody className='divide-y divide-gray-100'>
            {data.items.map(item => {
              const alreadyAttached = Boolean(item.customer_invoice_uuid);
              const hasHtml = Boolean(item.transaction_invoice_id);
              const invoiceConflict = alreadyAttached && hasHtml;
              const invalidFile =
                alreadyAttached && !isUuid(item.customer_invoice_uuid);
              const invoiceLookup = invoiceLookups.get(item.uuid);
              const lifecycle = getAdminInvoiceLifecycleState({
                hasFile: alreadyAttached,
                hasHtml,
                hasDraft: htmlDrafts.has(item.uuid),
                pending:
                  (attaching && selectedTx?.uuid === item.uuid) ||
                  htmlMutationUuid === item.uuid,
              });
              return (
                <tr key={item.uuid} className='bg-white'>
                  <td className='px-3 py-2'>
                    {formatAdminPaymentsDateTime(item.datetime, language)}
                  </td>
                  <td className='px-3 py-2'>
                    {item.customer_full_name ||
                      item.customer?.full_name ||
                      copy.transactions.customerInfo.missingValue}
                    {item.receipt_method && <div>{language === 'fa' ? 'فیش واریز' : 'Deposit receipt'}</div>}
                  </td>
                  <td className='px-3 py-2 max-w-xs whitespace-pre-wrap break-words' dir='auto'>
                    {renderNote(item.note)}
                  </td>
                  <td className='px-3 py-2'>
                    {formatAdminPaymentsRial(item.amount, language)}
                  </td>
                  <td className='px-3 py-2'>
                    <Button
                      size='sm'
                      variant='outline'
                      onClick={() => setSelectedCustomerTx(item)}
                      title={copy.transactions.customerInfo.openModal}
                    >
                      <UserCircle className='h-4 w-4' />
                    </Button>
                  </td>
                  {/* <td className='px-3 py-2 capitalize'>{item.status}</td> */}
                  {/* <td className='px-3 py-2'>{item.operation}</td> */}
                  {/* <td className='px-3 py-2'>{item.source}</td> */}
                  {/* <td className='px-3 py-2'>{item.external_ref || '-'}</td> */}
                  <td className='px-3 py-2'>
                    <div className='flex justify-center gap-2'>
                      <Button
                        size='sm'
                        variant='outline'
                        disabled={
                          (!alreadyAttached && !lifecycle.canCreateFile) ||
                          fileLoadingUuid === item.uuid
                        }
                        onClick={() => openFileInvoiceAction(item)}
                        title={
                          alreadyAttached
                            ? copy.transactions.invoice.view
                            : copy.transactions.invoice.openModal
                        }
                      >
                        {alreadyAttached ? (
                          <Download className='h-4 w-4' />
                        ) : (
                          <FileUp className='h-4 w-4' />
                        )}
                      </Button>
                      {alreadyAttached && !invoiceConflict && !invalidFile && (
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() =>
                            setDeleteTarget({
                              transaction: item,
                              format: 'file',
                            })
                          }
                          title={copy.transactions.invoice.delete}
                          aria-label={copy.transactions.invoice.delete}
                        >
                          <Trash2 className='h-4 w-4' />
                        </Button>
                      )}
                    </div>
                  </td>
                  <td className='px-3 py-2'>
                    <div className='flex justify-center gap-2'>
                      <Button
                        size='sm'
                        variant='outline'
                        disabled={
                          alreadyAttached && !hasHtml
                            ? true
                            : invoiceLookup?.status === 'loading' ||
                              htmlMutationUuid === item.uuid ||
                              (!hasHtml && !lifecycle.canCreateHtml)
                        }
                        onClick={() => openHtmlInvoiceAction(item)}
                        title={
                          invoiceLookup?.status === 'error'
                            ? copy.transactions.htmlInvoice.lookupFailed
                            : hasHtml
                              ? copy.transactions.htmlInvoice.savedInvoice
                              : lifecycle.canCreateHtml
                                ? copy.transactions.htmlInvoice.openModal
                                : copy.transactions.invoice.mutuallyExclusive
                        }
                        aria-label={
                          invoiceLookup?.status === 'error'
                            ? copy.transactions.htmlInvoice.lookupFailed
                            : hasHtml
                              ? copy.transactions.htmlInvoice.savedInvoice
                              : lifecycle.canCreateHtml
                                ? copy.transactions.htmlInvoice.openModal
                                : copy.transactions.invoice.mutuallyExclusive
                        }
                      >
                        <FileText className='h-4 w-4' />
                      </Button>
                      {hasHtml && !invoiceConflict && !invalidFile && (
                        <Button
                          size='sm'
                          variant='outline'
                          onClick={() =>
                            setDeleteTarget({
                              transaction: item,
                              format: 'html',
                            })
                          }
                          title={copy.transactions.htmlInvoice.deleteHtmlTitle}
                          aria-label={
                            copy.transactions.htmlInvoice.deleteHtmlTitle
                          }
                          disabled={htmlMutationUuid === item.uuid}
                        >
                          <Trash2 className='h-4 w-4' />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {data.items.length === 0 && !loading && (
              <tr>
                <td className='px-3 py-4 text-center text-gray-500' colSpan={7}>
                  {copy.transactions.errors.noData}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className='flex flex-wrap items-center justify-between gap-2'>
        <button
          type='button'
          className='min-h-11 rounded border border-gray-300 px-3 py-1 text-sm disabled:opacity-50 lg:min-h-0'
          onClick={() => changePage(Math.max(1, (params.page || 1) - 1))}
          disabled={loading || !data.pagination.has_previous}
        >
          {copy.transactions.prevPage}
        </button>
        <span className='text-sm text-gray-600'>
          {copy.transactions.paginationLabel
            .replace('{{current}}', String(data.pagination.current_page || 1))
            .replace('{{total}}', String(data.pagination.total_pages || 1))}
        </span>
        <button
          type='button'
          className='min-h-11 rounded border border-gray-300 px-3 py-1 text-sm disabled:opacity-50 lg:min-h-0'
          onClick={() => changePage((params.page || 1) + 1)}
          disabled={loading || !data.pagination.has_next}
        >
          {copy.transactions.nextPage}
        </button>
      </div>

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
        isOpen={!!selectedTx}
        onConfirm={handleAttachInvoice}
        onCancel={() => {
          if (attaching) return;
          setSelectedTx(null);
          setSelectedFile(null);
        }}
        title={copy.transactions.invoice.attachTitle}
        confirmText={
          attaching
            ? copy.transactions.invoice.attaching
            : copy.transactions.invoice.uploadAndAttach
        }
        cancelText={copy.transactions.invoice.cancel}
        loading={attaching}
      >
        <div className='space-y-3'>
          <p className='text-sm text-gray-700'>
            {copy.transactions.invoice.attachPrompt}
          </p>
          <div className='space-y-1'>
            <label className='text-xs text-gray-600'>
              {copy.transactions.invoice.chooseFile}
            </label>
            <input
              type='file'
              aria-label={copy.transactions.invoice.chooseFile}
              onChange={e => setSelectedFile(e.target.files?.[0] || null)}
              className='w-full min-w-0 max-w-full rounded border border-gray-300 px-2 py-1 text-base sm:text-sm'
              disabled={attaching}
            />
            {selectedFile && (
              <p className='break-all text-xs text-gray-500'>
                {copy.transactions.invoice.selectedFile}: {selectedFile.name}
              </p>
            )}
          </div>
        </div>
      </ConfirmationModal>

      <ConfirmationModal
        isOpen={!!deleteTarget}
        onConfirm={handleDeleteHtmlInvoice}
        onCancel={() => {
          if (htmlMutationUuid) return;
          setDeleteTarget(null);
        }}
        title={
          deleteTarget?.format === 'html'
            ? copy.transactions.htmlInvoice.deleteHtmlTitle
            : copy.transactions.invoice.deleteTitle
        }
        message={
          deleteTarget?.format === 'html'
            ? copy.transactions.htmlInvoice.deleteHtmlMessage
            : copy.transactions.invoice.deleteFileMessage
        }
        confirmText={
          deleteTarget?.format === 'html' || deleteTarget?.format === 'file'
            ? htmlMutationUuid
              ? copy.transactions.htmlInvoice.deleting
              : copy.transactions.invoice.delete
            : copy.transactions.invoice.deleteUnavailable
        }
        cancelText={copy.transactions.invoice.cancel}
        confirmDisabled={!deleteTarget || Boolean(htmlMutationUuid)}
        loading={Boolean(htmlMutationUuid)}
      />

      {imagePreviewUrl && (
        <SatrapDialog
          open
          title={copy.transactions.invoice.view}
          closeLabel={copy.transactions.invoice.cancel}
          desktopMaxWidthClassName='sm:max-w-5xl'
          desktopHeaderTone='plain'
          desktopCloseButtonMode='label'
          onClose={() => setImagePreviewUrl(null)}
        >
          <img
            src={imagePreviewUrl}
            alt={copy.transactions.invoice.view}
            className='mx-auto max-h-[75vh] max-w-full object-contain'
          />
        </SatrapDialog>
      )}

      {selectedCustomerTx && (
        <SatrapDialog
          open
          title={copy.transactions.customerInfo.modalTitle}
          closeLabel={copy.transactions.customerInfo.close}
          desktopMaxWidthClassName='sm:max-w-lg'
          desktopHeaderTone='plain'
          desktopCloseButtonMode='label'
          onClose={() => setSelectedCustomerTx(null)}
        >
          <div className='space-y-3 text-sm'>
            <div className='rounded-md bg-gray-50 p-3 font-medium text-gray-800'>
              {copy.transactions.customerInfo.transactionAmount}:{' '}
              {formatAdminPaymentsRial(afterTaxAmount(selectedCustomerTx.amount), language)}
            </div>
            {[
              {
                label: copy.transactions.customerInfo.customerId,
                value: String(selectedCustomerTx.customer_id),
              },
              {
                label: copy.transactions.customerInfo.fullName,
                value: selectedCustomerTx.customer?.full_name,
              },
              {
                label: copy.transactions.customerInfo.representativeFirstName,
                value: selectedCustomerTx.customer?.representative_first_name,
              },
              {
                label: copy.transactions.customerInfo.representativeLastName,
                value: selectedCustomerTx.customer?.representative_last_name,
              },
              {
                label: copy.transactions.customerInfo.representativeMobile,
                value: selectedCustomerTx.customer?.representative_mobile,
              },
              {
                label: copy.transactions.customerInfo.email,
                value: selectedCustomerTx.customer?.email,
              },
              {
                label: copy.transactions.customerInfo.companyName,
                value: selectedCustomerTx.customer?.company_name,
              },
              {
                label: copy.transactions.customerInfo.companyPhone,
                value: selectedCustomerTx.customer?.company_phone,
              },
              {
                label: copy.transactions.customerInfo.companyAddress,
                value: selectedCustomerTx.customer?.company_address,
              },
              {
                label: copy.transactions.customerInfo.postalCode,
                value: selectedCustomerTx.customer?.postal_code,
              },
              {
                label: copy.transactions.customerInfo.nationalId,
                value: selectedCustomerTx.customer?.national_id,
              },
              {
                label: copy.transactions.customerInfo.accountType,
                value: selectedCustomerTx.customer?.account_type,
              },
            ].map(field => (
              <div
                key={field.label}
                className='grid grid-cols-1 gap-1 break-words border-b border-gray-100 pb-2 last:border-b-0 sm:grid-cols-2 sm:gap-3'
              >
                <span className='text-gray-500'>{field.label}</span>
                <span className='text-gray-900'>
                  {field.value || copy.transactions.customerInfo.missingValue}
                </span>
              </div>
            ))}
          </div>
        </SatrapDialog>
      )}

      {selectedHtmlTx && selectedSavedInvoice && !editingSavedHtmlInvoice && (
        <AdminSavedInvoicePreview
          state={{
            status: 'ready',
            transactionUuid: selectedHtmlTx.uuid,
            invoice: selectedSavedInvoice,
          }}
          language={language === 'fa' ? 'fa' : 'en'}
          copy={getWalletCopy(language === 'fa' ? 'fa' : 'en').invoicePreview}
          onClose={() => {
            setSelectedHtmlTx(null);
            setHtmlConflictUuid(null);
          }}
          onRetry={() => {}}
          onEdit={() => setEditingSavedHtmlInvoice(true)}
          editLabel={copy.transactions.htmlInvoice.edit}
        />
      )}
      {selectedHtmlTx &&
        selectedHtmlTransaction &&
        (!selectedSavedInvoice || editingSavedHtmlInvoice) && (
          <AdminHtmlInvoiceEditor
            transaction={selectedHtmlTransaction}
            language={language === 'fa' ? 'fa' : 'en'}
            copy={copy}
            draft={htmlDrafts.get(selectedHtmlTx.uuid)}
            savedInvoice={selectedSavedInvoice}
            submitting={htmlMutationUuid === selectedHtmlTx.uuid}
            submissionBlocked={hasDraftConflict}
            conflictMessage={
              hasDraftConflict
                ? copy.transactions.htmlInvoice.invoiceConflict
                : undefined
            }
            invoiceNumberConflict={
              htmlInvoiceFieldError?.uuid === selectedHtmlTx.uuid &&
              htmlInvoiceFieldError.kind === 'number-conflict'
            }
            submissionError={
              htmlInvoiceFieldError?.uuid === selectedHtmlTx.uuid
                ? htmlInvoiceFieldError.kind === 'invalid'
                  ? copy.transactions.htmlInvoice.invalidInvoice
                  : htmlInvoiceFieldError.kind === 'immutable'
                    ? copy.transactions.htmlInvoice.immutableField
                    : undefined
                : undefined
            }
            onSubmit={(draft, effectiveAmounts) =>
              handleSubmitHtmlInvoice(
                selectedHtmlTransaction,
                draft,
                effectiveAmounts
              )
            }
            onDraftChange={draft => {
              setHtmlInvoiceFieldError(previous =>
                previous?.kind === 'number-conflict' &&
                htmlDrafts.get(selectedHtmlTx.uuid)?.invoiceNumber ===
                  draft.invoiceNumber
                  ? previous
                  : null
              );
              setHtmlDrafts(previous => {
                const next = new Map(previous);
                next.set(selectedHtmlTx.uuid, draft);
                return next;
              });
            }}
            onClose={() => {
              setSelectedHtmlTx(null);
              setHtmlConflictUuid(null);
              setEditingSavedHtmlInvoice(false);
              setHtmlInvoiceFieldError(null);
            }}
          />
        )}
    </div>
  );
};

export default AdminTransactionsSection;
