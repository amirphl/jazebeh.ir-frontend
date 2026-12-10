import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import Button from '../../../components/ui/Button';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import { AdminTransactionItem } from '../../../types/payments';
import { AdminPaymentsCopy } from '../translations';
import { AdminTransactionInvoice } from '../../../types/payments';
import {
  isInvoiceDraftValid,
  parseInvoiceAmount,
} from '../utils/invoicePayload';
import { PROFORMA_SELLER_DEFAULTS } from '../../wallet/utils/proformaDefaults';
import { openInvoiceDocument } from '../../../utils/invoiceDocument/openInvoiceDocument';
import { useAdminInvoiceAssets } from '../hooks/useAdminInvoiceAssets';
import './AdminHtmlInvoiceEditor.css';

export interface AdminHtmlInvoiceDraft {
  date: string;
  sellerName: string;
  sellerNationalId: string;
  sellerRegistrationNumber: string;
  sellerPostalCode: string;
  sellerWebsite: string;
  sellerAddress: string;
  buyerName: string;
  buyerNationalId: string;
  buyerPostalCode: string;
  buyerPhone: string;
  buyerAddress: string;
  items: AdminHtmlInvoiceItemDraft[];
  charges: string;
  subtotal: string;
  tax: string;
  payable: string;
  subtotalManual: boolean;
  taxManual: boolean;
  payableManual: boolean;
  bankName: string;
  iban: string;
  accountNumber: string;
  accountName: string;
}

export interface AdminHtmlInvoiceItemDraft {
  serviceDescription: string;
  serviceCode: string;
  serviceUnit: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  lineTotal: string;
  grossTotal?: string;
}

interface AdminHtmlInvoiceEditorProps {
  transaction: AdminTransactionItem;
  language: 'en' | 'fa';
  copy: AdminPaymentsCopy;
  draft?: AdminHtmlInvoiceDraft;
  onDraftChange: (draft: AdminHtmlInvoiceDraft) => void;
  savedInvoice?: AdminTransactionInvoice;
  submitting?: boolean;
  submissionBlocked?: boolean;
  conflictMessage?: string;
  onSubmit?: (
    draft: AdminHtmlInvoiceDraft,
    effectiveAmounts: { subtotal: string; tax: string; payable: string }
  ) => void;
  onClose: () => void;
}

const todayJalaliTehran = () => {
  const parts = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: 'year' | 'month' | 'day') =>
    parts.find(item => item.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
};

const calculateQuantity = (lineTotal: string, unitPrice: string) => {
  const total = parseInvoiceAmount(lineTotal);
  const price = parseInvoiceAmount(unitPrice);
  if (total == null || price == null || price === 0) return '';
  return String(Number((total / price).toFixed(6)));
};

const makeDraft = (
  transaction: AdminTransactionItem,
  language: 'en' | 'fa'
): AdminHtmlInvoiceDraft => ({
  date: todayJalaliTehran(),
  sellerName: PROFORMA_SELLER_DEFAULTS.companyName[language],
  sellerNationalId: PROFORMA_SELLER_DEFAULTS.nationalId,
  sellerRegistrationNumber: PROFORMA_SELLER_DEFAULTS.registrationNumber,
  sellerPostalCode: PROFORMA_SELLER_DEFAULTS.postalCode,
  sellerWebsite: PROFORMA_SELLER_DEFAULTS.website,
  sellerAddress: PROFORMA_SELLER_DEFAULTS.address[language],
  buyerName:
    transaction.customer?.company_name ||
    transaction.customer?.full_name ||
    transaction.customer_full_name ||
    '',
  buyerNationalId: transaction.customer?.national_id || '',
  buyerPostalCode: transaction.customer?.postal_code || '',
  buyerPhone:
    transaction.customer?.company_phone ||
    transaction.customer?.representative_mobile ||
    '',
  buyerAddress: transaction.customer?.company_address || '',
  items: [
    {
      serviceDescription:
        language === 'fa'
          ? 'بازاریابی عملکردی بر پایه پیام کوتاه'
          : 'Jazebeh wallet top-up',
      serviceCode: '',
      serviceUnit: language === 'fa' ? 'عدد' : 'unit',
      quantity: Number.isSafeInteger(transaction.amount)
        ? calculateQuantity(
            String(BigInt(transaction.amount) * 10n),
            '10000000'
          )
        : '',
      unitPrice: '10000000',
      discount: '',
      lineTotal: Number.isSafeInteger(transaction.amount)
        ? String(BigInt(transaction.amount) * 10n)
        : '',
      grossTotal: Number.isSafeInteger(transaction.amount)
        ? String(BigInt(transaction.amount) * 10n)
        : '',
    },
  ],
  charges: '0',
  subtotal: '',
  tax: '',
  payable: '',
  subtotalManual: false,
  taxManual: false,
  payableManual: false,
  bankName: PROFORMA_SELLER_DEFAULTS.bankName[language],
  iban: PROFORMA_SELLER_DEFAULTS.iban,
  accountNumber: PROFORMA_SELLER_DEFAULTS.account,
  accountName:
    language === 'fa'
      ? 'شرکت راه‌کارهای هدفمند خلاق'
      : PROFORMA_SELLER_DEFAULTS.companyName.en,
});

