import { useCallback, useEffect, useRef, useState } from 'react';
import adminApiService from '../../../services/adminApi';

export type AdminInvoiceAssetsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; logoUrl: string; stampUrl: string };

export interface InvoicePrintAssetLease {
  onResourcesReleased: () => void;
}

const revokeObjectUrl = (url: string) => {
  try {
    URL.revokeObjectURL(url);
  } catch {
    // URL revocation is best-effort during teardown.
  }
};

export const useAdminInvoiceAssets = () => {
  const [state, setState] = useState<AdminInvoiceAssetsState>({
    status: 'loading',
  });
  const ownedUrlsRef = useRef(new Set<string>());
  const printLeasesRef = useRef(new Map<string, number>());

  useEffect(() => {
    const controller = new AbortController();
    const printLeases = printLeasesRef.current;
    setState({ status: 'loading' });

    void Promise.all([
      adminApiService.getInvoiceImageAsset('logo', {
        signal: controller.signal,
      }),
      adminApiService.getInvoiceImageAsset('stamp', {
        signal: controller.signal,
      }),
    ])
      .then(([logo, stamp]) => {
        if (controller.signal.aborted) return;
        if (!logo.success || !logo.blob || !stamp.success || !stamp.blob) {
          setState({
            status: 'error',
            message: !logo.success
              ? logo.message
              : !stamp.success
                ? stamp.message
                : 'INVALID_RESPONSE',
          });
          return;
        }

        const logoUrl = URL.createObjectURL(logo.blob);
        let stampUrl: string;
        try {
          stampUrl = URL.createObjectURL(stamp.blob);
        } catch (error) {
          revokeObjectUrl(logoUrl);
          throw error;
        }
        ownedUrlsRef.current = new Set([logoUrl, stampUrl]);
        setState({ status: 'ready', logoUrl, stampUrl });
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setState({
          status: 'error',
          message: error instanceof Error ? error.message : 'UNKNOWN_ERROR',
        });
      });

    return () => {
      controller.abort();
      ownedUrlsRef.current.forEach(url => {
        if (!printLeases.has(url)) revokeObjectUrl(url);
      });
      ownedUrlsRef.current.clear();
    };
  }, []);

  const leaseForStandalonePrint = useCallback((): InvoicePrintAssetLease => {
    const urls = Array.from(ownedUrlsRef.current);
    urls.forEach(url =>
      printLeasesRef.current.set(
        url,
        (printLeasesRef.current.get(url) || 0) + 1
      )
    );
    let released = false;
    return {
      onResourcesReleased: () => {
        if (released) return;
        released = true;
        urls.forEach(url => {
          const remaining = (printLeasesRef.current.get(url) || 1) - 1;
          if (remaining > 0) {
            printLeasesRef.current.set(url, remaining);
          } else {
            printLeasesRef.current.delete(url);
            if (!ownedUrlsRef.current.has(url)) revokeObjectUrl(url);
          }
        });
      },
    };
  }, []);

  return { state, leaseForStandalonePrint };
};
