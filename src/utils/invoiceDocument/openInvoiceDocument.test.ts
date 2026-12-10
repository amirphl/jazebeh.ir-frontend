import { afterEach, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'fs';
import { join } from 'path';
import { openInvoiceDocument } from './openInvoiceDocument';

const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL'
);

afterEach(() => {
  jest.restoreAllMocks();
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
  } else {
    delete (URL as any).revokeObjectURL;
  }
});

it('opens a read-only document and prints only when its button is clicked', () => {
  const pageDocument = document.implementation.createHTMLDocument();
  const print = jest.fn();
  const focus = jest.fn();
  const open = jest.spyOn(window, 'open').mockReturnValue({
    document: pageDocument,
    print,
    focus,
  } as unknown as Window);
  const source = document.createElement('div');
  source.dir = 'rtl';
  source.lang = 'fa';
  const input = document.createElement('input');
  input.value = '<buyer>';
  source.append(input);

  openInvoiceDocument(source, 'Invoice', 'Print / save PDF', 'Blocked');

  expect(pageDocument.documentElement.dir).toBe('rtl');
  expect(pageDocument.body.textContent).toContain('<buyer>');
  expect(pageDocument.querySelector('input')).toBeNull();
  expect(print).not.toHaveBeenCalled();
  pageDocument.querySelector('button')!.click();
  expect(print).toHaveBeenCalledTimes(1);
  expect(focus).toHaveBeenCalledTimes(1);
  open.mockRestore();
});

it('reports a blocked pop-up', () => {
  const open = jest.spyOn(window, 'open').mockReturnValue(null);
  const alert = jest.spyOn(window, 'alert').mockImplementation(() => {});
  openInvoiceDocument(
    document.createElement('div'),
    'Invoice',
    'Print',
    'Blocked'
  );
  expect(alert).toHaveBeenCalledWith('Blocked');
  open.mockRestore();
  alert.mockRestore();
});

it('keeps images available after loading until the print window closes', async () => {
  const pageDocument = document.implementation.createHTMLDocument();
  const page = new EventTarget();
  const open = jest.spyOn(window, 'open').mockReturnValue(
    Object.assign(page, {
      document: pageDocument,
      print: jest.fn(),
      focus: jest.fn(),
    }) as unknown as Window
  );
  const revoke = jest.fn();
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revoke,
  });
  const released = jest.fn();
  const source = document.createElement('div');
  const image = document.createElement('img');
  image.src = 'blob:invoice-logo';
  source.append(image);
  const originalComplete = Object.getOwnPropertyDescriptor(
    HTMLImageElement.prototype,
    'complete'
  );
  Object.defineProperty(HTMLImageElement.prototype, 'complete', {
    configurable: true,
    get: () => false,
  });

  openInvoiceDocument(source, 'Invoice', 'Print', 'Blocked', {
    onResourcesReleased: released,
  });

  const button = pageDocument.querySelector('button')!;
  const copiedImage = pageDocument.querySelector('img')!;
  expect(button.disabled).toBe(true);
  Object.defineProperty(copiedImage, 'complete', {
    configurable: true,
    value: false,
  });
  Object.defineProperty(copiedImage, 'naturalWidth', {
    configurable: true,
    value: 40,
  });
  copiedImage.dispatchEvent(new Event('load'));
  await new Promise(resolve => globalThis.setTimeout(resolve, 0));

  expect(button.disabled).toBe(false);
  expect(released).not.toHaveBeenCalled();
  page.dispatchEvent(new Event('beforeunload'));
  expect(released).toHaveBeenCalledTimes(1);
  if (originalComplete) {
    Object.defineProperty(
      HTMLImageElement.prototype,
      'complete',
      originalComplete
    );
  } else {
    delete (HTMLImageElement.prototype as any).complete;
  }
  open.mockRestore();
});

it('keeps copied amounts and currency labels visible', () => {
  const style = document.createElement('style');
  style.textContent = readFileSync(
    join(process.cwd(), 'src/utils/invoiceDocument/adminDocument.css'),
    'utf8'
  );
  document.head.append(style);
  const container = document.createElement('div');
  container.className = 'invoice-document';
  container.innerHTML = `
    <div class="admin-html-invoice__money-value"><span class="admin-html-invoice__input">123</span><span>rial</span></div>
    <div class="admin-html-invoice__money-value"><span>456</span><span>rial</span></div>
    <div class="admin-html-invoice__money-value"><span>Unavailable</span></div>
  `;
  document.body.append(container);

  const rows = container.querySelectorAll('.admin-html-invoice__money-value');
  rows.forEach(row => {
    expect(window.getComputedStyle(row.firstElementChild!).display).not.toBe(
      'none'
    );
    if (row.children.length > 1) {
      expect(window.getComputedStyle(row.lastElementChild!).display).not.toBe(
        'none'
      );
    }
  });

  container.remove();
  style.remove();
});

it('formats standalone invoice amounts and preserves non-monetary fields', () => {
  const pageDocument = document.implementation.createHTMLDocument();
  const open = jest.spyOn(window, 'open').mockReturnValue({
    document: pageDocument,
    print: jest.fn(),
    focus: jest.fn(),
  } as unknown as Window);
  const source = document.createElement('div');
  source.innerHTML = `
    <span class="invoice-number">123456</span>
    <div class="admin-html-invoice__money-value"><span>۱۲۳۴۵۶۷</span><span>ریال</span></div>
    <div class="admin-html-invoice__money-value"><input value="1234567"><span>rial</span></div>
    <div class="admin-html-invoice__money-value"><span>Unavailable</span></div>
    <div class="wallet-proforma"><span class="money">۱٬۰۰۰ ریال</span><span class="money">—</span></div>
  `;

  openInvoiceDocument(source, 'Invoice', 'Print', 'Blocked');

  const rows = pageDocument.querySelectorAll(
    '.admin-html-invoice__money-value'
  );
  expect(rows[0].textContent).toBe('1,234,567ریال');
  expect(rows[1].textContent).toBe('1,234,567ریال');
  expect(rows[2].textContent).toBe('Unavailable');
  expect(pageDocument.querySelector('.invoice-number')!.textContent).toBe(
    '123456'
  );
  const proformaAmounts = pageDocument.querySelectorAll(
    '.wallet-proforma .money'
  );
  expect(proformaAmounts[0].textContent).toBe('1,000 ریال');
  expect(proformaAmounts[1].textContent).toBe('—');
  expect(
    source.querySelector('.admin-html-invoice__money-value')!.textContent
  ).toBe('۱۲۳۴۵۶۷ریال');
  open.mockRestore();
});