const invoiceToDraft = (
  invoice: AdminTransactionInvoice,
  unavailable: string
): AdminHtmlInvoiceDraft => ({
  date: invoice.invoice_date || '',
  sellerName: invoice.seller_name || '',
  sellerNationalId: invoice.seller_national_id || '',
  sellerRegistrationNumber: invoice.seller_registration_number || '',
  sellerPostalCode: invoice.seller_postal_code || '',
  sellerWebsite: invoice.seller_website || '',
  sellerAddress: invoice.seller_address || '',
  buyerName: invoice.buyer_name || '',
  buyerNationalId: invoice.buyer_national_id || '',
  buyerPostalCode: invoice.buyer_postal_code || '',
  buyerPhone: invoice.buyer_phone || '',
  buyerAddress: invoice.buyer_address || '',
  items: [...(invoice.items || [])]
    .sort((a, b) => a.position - b.position)
    .map(item => ({
      serviceDescription: item.description || '',
      serviceCode: item.service_code || '',
      serviceUnit: item.unit || '',
      quantity: item.quantity || '',
      unitPrice: savedAmountText(item.unit_price, unavailable),
      discount: savedAmountText(item.discount_amount, unavailable),
      lineTotal: savedAmountText(item.line_total, unavailable),
    })),
  charges: savedAmountText(invoice.charges, unavailable),
  subtotal: savedAmountText(invoice.service_subtotal, unavailable),
  tax: savedAmountText(invoice.tax, unavailable),
  payable: savedAmountText(invoice.payable_total, unavailable),
  subtotalManual: true,
  taxManual: true,
  payableManual: true,
  bankName: invoice.bank_name || '',
  iban: invoice.iban || '',
  accountNumber: invoice.account_number || '',
  accountName: invoice.account_holder || '',
});

const savedAmountText = (
  value: number | null | undefined,
  unavailable: string
) =>
  value == null
    ? ''
    : Number.isSafeInteger(value)
      ? String(BigInt(value) * 10n)
      : unavailable;

const MAX_SAFE_INTEGER = BigInt(Number.MAX_SAFE_INTEGER);

const normalizeDigits = (raw: string) =>
  raw
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)));

const parseAmount = (raw: string): bigint | undefined => {
  const normalized = normalizeDigits(raw).trim();
  if (!normalized) return undefined;
  const match = normalized.match(
    /^([+-]?)(\d+)$|^([+-]?)(\d{1,3})([,٬\s\u00a0\u202f])(\d{3})(?:\5\d{3})*$/
  );
  if (!match) return undefined;
  const digits =
    match[2] ||
    normalized.replace(/[,+٬\s\u00a0\u202f]/g, '').replace(/^[+-]/, '');
  const sign = match[1] || match[3] || '';
  try {
    const amount = BigInt(`${sign}${digits}`);
    return amount > MAX_SAFE_INTEGER || amount < -MAX_SAFE_INTEGER
      ? undefined
      : amount;
  } catch {
    return undefined;
  }
};

const hasInvalidAmount = (raw: string) =>
  raw.trim() !== '' &&
  (parseAmount(raw) === undefined || parseAmount(raw)! % 10n !== 0n);

const hasInvalidGrossTotal = (item: AdminHtmlInvoiceItemDraft) => {
  const lineTotal = parseAmount(item.lineTotal);
  const discount =
    item.discount.trim() === '' ? 0n : parseAmount(item.discount);
  if (lineTotal === undefined || discount === undefined) return false;
  const gross = lineTotal + discount;
  return gross > MAX_SAFE_INTEGER || gross < -MAX_SAFE_INTEGER;
};

const hasInvalidQuantity = (raw: string) =>
  raw.trim() !== '' &&
  !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(
    normalizeDigits(raw).replace('٫', '.')
  );

