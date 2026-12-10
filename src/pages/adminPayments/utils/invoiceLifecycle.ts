export type AdminInvoiceAssociation = 'none' | 'file' | 'html';

export type AdminInvoiceUiState =
  'empty' | 'draft' | 'saved-file' | 'saved-html' | 'pending';

export interface AdminInvoiceLifecycleInput {
  hasFile: boolean;
  hasHtml: boolean;
  hasDraft: boolean;
  pending: boolean;
}

export interface AdminInvoiceLifecycleState {
  association: AdminInvoiceAssociation;
  state: AdminInvoiceUiState;
  canCreateFile: boolean;
  canCreateHtml: boolean;
}

export const getAdminInvoiceLifecycleState = ({
  hasFile,
  hasHtml,
  hasDraft,
  pending,
}: AdminInvoiceLifecycleInput): AdminInvoiceLifecycleState => {
  if (pending) {
    return {
      association: hasHtml ? 'html' : hasFile ? 'file' : 'none',
      state: 'pending',
      canCreateFile: false,
      canCreateHtml: false,
    };
  }

  if (hasHtml) {
    return {
      association: 'html',
      state: 'saved-html',
      canCreateFile: false,
      canCreateHtml: false,
    };
  }

  if (hasFile) {
    return {
      association: 'file',
      state: 'saved-file',
      canCreateFile: false,
      canCreateHtml: false,
    };
  }

  if (hasDraft) {
    return {
      association: 'none',
      state: 'draft',
      canCreateFile: true,
      canCreateHtml: true,
    };
  }

  return {
    association: 'none',
    state: 'empty',
    canCreateFile: true,
    canCreateHtml: true,
  };
};
