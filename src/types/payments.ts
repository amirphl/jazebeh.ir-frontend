export interface TransactionHistoryItem {
  uuid: string;
  status: string;
  amount: number;
  customer_credit: number;
  agency_share_with_tax: number;
  refund?: number | null;
  currency: string;
  operation: string;
  source: string;
  deposit_method?: string | null;
  receipt_method?: boolean;
  note?: string | null;
  receipt_uuid?: string | null;
  datetime: string; // ISO string from backend
  external_ref?: string | null;
  customer_invoice_uuid?: string | null;
  transaction_invoice_id?: number | null;
  balance_before: Record<string, number>;
  balance_after: Record<string, number>;
  metadata?: Record<string, any>;
}

export interface TransactionHistoryPaginationInfo {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface TransactionHistoryResponse {
  items: TransactionHistoryItem[];
  pagination: TransactionHistoryPaginationInfo;
}

export interface GetTransactionHistoryParams {
  page?: number;
  page_size?: number;
  start_date?: string; // RFC3339
  end_date?: string; // RFC3339
  type?: string;
  status?: string;
}

// Deposit receipt upload
export interface SubmitDepositReceiptRequest {
  amount: number;
  note?: string;
  lang?: 'FA' | 'EN';
  file_name: string;
  content_type: string;
  file_size: number;
  file_base64: string;
}

export interface SubmitDepositReceiptResponse {
  success: boolean;
  message: string;
  receipt_uuid: string;
  status: string;
}

export interface DepositReceiptItem {
  uuid: string;
  customer_id: number;
  customer_full_name: string;
  amount: number;
  currency: string;
  status: string;
  status_reason?: string;
  note?: string | null;
  transaction_uuid?: string | null;
  transaction_invoice_id?: number | null;
  customer_invoice_uuid?: string | null;
  rejection_note?: string | null;
  lang: string;
  file_name: string;
  content_type: string;
  file_size: number;
  preview_base64?: string;
  preview_type?: string;
  created_at: string; // ISO string
}

export interface ListDepositReceiptsResponse {
  items: DepositReceiptItem[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface ProformaPreviewResponse {
  success: boolean;
  data: Record<string, any>;
}

export interface UpdateDepositReceiptFileRequest {
  file_name: string;
  content_type: string;
  file_size: number;
  file_base64: string;
}

export interface AdminUpdateDepositReceiptStatusRequest {
  receipt_uuid: string;
  action: 'approve' | 'reject';
  customer_invoice_uuid?: string;
  reason?: string;
}

export interface AdminListDepositReceiptsParams {
  status?: string;
  lang?: string;
  customer_name?: string;
  limit?: number;
  offset?: number;
  order?: string;
  page?: number;
  page_size?: number;
}

export interface AdminTransactionItem {
  uuid: string;
  transaction_invoice_id?: number | null;
  customer_id: number;
  customer_full_name: string;
  customer: AdminTransactionCustomerInfo;
  status: string;
  amount: number;
  customer_credit: number;
  agency_share_with_tax: number;
  currency: string;
  operation: string;
  source: string;
  deposit_method?: string | null;
  receipt_method?: boolean;
  note?: string | null;
  receipt_uuid?: string | null;
  datetime: string;
  external_ref?: string | null;
  customer_invoice_uuid?: string | null;
  balance_before: Record<string, number>;
  balance_after: Record<string, number>;
  metadata?: Record<string, any>;
}

export interface AdminTransactionCustomerInfo {
  representative_first_name: string;
  representative_last_name: string;
  full_name: string;
  representative_mobile: string;
  email: string;
  company_name?: string | null;
  company_phone?: string | null;
  company_address?: string | null;
  postal_code?: string | null;
  national_id?: string | null;
  account_type: string;
}

export interface AdminTransactionsPagination {
  current_page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
}

export interface AdminListTransactionsResponse {
  items: AdminTransactionItem[];
  pagination: AdminTransactionsPagination;
}

export interface AdminListTransactionsParams {
  page?: number;
  page_size?: number;
  start_date?: string;
  end_date?: string;
  customer_id?: number;
  customer_name?: string;
}

export interface AdminAddInvoiceToTransactionRequest {
  transaction_uuid: string;
  customer_invoice_uuid: string;
}

export interface AdminTransactionInvoiceItemRequest {
  service_code: string;
  description: string;
  unit: string;
  quantity: string | null;
  unit_price: number | null;
  discount_amount: number | null;
}

export interface AdminCreateTransactionInvoiceRequest {
  transaction_uuid: string;
  invoice_number?: string;
  invoice_date: string;
  seller_name: string;
  seller_national_id: string;
  seller_registration_number: string;
  seller_postal_code: string;
  seller_website: string;
  seller_address: string;
  buyer_name: string;
  buyer_national_id: string;
  buyer_phone: string;
  buyer_postal_code: string;
  buyer_address: string;
  bank_name: string;
  iban: string;
  account_number: string;
  account_holder: string;
  service_subtotal: number | null;
  tax: number | null;
  charges: number | null;
  payable_total: number | null;
  items: AdminTransactionInvoiceItemRequest[];
}

export interface AdminUpdateTransactionInvoiceRequest {
  invoice_number?: string;
  invoice_date?: string;
}

export interface AdminTransactionInvoiceItem {
  id: number;
  position: number;
  service_code?: string | null;
  description?: string | null;
  unit?: string | null;
  quantity?: string | null;
  unit_price?: number | null;
  discount_amount?: number | null;
  line_total?: number | null;
}

export interface AdminTransactionInvoice {
  id: number;
  invoice_number: number | string;
  transaction_uuid: string;
  invoice_date?: string | null;
  seller_name?: string | null;
  seller_national_id?: string | null;
  seller_registration_number?: string | null;
  seller_postal_code?: string | null;
  seller_website?: string | null;
  seller_address?: string | null;
  buyer_name?: string | null;
  buyer_national_id?: string | null;
  buyer_phone?: string | null;
  buyer_postal_code?: string | null;
  buyer_address?: string | null;
  bank_name?: string | null;
  iban?: string | null;
  account_number?: string | null;
  account_holder?: string | null;
  service_subtotal?: number | null;
  tax?: number | null;
  charges?: number | null;
  payable_total?: number | null;
  created_at: string;
  updated_at: string;
  items: AdminTransactionInvoiceItem[];
}

export type TransactionInvoice = AdminTransactionInvoice;

export type AdminDeleteTransactionInvoiceResponse = null;

export interface AdminDetachTransactionInvoiceResponse {
  transaction_uuid: string;
  detached: boolean;
  invoice_type: 'none';
  customer_invoice_uuid: null;
}

export interface NotifyInvoiceIssueRequest {
  transaction_uuid: string;
}

export interface NotifyInvoiceIssueResponse {
  success: boolean;
  message: string;
}