const amountText = (value: bigint | undefined, language: 'en' | 'fa') =>
  value === undefined
    ? ''
    : value.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US');

const calculatedAmounts = (
  draft: AdminHtmlInvoiceDraft,
  language: 'en' | 'fa'
) => {
  const lineTotals = draft.items.map(item => parseAmount(item.lineTotal));
  const grossTotals = draft.items.map(item => {
    const lineTotal = parseAmount(item.lineTotal);
    const discount =
      item.discount.trim() === '' ? 0n : parseAmount(item.discount);
    if (lineTotal === undefined || discount === undefined) return undefined;
    const total = lineTotal + discount;
    return total > MAX_SAFE_INTEGER || total < -MAX_SAFE_INTEGER
      ? undefined
      : total;
  });
  const calculatedSubtotal =
    lineTotals.length && lineTotals.every(total => total !== undefined)
      ? lineTotals.reduce<bigint>((total, itemTotal) => total + itemTotal!, 0n)
      : undefined;
  const summedSubtotal =
    calculatedSubtotal !== undefined &&
    (calculatedSubtotal > MAX_SAFE_INTEGER ||
      calculatedSubtotal < -MAX_SAFE_INTEGER)
      ? undefined
      : calculatedSubtotal;
  const subtotal = draft.subtotalManual
    ? parseAmount(draft.subtotal)
    : summedSubtotal;
  const roundedDefaultTax =
    subtotal === undefined
      ? undefined
      : (subtotal < 0n ? -1n : 1n) *
        (((subtotal < 0n ? -subtotal : subtotal) + 50n) / 100n) *
        10n;
  const safeDefaultTax =
    roundedDefaultTax !== undefined &&
    (roundedDefaultTax > MAX_SAFE_INTEGER ||
      roundedDefaultTax < -MAX_SAFE_INTEGER)
      ? undefined
      : roundedDefaultTax;
  const tax = draft.taxManual ? parseAmount(draft.tax) : safeDefaultTax;
  const charges = parseAmount(draft.charges);
  const calculatedPayable =
    subtotal !== undefined && tax !== undefined && charges !== undefined
      ? subtotal + tax + charges
      : undefined;
  const safePayable =
    calculatedPayable !== undefined &&
    (calculatedPayable > MAX_SAFE_INTEGER ||
      calculatedPayable < -MAX_SAFE_INTEGER)
      ? undefined
      : calculatedPayable;
  const payable = draft.payableManual
    ? parseAmount(draft.payable)
    : safePayable;
  return {
    grossTotals: grossTotals.map(total => amountText(total, language)),
    subtotal: amountText(subtotal, language),
    tax: amountText(tax, language),
    payable: amountText(payable, language),
  };
};

const Field = ({
  label,
  value,
  onChange,
  readOnly = false,
  full = false,
  type = 'text',
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  full?: boolean;
  type?: string;
}) => (
  <label
    className={`admin-html-invoice__field${full ? ' admin-html-invoice__field--full' : ''}`}
  >
    <span className='admin-html-invoice__label'>{label}</span>
    <input
      className='admin-html-invoice__input'
      type={type}
      value={value}
      readOnly={readOnly}
      onChange={event => onChange(event.target.value)}
    />
  </label>
);

const Locked = ({ value }: { value: string }) => (
  <span className='admin-html-invoice__locked'>
    <Lock aria-hidden='true' className='me-1 h-3.5 w-3.5 shrink-0' />
    {value}
  </span>
);

const MoneyField = ({
  label,
  value,
  manual,
  calculated,
  overrideLabel,
  restoreLabel,
  invalidLabel,
  currencyUnit,
  readOnly = false,
  onChange,
  onToggleManual,
}: {
  label: string;
  value: string;
  manual: boolean;
  calculated: string;
  overrideLabel: string;
  restoreLabel: string;
  invalidLabel: string;
  currencyUnit: string;
  readOnly?: boolean;
  onChange: (value: string) => void;
  onToggleManual: () => void;
}) => (
  <div className='admin-html-invoice__money-field'>
    <span className='admin-html-invoice__label'>{label}</span>
    <div className='admin-html-invoice__money-value'>
      <input
        className='admin-html-invoice__input'
        inputMode='decimal'
        aria-label={label}
        aria-invalid={manual && hasInvalidAmount(value)}
        title={manual && hasInvalidAmount(value) ? invalidLabel : undefined}
        value={manual ? value : calculated}
        readOnly={readOnly || !manual}
        onChange={event => onChange(event.target.value)}
      />
      <span>{currencyUnit}</span>
    </div>
    {!readOnly && (
      <button
        type='button'
        className='admin-html-invoice__override'
        onClick={onToggleManual}
      >
        {manual ? restoreLabel : overrideLabel}
      </button>
    )}
  </div>
);

