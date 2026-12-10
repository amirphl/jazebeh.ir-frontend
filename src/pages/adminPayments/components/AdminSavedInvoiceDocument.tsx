import React from 'react';
import { TransactionInvoice } from '../../../types/payments';
import { WalletInvoicePreviewTranslations } from '../../wallet/translations';
import './AdminHtmlInvoiceEditor.css';
import '../../../utils/invoiceDocument/adminDocument.css';

interface AdminSavedInvoiceDocumentProps {
  invoice: TransactionInvoice;
  language: 'en' | 'fa';
  copy: WalletInvoicePreviewTranslations;
  logoUrl?: string;
  stampUrl?: string;
}

const hasValue = (value: unknown): boolean =>
  value !== null && value !== undefined && String(value).trim() !== '';

const hasAnyValue = (values: unknown[]): boolean => values.some(hasValue);

const formatRials = (
  value: number | null | undefined,
  language: 'en' | 'fa',
  unavailable: string
): string => {
  if (value === null || value === undefined) return '';
  if (!Number.isSafeInteger(value)) return unavailable;
  return (BigInt(value) * 10n).toLocaleString(
    language === 'fa' ? 'fa-IR' : 'en-US'
  );
};

const formatInvoiceNumber = (
  value: number,
  language: 'en' | 'fa',
  unavailable: string
): string =>
  Number.isSafeInteger(value)
    ? value.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')
    : unavailable;

const InvoiceField: React.FC<{
  label: string;
  value: string | number | null | undefined;
  full?: boolean;
}> = ({ label, value, full = false }) => (
  <div
    className={`admin-html-invoice__field${full ? ' admin-html-invoice__field--full' : ''}`}
  >
    <span className='admin-html-invoice__label'>{label}</span>
    <div className='admin-html-invoice__locked'>{value ?? ''}</div>
  </div>
);

const InvoiceMoney: React.FC<{
  value: number | null | undefined;
  language: 'en' | 'fa';
  copy: WalletInvoicePreviewTranslations;
}> = ({ value, language, copy }) => {
  const formatted = formatRials(value, language, copy.unavailable);
  return (
    <div className='admin-html-invoice__money-value'>
      <span>{formatted}</span>
      {hasValue(value) && formatted !== copy.unavailable && (
        <span>{language === 'fa' ? 'ریال' : 'rial'}</span>
      )}
    </div>
  );
};

