export interface ProformaData {
  invoice_number?: string;
  date?: string;
  service?: {
    service_code?: string;
    description?: string;
    unit?: string;
    quantity?: number;
    unit_price?: number;
    discount_amount?: number;
    line_total?: number;
  };
  amount?: number;
  tax?: number;
  amount_with_tax?: number;
  notes?: string;
  buyer?: Record<string, unknown>;
  seller?: Record<string, unknown>;
  lang?: string;
}
