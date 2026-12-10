import React, { useRef } from 'react';
import SatrapDialog from '../../../components/admin/SatrapDialog';
import { ProformaData } from '../utils/proforma';
import { PROFORMA_SELLER_DEFAULTS } from '../utils/proformaDefaults';
import { openInvoiceDocument } from '../../../utils/invoiceDocument/openInvoiceDocument';
import './ProformaPreview.css';

const available = (...values: unknown[]) =>
  values.find(value => {
    const text = String(value ?? '').trim();
    return text && text !== '-' && text.toUpperCase() !== 'N/A';
  });

const ProformaPreview: React.FC<{
  data: ProformaData;
  language: string;
  onClose: () => void;
}> = ({ data, language, onClose }) => {
  const documentRef = useRef<HTMLDivElement>(null);
  const fa = (language || data.lang || 'en').toLowerCase() === 'fa';
  const buyer = data.buyer || {};
  const seller = data.seller || {};
  const text = fa
    ? {
        title: 'پیش‌فاکتور فروش کالا و خدمات',
        company: PROFORMA_SELLER_DEFAULTS.companyName.fa,
        number: 'شماره پیش‌فاکتور',
        date: 'تاریخ',
        seller: 'مشخصات فروشنده',
        buyer: 'مشخصات خریدار',
        name: 'نام شخص / شرکت',
        national: 'شناسه ملی / کد ملی',
        registration: 'شماره ثبت',
        postal: 'کد پستی',
        website: 'وب‌سایت',
        phone: 'تلفن',
        address: 'نشانی',
        row: 'ردیف',
        code: 'کد خدمت',
        description: 'شرح کالا / خدمت',
        unit: 'واحد',
        quantity: 'تعداد',
        unitPrice: 'مبلغ واحد',
        total: 'مبلغ کل',
        discount: 'تخفیف',
        final: 'مبلغ نهایی',
        payment: 'اطلاعات پرداخت',
        bank: 'بانک',
        iban: 'شماره شبا',
        account: 'شماره حساب',
        accountName: 'به نام',
        subtotal: 'جمع مبلغ خدمات',
        tax: 'مالیات و عوارض',
        payable: 'مبلغ قابل پرداخت',
        notes: 'توضیحات',
        sellerSign: 'مهر و امضای فروشنده',
        buyerSign: 'مهر و امضای خریدار',
        currency: 'مبالغ به ریال',
        print: 'باز کردن پیش‌فاکتور',
      }
    : {
        title: 'Pro Forma Invoice',
        company: PROFORMA_SELLER_DEFAULTS.companyName.en,
        number: 'Pro forma number',
        date: 'Date',
        seller: 'Seller details',
        buyer: 'Buyer details',
        name: 'Person / company',
        national: 'National ID',
        registration: 'Registration number',
        postal: 'Postal code',
        website: 'Website',
        phone: 'Phone',
        address: 'Address',
        row: 'No.',
        code: 'Service code',
        description: 'Goods / service',
        unit: 'Unit',
        quantity: 'Quantity',
        unitPrice: 'Unit price',
        total: 'Total',
        discount: 'Discount',
        final: 'Final amount',
        payment: 'Payment details',
        bank: 'Bank',
        iban: 'IBAN',
        account: 'Account number',
        accountName: 'Account name',
        subtotal: 'Services subtotal',
        tax: 'Tax and duties',
        payable: 'Amount payable',
        notes: 'Notes',
        sellerSign: 'Seller signature and stamp',
        buyerSign: 'Buyer signature and stamp',
        currency: 'Amounts in rial',
        print: 'Open pro forma',
      };

  const display = (value: unknown) => String(available(value) ?? '—');
  const money = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value)
      ? `${(value * 10).toLocaleString(fa ? 'fa-IR' : 'en-US')} ${fa ? 'ریال' : 'rial'}`
      : '—';
  const serviceDiscount = data.service?.discount_amount;
  const serviceFinal = data.service?.line_total ?? data.amount;
  const serviceTotal =
    typeof serviceFinal === 'number' && Number.isFinite(serviceFinal)
      ? serviceFinal +
        (typeof serviceDiscount === 'number' && Number.isFinite(serviceDiscount)
          ? serviceDiscount
          : 0)
      : data.amount;
  const date = new Intl.DateTimeFormat(
    fa ? 'fa-IR-u-ca-persian' : 'en-US-u-ca-persian',
    {
      timeZone: 'Asia/Tehran',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }
  ).format(new Date());
  const legalSellerName =
    seller.name === 'پلتفرم جاذبه' || seller.name === 'Jazebeh Platform'
      ? text.company
      : available(seller.name, text.company);
  const cell = (label: string, value: unknown, full = false) => (
    <div className={`info-cell${full ? ' full' : ''}`}>
      <div className='label'>{label}</div>
      <div className='value'>{display(value)}</div>
    </div>
  );
  const banks = [
    [
      text.bank,
      available(
        seller.bank_name,
        fa
          ? PROFORMA_SELLER_DEFAULTS.bankName.fa
          : PROFORMA_SELLER_DEFAULTS.bankName.en
      ),
    ],
    [
      text.iban,
      available(seller.iban, seller.sheba, PROFORMA_SELLER_DEFAULTS.iban),
    ],
    [
      text.account,
      available(seller.account_number, PROFORMA_SELLER_DEFAULTS.account),
    ],
    [text.accountName, legalSellerName],
  ];
  const totals = [
    [text.subtotal, data.amount],
    [text.tax, data.tax],
    [text.payable, data.amount_with_tax],
  ];
  return (
    <SatrapDialog
      open
      title={text.title}
      closeLabel={fa ? 'بستن' : 'Close'}
      onClose={onClose}
      desktopMaxWidthClassName='sm:max-w-7xl'
    >
      <div
        ref={documentRef}
        className='wallet-proforma'
        dir={fa ? 'rtl' : 'ltr'}
        lang={fa ? 'fa' : 'en'}
      >
        <div className='toolbar'>
          <button
            type='button'
            onClick={() => {
              if (documentRef.current)
                openInvoiceDocument(
                  documentRef.current,
                  text.title,
                  fa ? 'چاپ / ذخیره PDF' : 'Print / save PDF',
                  fa
                    ? 'لطفاً باز شدن پنجره جدید را مجاز کنید.'
                    : 'Please allow pop-ups to open the pro forma.'
                );
            }}
          >
            {text.print}
          </button>
        </div>
        <main className='sheet'>
          <header className='header'>
            <div className='title'>
              <h1>{text.title}</h1>
              <div className='sub'>{text.company}</div>
            </div>
            <div className='invoice-meta'>
              <div>
                {text.number}
                <span>{display(data.invoice_number)}</span>
              </div>
              <div>
                {text.date}
                <span>{date}</span>
              </div>
            </div>
          </header>
          <section className='section'>
            <div className='section-head'>{text.seller}</div>
            <div className='info-grid'>
              {cell(text.name, legalSellerName)}
              {cell(
                text.national,
                available(
                  seller.national_id,
                  PROFORMA_SELLER_DEFAULTS.nationalId
                )
              )}
              {cell(
                text.registration,
                available(
                  seller.registration_number,
                  PROFORMA_SELLER_DEFAULTS.registrationNumber
                )
              )}
              {cell(
                text.postal,
                available(
                  seller.postal_code,
                  PROFORMA_SELLER_DEFAULTS.postalCode
                )
              )}
              {cell(text.website, PROFORMA_SELLER_DEFAULTS.website)}
              {cell(
                text.address,
                available(
                  seller.address,
                  fa
                    ? PROFORMA_SELLER_DEFAULTS.address.fa
                    : PROFORMA_SELLER_DEFAULTS.address.en
                ),
                true
              )}
            </div>
          </section>
          <section className='section'>
            <div className='section-head'>{text.buyer}</div>
            <div className='info-grid'>
              {cell(text.name, available(buyer.company_name, buyer.name))}
              {cell(text.national, buyer.national_id)}
              {cell(text.postal, buyer.postal_code)}
              {cell(text.phone, available(buyer.company_phone, buyer.mobile))}
              {cell(text.address, buyer.address, true)}
            </div>
          </section>
          <div className='table-wrap'>
            <table>
              <colgroup>
                {['5', '9', '31', '7', '9', '12', '10', '8', '9'].map(
                  (width, index) => (
                    <col className={`col-${width}-${index}`} key={index} />
                  )
                )}
              </colgroup>
              <thead>
                <tr>
                  {[
                    text.row,
                    text.code,
                    text.description,
                    text.unit,
                    text.quantity,
                    text.unitPrice,
                    text.total,
                    text.discount,
                    text.final,
                  ].map((label, index) => (
                    <th key={index} scope='col'>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>1</td>
                  <td>{display(data.service?.service_code)}</td>
                  <td>{display(data.service?.description)}</td>
                  <td>{display(data.service?.unit)}</td>
                  <td>{display(data.service?.quantity)}</td>
                  <td className='money'>{money(data.service?.unit_price)}</td>
                  <td className='money'>{money(serviceTotal)}</td>
                  <td className='money'>{money(serviceDiscount)}</td>
                  <td className='money'>{money(serviceFinal)}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className='total-area'>
            <div className='bank-card'>
              <div className='bank-title'>{text.payment}</div>
              {banks.map(([label, value]) => (
                <div className='bank-line' key={String(label)}>
                  <span>{String(label)}</span>
                  <b>{display(value)}</b>
                </div>
              ))}
            </div>
            <div className='totals'>
              {totals.map(([label, value]) => (
                <div className='row' key={String(label)}>
                  <div>{String(label)}</div>
                  <div className='money'>{money(value)}</div>
                </div>
              ))}
            </div>
          </div>
          <div className='note'>
            {text.notes} {display(data.notes)}
          </div>
          <div className='signatures'>
            <div className='sign'>{text.sellerSign}</div>
            <div className='sign'>{text.buyerSign}</div>
          </div>
          <footer className='footer'>
            <span>Jazebeh</span>
            <span>jazebeh.ir</span>
            <span>{text.currency}</span>
          </footer>
        </main>
      </div>
    </SatrapDialog>
  );
};
export default ProformaPreview;