const AdminSavedInvoiceDocument: React.FC<AdminSavedInvoiceDocumentProps> = ({
  invoice,
  language,
  copy,
  logoUrl,
  stampUrl,
}) => {
  const items = [...(invoice.items || [])].sort(
    (first, second) => first.position - second.position
  );
  const sellerFields = [
    invoice.seller_name,
    invoice.seller_national_id,
    invoice.seller_registration_number,
    invoice.seller_postal_code,
    invoice.seller_website,
    invoice.seller_address,
  ];
  const buyerFields = [
    invoice.buyer_name,
    invoice.buyer_national_id,
    invoice.buyer_phone,
    invoice.buyer_postal_code,
    invoice.buyer_address,
  ];
  const paymentFields = [
    invoice.bank_name,
    invoice.iban,
    invoice.account_number,
    invoice.account_holder,
  ];
  const summaryFields = [
    invoice.charges,
    invoice.service_subtotal,
    invoice.tax,
    invoice.payable_total,
  ];

  return (
    <div
      className='admin-html-invoice'
      role='document'
      aria-label={copy.documentTitle}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      lang={language}
    >
      <div className='admin-html-invoice__sheet'>
        <header className='admin-html-invoice__header'>
          {logoUrl ? (
            <img
              className='admin-html-invoice__logo'
              src={logoUrl}
              alt='Jazebeh'
            />
          ) : (
            <span className='admin-html-invoice__logo' aria-hidden='true' />
          )}
          <div>
            <h1 className='admin-html-invoice__title'>{copy.documentTitle}</h1>
            <p className='admin-html-invoice__company'>
              {invoice.seller_name ?? ''}
            </p>
          </div>
          <div className='admin-html-invoice__meta'>
            <div className='admin-html-invoice__meta-row'>
              <span>{copy.invoiceNumber}</span>
              <span className='admin-html-invoice__locked'>
                {formatInvoiceNumber(
                  invoice.invoice_number,
                  language,
                  copy.unavailable
                )}
              </span>
            </div>
            <div className='admin-html-invoice__meta-row'>
              <span>{copy.date}</span>
              <span className='admin-html-invoice__locked'>
                {invoice.invoice_date ?? ''}
              </span>
            </div>
          </div>
        </header>

        {hasAnyValue(sellerFields) && (
          <section
            className='admin-html-invoice__section'
            aria-label={copy.seller}
          >
            <div className='admin-html-invoice__section-title'>
              {copy.seller}
            </div>
            <div className='admin-html-invoice__grid'>
              <InvoiceField label={copy.name} value={invoice.seller_name} />
              <InvoiceField
                label={copy.nationalId}
                value={invoice.seller_national_id}
              />
              <InvoiceField
                label={copy.registrationNumber}
                value={invoice.seller_registration_number}
              />
              <InvoiceField
                label={copy.postalCode}
                value={invoice.seller_postal_code}
              />
              <InvoiceField
                label={copy.website}
                value={invoice.seller_website}
              />
              <InvoiceField
                full
                label={copy.address}
                value={invoice.seller_address}
              />
            </div>
          </section>
        )}

        {hasAnyValue(buyerFields) && (
          <section
            className='admin-html-invoice__section'
            aria-label={copy.buyer}
          >
            <div className='admin-html-invoice__section-title'>
              {copy.buyer}
            </div>
            <div className='admin-html-invoice__grid'>
              <InvoiceField label={copy.name} value={invoice.buyer_name} />
              <InvoiceField
                label={copy.nationalId}
                value={invoice.buyer_national_id}
              />
              <InvoiceField label={copy.phone} value={invoice.buyer_phone} />
              <InvoiceField
                label={copy.postalCode}
                value={invoice.buyer_postal_code}
              />
              <InvoiceField
                full
                label={copy.address}
                value={invoice.buyer_address}
              />
            </div>
          </section>
        )}

        {items.length > 0 && (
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
                ].map(column => (
                  <col
                    className={`admin-html-invoice__column-${column}`}
                    key={column}
                  />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th>{copy.row}</th>
                  <th>{copy.code}</th>
                  <th>{copy.description}</th>
                  <th>{copy.unit}</th>
                  <th>{copy.quantity}</th>
                  <th>{copy.unitPrice}</th>
                  <th>{copy.total}</th>
                  <th>{copy.discount}</th>
                  <th>{copy.final}</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id}>
                    <td>{index + 1}</td>
                    <td>{item.service_code ?? ''}</td>
                    <td>{item.description ?? ''}</td>
                    <td>{item.unit ?? ''}</td>
                    <td>{item.quantity ?? ''}</td>
                    <td>
                      <InvoiceMoney
                        value={item.unit_price}
                        language={language}
                        copy={copy}
                      />
                    </td>
                    <td aria-label={copy.total}>
                      <InvoiceMoney
                        value={
                          item.line_total == null
                            ? null
                            : Number.isSafeInteger(item.line_total) &&
                                (item.discount_amount == null ||
                                  Number.isSafeInteger(item.discount_amount))
                              ? item.line_total + (item.discount_amount ?? 0)
                              : NaN
                        }
                        language={language}
                        copy={copy}
                      />
                    </td>
                    <td>
                      <InvoiceMoney
                        value={item.discount_amount}
                        language={language}
                        copy={copy}
                      />
                    </td>
                    <td>
                      <InvoiceMoney
                        value={item.line_total}
                        language={language}
                        copy={copy}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(hasAnyValue(paymentFields) || hasAnyValue(summaryFields)) && (
          <div className='admin-html-invoice__totals'>
            {hasAnyValue(paymentFields) && (
              <div className='admin-html-invoice__bank'>
                <div className='admin-html-invoice__section-title'>
                  {copy.payment}
                </div>
                <div className='admin-html-invoice__grid'>
                  <InvoiceField
                    label={copy.bankName}
                    value={invoice.bank_name}
                  />
                  <InvoiceField label={copy.iban} value={invoice.iban} />
                  <InvoiceField
                    label={copy.accountNumber}
                    value={invoice.account_number}
                  />
                  <InvoiceField
                    full
                    label={copy.accountName}
                    value={invoice.account_holder}
                  />
                </div>
              </div>
            )}
            {hasAnyValue(summaryFields) && (
              <dl
                className='admin-html-invoice__totals-list'
                style={{
                  gridColumn: hasAnyValue(paymentFields) ? undefined : '1 / -1',
                }}
              >
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.charges}</dt>
                  <dd>
                    <InvoiceMoney
                      value={invoice.charges}
                      language={language}
                      copy={copy}
                    />
                  </dd>
                </div>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.subtotal}</dt>
                  <dd>
                    <InvoiceMoney
                      value={invoice.service_subtotal}
                      language={language}
                      copy={copy}
                    />
                  </dd>
                </div>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.tax}</dt>
                  <dd>
                    <InvoiceMoney
                      value={invoice.tax}
                      language={language}
                      copy={copy}
                    />
                  </dd>
                </div>
                <div className='admin-html-invoice__total-row'>
                  <dt>{copy.payable}</dt>
                  <dd>
                    <InvoiceMoney
                      value={invoice.payable_total}
                      language={language}
                      copy={copy}
                    />
                  </dd>
                </div>
              </dl>
            )}
          </div>
        )}

        <p className='admin-html-invoice__currency'>{copy.currency}</p>
        <div className='admin-html-invoice__signatures'>
          <div className='admin-html-invoice__signature'>
            {copy.sellerSignature}
            {stampUrl && (
              <img
                className='admin-html-invoice__stamp'
                src={stampUrl}
                alt=''
              />
            )}
          </div>
          <div className='admin-html-invoice__signature'>
            {copy.buyerSignature}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSavedInvoiceDocument;