const AdminHtmlInvoiceEditor: React.FC<AdminHtmlInvoiceEditorProps> = ({
  transaction,
  language,
  copy,
  draft,
  savedInvoice,
  submitting = false,
  submissionBlocked = false,
  conflictMessage,
  onSubmit,
  onDraftChange,
  onClose,
}) => {
  const documentRef = useRef<HTMLDivElement>(null);
  const { state: invoiceAssets, leaseForStandalonePrint } =
    useAdminInvoiceAssets();
  const initialDraft = useMemo(
    () =>
      savedInvoice
        ? invoiceToDraft(
            savedInvoice,
            copy.transactions.htmlInvoice.unavailable
          )
        : draft || makeDraft(transaction, language),
    [
      savedInvoice,
      draft,
      transaction,
      language,
      copy.transactions.htmlInvoice.unavailable,
    ]
  );
  const [value, setValue] = useState(initialDraft);

  useEffect(() => {
    setValue(
      savedInvoice
        ? invoiceToDraft(
            savedInvoice,
            copy.transactions.htmlInvoice.unavailable
          )
        : draft || makeDraft(transaction, language)
    );
  }, [
    savedInvoice,
    draft,
    transaction,
    language,
    copy.transactions.htmlInvoice.unavailable,
  ]);

  const readOnly = Boolean(savedInvoice);

  const update = <K extends keyof AdminHtmlInvoiceDraft>(
    key: K,
    next: AdminHtmlInvoiceDraft[K]
  ) => {
    const nextDraft = { ...value, [key]: next };
    setValue(nextDraft);
    onDraftChange(nextDraft);
  };

  const updateItem = <K extends keyof AdminHtmlInvoiceItemDraft>(
    index: number,
    key: K,
    next: AdminHtmlInvoiceItemDraft[K]
  ) => {
    update(
      'items',
      value.items.map((item, itemIndex) =>
        itemIndex === index
          ? (() => {
              const previousFinal = parseAmount(item.lineTotal);
              const previousDiscount = item.discount.trim()
                ? parseAmount(item.discount)
                : 0n;
              const previousGross =
                previousFinal === undefined || previousDiscount === undefined
                  ? ''
                  : String(previousFinal + previousDiscount);
              const updated = {
                ...item,
                grossTotal: item.grossTotal ?? previousGross,
                [key]: next,
              };
              if (key === 'grossTotal' || key === 'discount') {
                const gross = parseAmount(updated.grossTotal ?? '');
                const discount = updated.discount.trim()
                  ? parseAmount(updated.discount)
                  : 0n;
                const final =
                  gross === undefined || discount === undefined
                    ? undefined
                    : gross - discount;
                updated.lineTotal =
                  final === undefined ||
                  final > MAX_SAFE_INTEGER ||
                  final < -MAX_SAFE_INTEGER
                    ? updated.grossTotal || updated.discount
                      ? 'invalid'
                      : ''
                    : String(final);
              }
              return key === 'grossTotal' ||
                key === 'discount' ||
                key === 'unitPrice'
                ? {
                    ...updated,
                    quantity: calculateQuantity(
                      updated.lineTotal,
                      updated.unitPrice
                    ),
                  }
                : updated;
            })()
          : item
      )
    );
  };

  const addItem = () => {
    update('items', [
      ...value.items,
      {
        serviceDescription:
          language === 'fa'
            ? 'بازاریابی عملکردی بر پایه پیام کوتاه'
            : 'Jazebeh wallet top-up',
        serviceCode: '',
        serviceUnit: language === 'fa' ? 'عدد' : 'unit',
        quantity: '',
        unitPrice: '10000000',
        discount: '',
        lineTotal: '',
      },
    ]);
  };

  const unavailable = copy.transactions.htmlInvoice.unavailable;
  const currencyUnit = language === 'fa' ? 'ریال' : 'rial';
  const amounts = savedInvoice
    ? {
        grossTotals: calculatedAmounts(value, language).grossTotals,
        subtotal: Number.isSafeInteger(savedInvoice.service_subtotal)
          ? (BigInt(savedInvoice.service_subtotal!) * 10n).toLocaleString(
              language === 'fa' ? 'fa-IR' : 'en-US'
            )
          : savedInvoice.service_subtotal == null
            ? ''
            : unavailable,
        tax: Number.isSafeInteger(savedInvoice.tax)
          ? (BigInt(savedInvoice.tax!) * 10n).toLocaleString(
              language === 'fa' ? 'fa-IR' : 'en-US'
            )
          : savedInvoice.tax == null
            ? ''
            : unavailable,
        payable: Number.isSafeInteger(savedInvoice.payable_total)
          ? (BigInt(savedInvoice.payable_total!) * 10n).toLocaleString(
              language === 'fa' ? 'fa-IR' : 'en-US'
            )
          : savedInvoice.payable_total == null
            ? ''
            : unavailable,
      }
    : calculatedAmounts(value, language);
  const invoiceNumber =
    savedInvoice && Number.isSafeInteger(savedInvoice.invoice_number)
      ? savedInvoice.invoice_number.toLocaleString(
          language === 'fa' ? 'fa-IR' : 'en-US'
        )
      : unavailable;

  return (
    <SatrapDialog
      open
      title={copy.transactions.htmlInvoice.editorTitle}
      closeLabel={copy.transactions.htmlInvoice.close}
      presentation='full-screen'
      desktopMaxWidthClassName='sm:max-w-6xl'
      desktopHeaderTone='plain'
      desktopCloseButtonMode='label'
      onClose={onClose}
    >
      <>
        {invoiceAssets.status === 'loading' && (
          <p className='mb-3 text-sm text-gray-600' role='status'>
            {copy.transactions.htmlInvoice.assetsLoading}
          </p>
        )}
        {invoiceAssets.status === 'error' && (
          <p className='mb-3 text-sm text-red-700' role='alert'>
            {copy.transactions.htmlInvoice.assetsFailed}
          </p>
        )}
        <div
          ref={documentRef}
          className='admin-html-invoice'
          dir={language === 'fa' ? 'rtl' : 'ltr'}
          lang={language}
        >
          <div className='admin-html-invoice__sheet'>
            <header className='admin-html-invoice__header'>
              {invoiceAssets.status === 'ready' ? (
                <img
                  className='admin-html-invoice__logo'
                  src={invoiceAssets.logoUrl}
                  alt='Jazebeh'
                />
              ) : (
                <span className='admin-html-invoice__logo' aria-hidden='true' />
              )}
              <div>
                <h1 className='admin-html-invoice__title'>
                  {copy.transactions.htmlInvoice.documentTitle}
                </h1>
                <p className='admin-html-invoice__company'>
                  {value.sellerName}
                </p>
              </div>
              <div className='admin-html-invoice__meta'>
                <div className='admin-html-invoice__meta-row'>
                  <span>{copy.transactions.htmlInvoice.invoiceNumber}</span>
                  <Locked value={savedInvoice ? invoiceNumber : unavailable} />
                </div>
                <div className='admin-html-invoice__meta-row'>
                  <label htmlFor='html-invoice-date'>
                    {copy.transactions.htmlInvoice.date}
                  </label>
                  <input
                    id='html-invoice-date'
                    className='admin-html-invoice__input'
                    type='text'
                    inputMode='numeric'
                    placeholder='YYYY-MM-DD'
                    value={value.date}
                    readOnly={readOnly}
                    onChange={event => update('date', event.target.value)}
                  />
                </div>
              </div>
            </header>

            <section className='admin-html-invoice__section'>
              <div className='admin-html-invoice__section-title'>
                {copy.transactions.htmlInvoice.seller}
              </div>
              <div className='admin-html-invoice__grid'>
                <Field
                  label={copy.transactions.htmlInvoice.name}
                  value={value.sellerName}
                  readOnly={readOnly}
                  onChange={next => update('sellerName', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.nationalId}
                  value={value.sellerNationalId}
                  readOnly={readOnly}
                  onChange={next => update('sellerNationalId', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.registrationNumber}
                  value={value.sellerRegistrationNumber}
                  readOnly={readOnly}
                  onChange={next => update('sellerRegistrationNumber', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.postalCode}
                  value={value.sellerPostalCode}
                  readOnly={readOnly}
                  onChange={next => update('sellerPostalCode', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.website}
                  value={value.sellerWebsite}
                  readOnly={readOnly}
                  onChange={next => update('sellerWebsite', next)}
                />
                <Field
                  full
                  label={copy.transactions.htmlInvoice.address}
                  value={value.sellerAddress}
                  readOnly={readOnly}
                  onChange={next => update('sellerAddress', next)}
                />
              </div>
            </section>

            <section className='admin-html-invoice__section'>
              <div className='admin-html-invoice__section-title'>
                {copy.transactions.htmlInvoice.buyer}
              </div>
              <div className='admin-html-invoice__grid'>
                <Field
                  label={copy.transactions.htmlInvoice.name}
                  value={value.buyerName}
                  readOnly={readOnly}
                  onChange={next => update('buyerName', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.nationalId}
                  value={value.buyerNationalId}
                  readOnly={readOnly}
                  onChange={next => update('buyerNationalId', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.phone}
                  value={value.buyerPhone}
                  readOnly={readOnly}
                  onChange={next => update('buyerPhone', next)}
                />
                <Field
                  label={copy.transactions.htmlInvoice.postalCode}
                  value={value.buyerPostalCode}
                  readOnly={readOnly}
                  onChange={next => update('buyerPostalCode', next)}
                />
                <Field
                  full
                  label={copy.transactions.htmlInvoice.address}
                  value={value.buyerAddress}
                  readOnly={readOnly}
                  onChange={next => update('buyerAddress', next)}
                />
              </div>
            </section>

            <div className='admin-html-invoice__line-item'>
              <table className='admin-html-invoice__table'>
                <colgroup>
                  {[
                    'row',
                    'code',
                    'description',
                    'unit',
                    'quantity',
                    'unit-price',
                    'total',
                    'discount',
                    'final',
                  ].map((column, index) => (
                    <col
                      className={`admin-html-invoice__column-${column}`}
                      key={index}
                    />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    <th>{copy.transactions.htmlInvoice.row}</th>
                    <th>{copy.transactions.htmlInvoice.code}</th>
                    <th>{copy.transactions.htmlInvoice.description}</th>
                    <th>{copy.transactions.htmlInvoice.unit}</th>
                    <th>{copy.transactions.htmlInvoice.quantity}</th>
                    <th>{copy.transactions.htmlInvoice.unitPrice}</th>
                    <th>{copy.transactions.htmlInvoice.total}</th>
                    <th>{copy.transactions.htmlInvoice.discount}</th>
                    <th>{copy.transactions.htmlInvoice.final}</th>
                  </tr>
                </thead>
                <tbody>
                  {value.items.map((item, index) => (
                    <tr key={index}>
                      <td>{index + 1}</td>
                      <td>
                        <input
                          className='admin-html-invoice__input'
                          readOnly={readOnly}
                          value={item.serviceCode}
                          onChange={event =>
                            updateItem(index, 'serviceCode', event.target.value)
                          }
                          aria-label={`${copy.transactions.htmlInvoice.code} ${index + 1}`}
                        />
                      </td>
                      <td>
                        <input
                          className='admin-html-invoice__input'
                          readOnly={readOnly}
                          value={item.serviceDescription}
                          onChange={event =>
                            updateItem(
                              index,
                              'serviceDescription',
                              event.target.value
                            )
                          }
                          aria-label={`${copy.transactions.htmlInvoice.description} ${index + 1}`}
                        />
                      </td>
                      <td>
                        <input
                          className='admin-html-invoice__input'
                          readOnly={readOnly}
                          value={
                            language === 'fa' && item.serviceUnit === 'unit'
                              ? 'عدد'
                              : item.serviceUnit
                          }
                          onChange={event =>
                            updateItem(index, 'serviceUnit', event.target.value)
                          }
                          aria-label={`${copy.transactions.htmlInvoice.unit} ${index + 1}`}
                        />
                      </td>
                      <td>
                        <input
                          className='admin-html-invoice__input'
                          readOnly={readOnly}
                          inputMode='decimal'
                          aria-invalid={hasInvalidQuantity(item.quantity)}
                          title={
                            hasInvalidQuantity(item.quantity)
                              ? copy.transactions.htmlInvoice.invalidQuantity
                              : undefined
                          }
                          value={item.quantity}
                          onChange={event =>
                            updateItem(index, 'quantity', event.target.value)
                          }
                          aria-label={`${copy.transactions.htmlInvoice.quantity} ${index + 1}`}
                        />
                      </td>
                      <td>
                        <div className='admin-html-invoice__money-value'>
                          <input
                            className='admin-html-invoice__input'
                            readOnly={readOnly}
                            inputMode='numeric'
                            aria-invalid={hasInvalidAmount(item.unitPrice)}
                            title={
                              hasInvalidAmount(item.unitPrice)
                                ? copy.transactions.htmlInvoice.invalidAmount
                                : undefined
                            }
                            value={item.unitPrice}
                            onChange={event =>
                              updateItem(index, 'unitPrice', event.target.value)
                            }
                            aria-label={`${copy.transactions.htmlInvoice.unitPrice} ${index + 1}`}
                          />
                          <span>{currencyUnit}</span>
                        </div>
                      </td>
                      <td>
                        <div className='admin-html-invoice__money-value'>
                          <input
                            className='admin-html-invoice__input'
                            readOnly={readOnly}
                            inputMode='numeric'
                            aria-invalid={
                              hasInvalidAmount(
                                item.grossTotal ??
                                  amounts.grossTotals[index] ??
                                  ''
                              ) || hasInvalidGrossTotal(item)
                            }
                            value={
                              item.grossTotal ??
                              amounts.grossTotals[index] ??
                              ''
                            }
                            onChange={event =>
                              updateItem(
                                index,
                                'grossTotal',
                                event.target.value
                              )
                            }
                            aria-label={`${copy.transactions.htmlInvoice.total} ${index + 1}`}
                          />
                          <span>{currencyUnit}</span>
                        </div>
                      </td>
                      <td>
                        <div className='admin-html-invoice__money-value'>
                          <input
                            className='admin-html-invoice__input'
                            readOnly={readOnly}
                            inputMode='numeric'
                            aria-invalid={hasInvalidAmount(item.discount)}
                            title={
                              hasInvalidAmount(item.discount)
                                ? copy.transactions.htmlInvoice.invalidAmount
                                : undefined
                            }
                            value={item.discount}
                            onChange={event =>
                              updateItem(index, 'discount', event.target.value)
                            }
                            aria-label={`${copy.transactions.htmlInvoice.discount} ${index + 1}`}
                          />
                          <span>{currencyUnit}</span>
                        </div>
                      </td>
                      <td>
                        <span className='admin-html-invoice__calculated'>
                          {amountText(parseAmount(item.lineTotal), language) ||
                            unavailable}
                          {parseAmount(item.lineTotal) !== undefined &&
                            ` ${currencyUnit}`}
                        </span>
                        {!readOnly && value.items.length > 1 && (
                          <button
                            type='button'
                            className='admin-html-invoice__override'
                            onClick={() =>
                              update(
                                'items',
                                value.items.filter(
                                  (_, itemIndex) => itemIndex !== index
                                )
                              )
                            }
                          >
                            {copy.transactions.htmlInvoice.removeItem}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!readOnly && (
                <Button variant='outline' onClick={addItem}>
                  {copy.transactions.htmlInvoice.addItem}
                </Button>
              )}
            </div>

            <div className='admin-html-invoice__totals'>
              <div className='admin-html-invoice__bank'>
                <div className='admin-html-invoice__section-title'>
                  {copy.transactions.htmlInvoice.payment}
                </div>
                <div className='admin-html-invoice__grid'>
                  <Field
                    label={copy.transactions.htmlInvoice.bankName}
                    value={value.bankName}
                    readOnly={readOnly}
                    onChange={next => update('bankName', next)}
                  />
                  <Field
                    label={copy.transactions.htmlInvoice.iban}
                    value={value.iban}
                    readOnly={readOnly}
                    onChange={next => update('iban', next)}
                  />
                  <Field
                    label={copy.transactions.htmlInvoice.accountNumber}
                    value={value.accountNumber}
                    readOnly={readOnly}
                    onChange={next => update('accountNumber', next)}
                  />
                  <Field
                    full
                    label={copy.transactions.htmlInvoice.accountName}
                    value={value.accountName}
                    readOnly={readOnly}
                    onChange={next => update('accountName', next)}
                  />
                </div>
              </div>
              <dl className='admin-html-invoice__totals-list'>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.transactions.htmlInvoice.charges}</dt>
                  <dd>
                    <div className='admin-html-invoice__money-value'>
                      <input
                        className='admin-html-invoice__input'
                        inputMode='numeric'
                        aria-label={copy.transactions.htmlInvoice.charges}
                        readOnly={readOnly}
                        aria-invalid={hasInvalidAmount(value.charges)}
                        title={
                          hasInvalidAmount(value.charges)
                            ? copy.transactions.htmlInvoice.invalidAmount
                            : undefined
                        }
                        value={value.charges}
                        onChange={event =>
                          update('charges', event.target.value)
                        }
                      />
                      <span>{currencyUnit}</span>
                    </div>
                  </dd>
                </div>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.transactions.htmlInvoice.subtotal}</dt>
                  <dd>
                    <MoneyField
                      label={copy.transactions.htmlInvoice.subtotal}
                      value={value.subtotal}
                      manual={value.subtotalManual}
                      readOnly={readOnly}
                      calculated={amounts.subtotal || unavailable}
                      overrideLabel={
                        copy.transactions.htmlInvoice.manualOverride
                      }
                      restoreLabel={copy.transactions.htmlInvoice.useCalculated}
                      invalidLabel={copy.transactions.htmlInvoice.invalidAmount}
                      currencyUnit={currencyUnit}
                      onChange={next => update('subtotal', next)}
                      onToggleManual={() =>
                        update('subtotalManual', !value.subtotalManual)
                      }
                    />
                  </dd>
                </div>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.transactions.htmlInvoice.tax}</dt>
                  <dd>
                    <MoneyField
                      label={copy.transactions.htmlInvoice.tax}
                      value={value.tax}
                      manual={value.taxManual}
                      readOnly={readOnly}
                      calculated={amounts.tax || unavailable}
                      overrideLabel={
                        copy.transactions.htmlInvoice.manualOverride
                      }
                      restoreLabel={copy.transactions.htmlInvoice.useCalculated}
                      invalidLabel={copy.transactions.htmlInvoice.invalidAmount}
                      currencyUnit={currencyUnit}
                      onChange={next => update('tax', next)}
                      onToggleManual={() =>
                        update('taxManual', !value.taxManual)
                      }
                    />
                  </dd>
                </div>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.transactions.htmlInvoice.payable}</dt>
                  <dd>
                    <MoneyField
                      label={copy.transactions.htmlInvoice.payable}
                      value={value.payable}
                      manual={value.payableManual}
                      readOnly={readOnly}
                      calculated={amounts.payable || unavailable}
                      overrideLabel={
                        copy.transactions.htmlInvoice.manualOverride
                      }
                      restoreLabel={copy.transactions.htmlInvoice.useCalculated}
                      invalidLabel={copy.transactions.htmlInvoice.invalidAmount}
                      currencyUnit={currencyUnit}
                      onChange={next => update('payable', next)}
                      onToggleManual={() =>
                        update('payableManual', !value.payableManual)
                      }
                    />
                  </dd>
                </div>
              </dl>
            </div>
            <p className='admin-html-invoice__currency'>
              {copy.transactions.htmlInvoice.currency}
            </p>

            <div className='admin-html-invoice__signatures'>
              <div className='admin-html-invoice__signature'>
                {copy.transactions.htmlInvoice.sellerSignature}
                {invoiceAssets.status === 'ready' && (
                  <img
                    className='admin-html-invoice__stamp'
                    src={invoiceAssets.stampUrl}
                    alt=''
                  />
                )}
              </div>
              <div className='admin-html-invoice__signature'>
                {copy.transactions.htmlInvoice.buyerSignature}
              </div>
            </div>
            {!readOnly && (
              <p className='admin-html-invoice__notice'>
                {conflictMessage ||
                  copy.transactions.htmlInvoice.previewUnavailable}
              </p>
            )}
            <div className='admin-html-invoice__actions'>
              {readOnly && savedInvoice && (
                <Button
                  variant='outline'
                  disabled={invoiceAssets.status === 'loading'}
                  onClick={() => {
                    if (
                      documentRef.current &&
                      invoiceAssets.status !== 'loading'
                    ) {
                      openInvoiceDocument(
                        documentRef.current,
                        copy.transactions.htmlInvoice.documentTitle,
                        language === 'fa'
                          ? 'چاپ / ذخیره PDF'
                          : 'Print / save PDF',
                        language === 'fa'
                          ? 'لطفاً باز شدن پنجره جدید را مجاز کنید.'
                          : 'Please allow pop-ups to open the invoice.',
                        invoiceAssets.status === 'ready'
                          ? leaseForStandalonePrint()
                          : undefined
                      );
                    }
                  }}
                >
                  {language === 'fa' ? 'باز کردن فاکتور' : 'Open invoice'}
                </Button>
              )}
              <Button variant='outline' onClick={onClose}>
                {copy.transactions.htmlInvoice.close}
              </Button>
              {!readOnly && (
                <Button
                  disabled={
                    submitting ||
                    submissionBlocked ||
                    !onSubmit ||
                    !isInvoiceDraftValid(value)
                  }
                  onClick={() => onSubmit?.(value, amounts)}
                >
                  {submitting
                    ? copy.transactions.htmlInvoice.submitting
                    : copy.transactions.htmlInvoice.submit}
                </Button>
              )}
            </div>
          </div>
        </div>
      </>
    </SatrapDialog>
  );
};

export default AdminHtmlInvoiceEditor;
