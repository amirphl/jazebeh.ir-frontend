import { describe, expect, it } from '@jest/globals';
import { getAdminInvoiceLifecycleState } from './invoiceLifecycle';

describe('admin invoice lifecycle', () => {
  it('enforces mutual exclusion for saved file and HTML invoices', () => {
    expect(
      getAdminInvoiceLifecycleState({
        hasFile: true,
        hasHtml: false,
        hasDraft: false,
        pending: false,
      })
    ).toMatchObject({
      association: 'file',
      state: 'saved-file',
      canCreateFile: false,
      canCreateHtml: false,
    });

    expect(
      getAdminInvoiceLifecycleState({
        hasFile: false,
        hasHtml: true,
        hasDraft: false,
        pending: false,
      })
    ).toMatchObject({
      association: 'html',
      state: 'saved-html',
      canCreateFile: false,
      canCreateHtml: false,
    });
  });

  it('re-enables both formats after a saved invoice is deleted', () => {
    expect(
      getAdminInvoiceLifecycleState({
        hasFile: false,
        hasHtml: false,
        hasDraft: false,
        pending: false,
      })
    ).toMatchObject({
      association: 'none',
      state: 'empty',
      canCreateFile: true,
      canCreateHtml: true,
    });
  });

  it('treats a local draft as no backend association', () => {
    expect(
      getAdminInvoiceLifecycleState({
        hasFile: false,
        hasHtml: false,
        hasDraft: true,
        pending: false,
      })
    ).toMatchObject({
      association: 'none',
      state: 'draft',
      canCreateFile: true,
      canCreateHtml: true,
    });
  });
});
