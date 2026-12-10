import type { AdminCreateTransactionInvoiceRequest } from '../../../types/payments';
import type {
  AdminHtmlInvoiceDraft,
  AdminHtmlInvoiceItemDraft,
} from '../components/AdminHtmlInvoiceEditor';

const MAX_SAFE_INTEGER = BigInt(Number.MAX_SAFE_INTEGER);

export const normalizeInvoiceDigits = (raw: string) =>
  raw
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

export const parseInvoiceAmount = (raw: string): number | null | undefined => {
  const normalized = normalizeInvoiceDigits(raw).trim();
  if (!normalized) return null;
  const match = normalized.match(
    /^([+-]?)(\d+)$|^([+-]?)(\d{1,3})([,٬\s\u00a0\u202f])(\d{3})(?:\5\d{3})*$/
  );
  if (!match) return undefined;
  const digits =
    match[2] ||
    normalized.replace(/[,+٬\s\u00a0\u202f]/g, '').replace(/^[+-]/, '');
  const sign = match[1] || match[3] || '';

  try {
    const value = BigInt(`${sign}${digits}`);
    if (value > MAX_SAFE_INTEGER || value < -MAX_SAFE_INTEGER) return undefined;
    return Number(value);
  } catch {
    return undefined;
  }
};

export const isInvoiceQuantityValid = (raw: string) =>
  raw.trim() === '' ||
  /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(
    normalizeInvoiceDigits(raw).replace('٫', '.')
  );

const invalidOrMissing = (raw: string) =>
  raw.trim() !== '' &&
  (parseInvoiceAmount(raw) === undefined ||
    parseInvoiceAmount(raw)! % 10 !== 0);

export const isInvoiceDraftValid = (draft: AdminHtmlInvoiceDraft) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizeInvoiceDigits(draft.date))) {
    return false;
  }

  const amounts = [
    draft.charges,
    ...draft.items.flatMap(item => [
      item.unitPrice,
      item.discount,
      item.lineTotal,
    ]),
    ...(draft.subtotalManual ? [draft.subtotal] : []),
    ...(draft.taxManual ? [draft.tax] : []),
    ...(draft.payableManual ? [draft.payable] : []),
  ];
  const validInputs =
    amounts.every(raw => !invalidOrMissing(raw)) &&
    draft.items.every(item => {
      if (!isInvoiceQuantityValid(item.quantity)) return false;
      const lineTotal = parseInvoiceAmount(item.lineTotal);
      const discount =
        item.discount.trim() === '' ? 0 : parseInvoiceAmount(item.discount);
      if (lineTotal == null || discount == null) return true;
      const gross = BigInt(lineTotal) + BigInt(discount);
      return gross <= MAX_SAFE_INTEGER && gross >= -MAX_SAFE_INTEGER;
    });
  if (!validInputs) return false;

  const amountBigInt = (raw: string) => {
    const value = parseInvoiceAmount(raw);
    return value == null ? undefined : BigInt(value);
  };
  const lineTotals = draft.items.map(item => amountBigInt(item.lineTotal));
  const summedSubtotal =
    lineTotals.length > 0 && lineTotals.every(value => value !== undefined)
      ? lineTotals.reduce((sum, value) => sum + value!, 0n)
      : undefined;
  if (
    summedSubtotal !== undefined &&
    (summedSubtotal > MAX_SAFE_INTEGER || summedSubtotal < -MAX_SAFE_INTEGER)
  ) {
    return false;
  }
  const subtotal = draft.subtotalManual
    ? amountBigInt(draft.subtotal)
    : summedSubtotal;
  const tax = draft.taxManual
    ? amountBigInt(draft.tax)
    : subtotal === undefined
      ? undefined
      : (subtotal < 0n ? -1n : 1n) *
        (((subtotal < 0n ? -subtotal : subtotal) + 50n) / 100n) *
        10n;
  const charges = amountBigInt(draft.charges);
  const payable = draft.payableManual
    ? amountBigInt(draft.payable)
    : subtotal !== undefined && tax !== undefined && charges !== undefined
      ? subtotal + tax + charges
      : undefined;
  return [subtotal, tax, payable].every(
    value =>
      value === undefined ||
      (value <= MAX_SAFE_INTEGER && value >= -MAX_SAFE_INTEGER)
  );
};

const nullableAmount = (raw: string) => {
  const value = parseInvoiceAmount(raw);
  return value == null ? null : value / 10;
};

const nullableQuantity = (raw: string) =>
  raw.trim() === '' ? null : normalizeInvoiceDigits(raw).replace('٫', '.');

const itemRequest = (item: AdminHtmlInvoiceItemDraft) => ({
  service_code: item.serviceCode,
  description: item.serviceDescription,
  unit: item.serviceUnit,
  quantity: nullableQuantity(item.quantity),
  unit_price: nullableAmount(item.unitPrice),
  discount_amount: nullableAmount(item.discount),
});

export const buildAdminTransactionInvoiceRequest = (
  transactionUuid: string,
  draft: AdminHtmlInvoiceDraft,
  effectiveAmounts: { subtotal: string; tax: string; payable: string }
): AdminCreateTransactionInvoiceRequest => ({
  transaction_uuid: transactionUuid,
  invoice_date: normalizeInvoiceDigits(draft.date),
  seller_name: draft.sellerName,
  seller_national_id: draft.sellerNationalId,
  seller_registration_number: draft.sellerRegistrationNumber,
  seller_postal_code: draft.sellerPostalCode,
  seller_website: draft.sellerWebsite,
  seller_address: draft.sellerAddress,
  buyer_name: draft.buyerName,
  buyer_national_id: draft.buyerNationalId,
  buyer_phone: draft.buyerPhone,
  buyer_postal_code: draft.buyerPostalCode,
  buyer_address: draft.buyerAddress,
  bank_name: draft.bankName,
  iban: draft.iban,
  account_number: draft.accountNumber,
  account_holder: draft.accountName,
  service_subtotal: nullableAmount(
    draft.subtotalManual ? draft.subtotal : effectiveAmounts.subtotal
  ),
  tax: nullableAmount(draft.taxManual ? draft.tax : effectiveAmounts.tax),
  charges: nullableAmount(draft.charges),
  payable_total: nullableAmount(
    draft.payableManual ? draft.payable : effectiveAmounts.payable
  ),
  items: draft.items.map(itemRequest),
});
