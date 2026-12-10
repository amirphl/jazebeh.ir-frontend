import React, { useRef } from 'react';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import { openInvoiceDocument } from '../../../utils/invoiceDocument/openInvoiceDocument';
import { TransactionInvoice } from '../../../types/payments';
import { WalletInvoicePreviewTranslations } from '../../wallet/translations';
import { useAdminInvoiceAssets } from '../hooks/useAdminInvoiceAssets';
import AdminSavedInvoiceDocument from './AdminSavedInvoiceDocument';

export type AdminSavedInvoicePreviewState =
  | { status: 'closed' }
  | { status: 'loading'; transactionUuid: string }
  | {
      status: 'ready';
      transactionUuid: string;
      invoice: TransactionInvoice;
    }
  | {
      status: 'error';
      transactionUuid: string;
      kind: 'forbidden' | 'unavailable' | 'load-failed';
    };

interface AdminSavedInvoicePreviewProps {
  state: AdminSavedInvoicePreviewState;
  language: 'en' | 'fa';
  copy: WalletInvoicePreviewTranslations;
  onClose: () => void;
  onRetry: () => void;
}

const AdminSavedInvoicePreview: React.FC<AdminSavedInvoicePreviewProps> = ({
  state,
  language,
  copy,
  onClose,
  onRetry,
}) => {
  const documentRef = useRef<HTMLDivElement>(null);
  const { state: assets, leaseForStandalonePrint } = useAdminInvoiceAssets();
  const open = state.status !== 'closed';

  const errorMessage =
    state.status === 'error'
      ? state.kind === 'forbidden'
        ? copy.forbidden
        : state.kind === 'unavailable'
          ? copy.unavailableInvoice
          : copy.loadFailed
      : '';

  const openStandaloneDocument = () => {
    if (!documentRef.current || assets.status === 'loading') return;
    openInvoiceDocument(
      documentRef.current,
      copy.documentTitle,
      copy.print,
      copy.blockedPopup,
      assets.status === 'ready' ? leaseForStandalonePrint() : undefined
    );
  };

  return (
    <SatrapDialog
      open={open}
      title={copy.documentTitle}
      closeLabel={copy.close}
      presentation='full-screen'
      desktopMaxWidthClassName='sm:max-w-6xl'
      desktopHeaderTone='plain'
      desktopCloseButtonMode='label'
      onClose={onClose}
    >
      {state.status === 'loading' && (
        <p className='py-12 text-center text-gray-700' role='status'>
          {copy.loading}
        </p>
      )}

      {state.status === 'error' && (
        <p className='py-12 text-center text-gray-700' role='alert'>
          {errorMessage}
        </p>
      )}

      {state.status === 'ready' && (
        <>
          {state.status === 'ready' && assets.status === 'loading' && (
            <p className='py-4 text-center text-gray-700' role='status'>
              {copy.loading}
            </p>
          )}
          {state.status === 'ready' && assets.status === 'error' && (
            <p className='py-4 text-center text-red-700' role='alert'>
              {copy.loadFailed}
            </p>
          )}
          <div
            ref={documentRef}
            dir={language === 'fa' ? 'rtl' : 'ltr'}
            lang={language}
          >
            <AdminSavedInvoiceDocument
              invoice={state.invoice}
              language={language}
              copy={copy}
              logoUrl={assets.status === 'ready' ? assets.logoUrl : undefined}
              stampUrl={assets.status === 'ready' ? assets.stampUrl : undefined}
            />
          </div>
        </>
      )}

      {open && (
        <div className='mt-6 flex flex-wrap justify-end gap-3'>
          {state.status === 'ready' && (
            <button
              type='button'
              onClick={openStandaloneDocument}
              disabled={assets.status === 'loading'}
              className='inline-flex min-h-11 items-center justify-center rounded-lg bg-sky-700 px-5 py-2 text-sm font-medium text-white hover:bg-sky-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700'
            >
              {copy.openInvoice}
            </button>
          )}
          {state.status === 'error' && state.kind === 'load-failed' && (
            <button
              type='button'
              onClick={onRetry}
              className='inline-flex min-h-11 items-center justify-center rounded-lg border border-sky-700 px-5 py-2 text-sm font-medium text-sky-800 hover:bg-sky-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700'
            >
              {copy.retry}
            </button>
          )}
          <button
            type='button'
            onClick={onClose}
            className='inline-flex min-h-11 items-center justify-center rounded-lg border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-500'
          >
            {copy.close}
          </button>
        </div>
      )}
    </SatrapDialog>
  );
};

export default AdminSavedInvoicePreview;
