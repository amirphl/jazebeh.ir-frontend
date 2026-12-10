import './invoiceDocument.css';
import './adminDocument.css';

const formatStandaloneAmount = (text: string): string | null => {
  const normalized = text
    .replace(/[\u200e\u200f\u061c]/g, '')
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[٬,\s]/g, '')
    .replace(/٫/g, '.')
    .replace(/(?:ریال|rial)$/i, '');
  const match = normalized.match(/^([+-]?)(\d+)(\.\d+)?$/);
  if (!match) return null;
  return `${match[1]}${match[2].replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${match[3] || ''}`;
};

/** Open a standalone, read-only copy without serializing invoice data into HTML. */
export function openInvoiceDocument(
  source: HTMLElement,
  title: string,
  printLabel: string,
  blockedMessage: string,
  options: {
    onResourcesReleased?: () => void;
  } = {}
): void {
  let resourcesReleased = false;
  const releaseResources = () => {
    if (resourcesReleased) return;
    resourcesReleased = true;
    options.onResourcesReleased?.();
  };

  const page = window.open('', '_blank');
  if (!page) {
    releaseResources();
    window.alert(blockedMessage);
    return;
  }
  page.addEventListener?.('beforeunload', releaseResources, { once: true });

  const doc = page.document;
  doc.title = title;
  doc.documentElement.lang = source.lang || document.documentElement.lang;
  doc.documentElement.dir = source.dir || document.documentElement.dir;
  doc.head.replaceChildren();
  const charset = doc.createElement('meta');
  charset.setAttribute('charset', 'utf-8');
  doc.head.append(charset);
  document.querySelectorAll('link[rel="stylesheet"], style').forEach(style => {
    const copy = style.cloneNode(true) as HTMLElement;
    if (style instanceof HTMLLinkElement && copy instanceof HTMLLinkElement) {
      copy.href = style.href;
    }
    doc.head.append(copy);
  });
  doc.title = title;
  doc.body.replaceChildren();
  doc.body.className = 'invoice-document';

  const toolbar = doc.createElement('div');
  toolbar.className = 'invoice-document__toolbar';
  const button = doc.createElement('button');
  button.type = 'button';
  button.textContent = printLabel;
  button.addEventListener('click', () => page.print());
  toolbar.append(button);

  const copy = source.cloneNode(true) as HTMLElement;
  const originalInputs = source.querySelectorAll('input, textarea');
  copy.querySelectorAll('input, textarea').forEach((input, index) => {
    const original = originalInputs[index] as
      HTMLInputElement | HTMLTextAreaElement;
    const value = doc.createElement('span');
    value.className = input.className;
    value.textContent = original.value;
    input.replaceWith(value);
  });
  copy.querySelectorAll('.admin-html-invoice__money-value').forEach(row => {
    const value = row.firstElementChild;
    if (!value) return;
    const formatted = formatStandaloneAmount(value.textContent || '');
    if (formatted === null) return;
    value.textContent = formatted;
    let unit = row.children[1];
    if (!unit) {
      unit = doc.createElement('span');
      row.append(unit);
    }
    unit.textContent = 'ریال';
  });
  copy.querySelectorAll('.wallet-proforma .money').forEach(element => {
    const formatted = formatStandaloneAmount(element.textContent || '');
    if (formatted !== null) element.textContent = `${formatted} ریال`;
  });
  copy
    .querySelectorAll(
      '.toolbar, .admin-html-invoice__actions, .admin-html-invoice__notice, .admin-html-invoice__override'
    )
    .forEach(element => element.remove());
  doc.body.append(toolbar, copy);
  const images = Array.from(doc.images);
  button.disabled = images.some(
    image => !image.complete || image.naturalWidth === 0
  );
  const imageLoads = images.map(
    image =>
      new Promise<boolean>(resolve => {
        if (image.complete) {
          resolve(image.naturalWidth > 0);
          return;
        }
        image.addEventListener('load', () => resolve(true), { once: true });
        image.addEventListener('error', () => resolve(false), { once: true });
      })
  );
  void Promise.all(imageLoads).then(results => {
    button.disabled = results.some(loaded => !loaded);
  });
  page.focus();
}
