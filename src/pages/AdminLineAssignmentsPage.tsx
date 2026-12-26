import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import adminApi, {
  AssignmentItem,
  AssignmentPage,
  AssignmentPair,
  AssignmentResult,
} from '../services/adminApi';
import { AdminCustomerDetailDTO, AdminLineNumberDTO } from '../types/admin';
import { useLanguage } from '../hooks/useLanguage';

const copy = {
  en: {
    title: 'Customer line assignments',
    customer: 'Customer',
    line: 'Line number',
    status: 'Line status',
    all: 'All',
    active: 'Active',
    inactive: 'Inactive — unavailable to customer',
    unknown: 'Unknown',
    searchCustomer: 'Search customers',
    searchLine: 'Search line numbers',
    selectCustomer: 'Select a customer',
    selectLine: 'Select a line',
    apply: 'Apply changes',
    filter: 'Apply filters',
    clear: 'Clear all for customer',
    confirm:
      'Remove all line assignments for customer {customer}? The customer will no longer be able to use these lines unless assigned again.',
    removed: 'Assignments removed',
    loading: 'Loading...',
    empty: 'No assignments on this page.',
    previous: 'Previous',
    next: 'Next',
    existing: 'Already assigned',
    invalid: 'Enter a positive ID.',
    lookupError:
      'The list is unavailable or you do not have permission to view it. Enter an ID instead.',
    addLine: 'Add line ID',
    customerId: 'Customer ID',
    lineId: 'Line ID',
    remove: 'Remove',
    removeSelected: 'Remove selected',
    selection: 'Select assignment',
    resultCustomer: 'Customer not found; check the customer ID.',
    resultLine: 'Line not found; check the line ID.',
    resultError: 'Could not process this pair. Please retry.',
    auth: 'Your session has expired. Please sign in again.',
    forbidden: 'You do not have permission to manage assignments.',
    missing: 'Customer not found.',
    error: 'The request failed. Please try again.',
    noMatches: 'No matching results.',
    selected: 'Selected lines',
    refresh: 'Refresh',
  },
  fa: {
    title: 'تخصیص سرشماره به مشتریان',
    customer: 'مشتری',
    line: 'سرشماره',
    status: 'وضعیت سرشماره',
    all: 'همه',
    active: 'فعال',
    inactive: 'غیرفعال — برای مشتری در دسترس نیست',
    unknown: 'نامشخص',
    searchCustomer: 'جستجوی مشتریان',
    searchLine: 'جستجوی سرشماره‌ها',
    selectCustomer: 'انتخاب مشتری',
    selectLine: 'انتخاب سرشماره',
    apply: 'اعمال تغییرات',
    filter: 'اعمال فیلتر',
    clear: 'حذف همه تخصیص‌های مشتری',
    confirm:
      'همه تخصیص‌های مشتری {customer} حذف شود؟ مشتری تا تخصیص مجدد نمی‌تواند از این سرشماره‌ها استفاده کند.',
    removed: 'تعداد تخصیص‌های حذف‌شده',
    loading: 'در حال بارگذاری...',
    empty: 'در این صفحه تخصیصی وجود ندارد.',
    previous: 'قبلی',
    next: 'بعدی',
    existing: 'قبلاً تخصیص داده شده',
    invalid: 'شناسه مثبت وارد کنید.',
    lookupError:
      'فهرست در دسترس نیست یا مجوز مشاهده آن را ندارید. شناسه را وارد کنید.',
    addLine: 'افزودن شناسه سرشماره',
    customerId: 'شناسه مشتری',
    lineId: 'شناسه سرشماره',
    remove: 'حذف',
    removeSelected: 'حذف انتخاب‌شده‌ها',
    selection: 'انتخاب تخصیص',
    resultCustomer: 'مشتری یافت نشد؛ شناسه مشتری را بررسی کنید.',
    resultLine: 'سرشماره یافت نشد؛ شناسه سرشماره را بررسی کنید.',
    resultError: 'پردازش ناموفق بود. دوباره تلاش کنید.',
    auth: 'نشست شما منقضی شده است. دوباره وارد شوید.',
    forbidden: 'شما مجوز مدیریت تخصیص‌ها را ندارید.',
    missing: 'مشتری یافت نشد.',
    error: 'درخواست ناموفق بود. دوباره تلاش کنید.',
    noMatches: 'نتیجه‌ای یافت نشد.',
    selected: 'سرشماره‌های انتخاب‌شده',
    refresh: 'به‌روزرسانی',
  },
};
const positive = (s: string) =>
  /^\d+$/.test(s) && Number.isSafeInteger(Number(s)) && Number(s) > 0;
const customerLabel = (c: AdminCustomerDetailDTO) =>
  `${c.company_name || `${c.representative_first_name} ${c.representative_last_name}`} — ${c.representative_mobile || c.email} (${c.id})`;
const lineLabel = (l: AdminLineNumberDTO) =>
  `${l.line_number}${l.name ? ` — ${l.name}` : ''} (${l.id})`;

export default function AdminLineAssignmentsPage() {
  const { language, isRTL } = useLanguage();
  const t = copy[language];
  const [customers, setCustomers] = useState<AdminCustomerDetailDTO[] | null>(
    null
  );
  const [lines, setLines] = useState<AdminLineNumberDTO[] | null>(null);
  const [customerLookupError, setCustomerLookupError] = useState(false);
  const [lineLookupError, setLineLookupError] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [lineSearch, setLineSearch] = useState('');
  const [filterCustomerSearch, setFilterCustomerSearch] = useState('');
  const [filterLineSearch, setFilterLineSearch] = useState('');
  const [customer, setCustomer] = useState('');
  const customerRef = useRef(customer);
  customerRef.current = customer;
  const loadVersion = useRef(0);
  const [fallbackLine, setFallbackLine] = useState('');
  const [filterCustomer, setFilterCustomer] = useState('');
  const [filterLine, setFilterLine] = useState('');
  const [active, setActive] = useState('');
  const [filters, setFilters] = useState({
    customer: '',
    line: '',
    active: '',
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<AssignmentPage | null>(null);
  const [existing, setExisting] = useState<AssignmentItem[]>([]);
  const [chosen, setChosen] = useState<number[]>([]);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [existingLoading, setExistingLoading] = useState(false);
  const [existingError, setExistingError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [results, setResults] = useState<AssignmentResult[]>([]);
  const errorText = useCallback(
    (code?: string) =>
      code === 'UNAUTHORIZED'
        ? t.auth
        : code === 'FORBIDDEN'
          ? t.forbidden
          : code === 'CUSTOMER_NOT_FOUND' || code === 'NOT_FOUND'
            ? t.missing
            : t.error,
    [t]
  );
  useEffect(() => {
    let live = true;
    void Promise.all([
      adminApi.listCustomersByAdmin(),
      adminApi.listLineNumbers(),
    ]).then(([c, l]) => {
      if (!live) return;
      if (c.success && c.data) setCustomers(c.data.items || []);
      else setCustomerLookupError(true);
      if (l.success && l.data) setLines(l.data);
      else setLineLookupError(true);
    });
    return () => {
      live = false;
    };
  }, []);
  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), page_size: '50' });
    if (filters.customer) params.set('customer_id', filters.customer);
    if (filters.line) params.set('line_number_id', filters.line);
    if (filters.active) params.set('is_active', filters.active);
    const response = await adminApi.listLineNumberAssignments(params);
    if (response.success && response.data) setData(response.data);
    else {
      setData(null);
      setError(errorText(response.error?.code));
    }
    setLoading(false);
  }, [page, filters, errorText]);
  useEffect(() => {
    void load();
  }, [load]);
  const loadExisting = useCallback(
    async (id: string, desired?: number[]) => {
      const version = ++loadVersion.current;
      if (!positive(id)) {
        setExisting([]);
        setChosen([]);
        setExistingError('');
        setExistingLoading(false);
        return;
      }
      setExistingLoading(true);
      setExistingError('');
      const items: AssignmentItem[] = [];
      let current = 1;
      while (true) {
        const response = await adminApi.listLineNumberAssignments(
          new URLSearchParams({
            customer_id: id,
            page: String(current),
            page_size: '100',
          })
        );
        if (version !== loadVersion.current || customerRef.current !== id)
          return;
        if (!response.success || !response.data) {
          setExistingError(errorText(response.error?.code));
          setExistingLoading(false);
          return;
        }
        items.push(...response.data.items);
        if (!response.data.has_more) break;
        current += 1;
      }
      setExisting(items);
      setChosen(desired || items.map(item => item.line_number_id));
      setExistingLoading(false);
    },
    [errorText]
  );
  useEffect(() => {
    void loadExisting(customer);
  }, [customer, loadExisting]);
  const existingIds = useMemo(
    () => new Set(existing.map(item => item.line_number_id)),
    [existing]
  );
  const toggleLine = (id: number) =>
    setChosen(ids =>
      ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]
    );
  const perform = async (
    operations: Array<{ method: 'POST' | 'DELETE'; items: AssignmentPair[] }>,
    desired?: number[]
  ) => {
    setBusy(true);
    setError('');
    setNotice('');
    const all: AssignmentResult[] = [];
    for (const op of operations) {
      if (!op.items.length) continue;
      const response = await adminApi.changeLineNumberAssignments(
        op.method,
        op.items
      );
      if (!response.success || !response.data) {
        setError(errorText(response.error?.code));
        break;
      }
      all.push(...response.data.results);
    }
    setResults(all);
    setSelectedRows([]);
    await load();
    if (customerRef.current === customer) await loadExisting(customer, desired);
    setBusy(false);
  };
  const applyChanges = () => {
    if (!positive(customer) || existingLoading || existingError) {
      setError(existingError || t.invalid);
      return;
    }
    const pair = (id: number) => ({
      customer_id: Number(customer),
      line_number_id: id,
    });
    void perform(
      [
        {
          method: 'POST',
          items: chosen.filter(id => !existingIds.has(id)).map(pair),
        },
        {
          method: 'DELETE',
          items: existing
            .filter(item => !chosen.includes(item.line_number_id))
            .map(item => pair(item.line_number_id)),
        },
      ],
      chosen
    );
  };
  const removeRows = (items: AssignmentItem[]) =>
    void perform([
      {
        method: 'DELETE',
        items: items.map(item => ({
          customer_id: item.customer_id,
          line_number_id: item.line_number_id,
        })),
      },
    ]);
  const clear = async () => {
    if (!positive(customer)) {
      setError(t.invalid);
      return;
    }
    const label = customers?.find(c => String(c.id) === customer);
    if (
      !window.confirm(
        t.confirm.replace('{customer}', label ? customerLabel(label) : customer)
      )
    )
      return;
    setBusy(true);
    setError('');
    setNotice('');
    const response = await adminApi.clearLineNumberAssignments(
      Number(customer)
    );
    if (response.success && response.data) {
      setNotice(`${t.removed}: ${response.data.removed_count}`);
      await load();
      await loadExisting(customer);
    } else setError(errorText(response.error?.code));
    setBusy(false);
  };
  const resultText = (status: string) =>
    status === 'customer_not_found'
      ? t.resultCustomer
      : status === 'line_number_not_found'
        ? t.resultLine
        : status === 'internal_error'
          ? t.resultError
          : status;
  const customerPicker = (
    value: string,
    setValue: (v: string) => void,
    search: string,
    setSearch: (v: string) => void,
    label: string
  ) => (
    <div className='space-y-1'>
      <label className='block'>
        {label}
        <input
          className='block w-full rounded border p-2'
          aria-label={`${label} - ${t.searchCustomer}`}
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </label>
      {customers ? (
        <select
          className='w-full rounded border p-2'
          aria-label={label}
          value={value}
          onChange={e => setValue(e.target.value)}
        >
          <option value=''>{t.selectCustomer}</option>
          {customers
            .filter(
              c =>
                customerLabel(c).toLowerCase().includes(search.toLowerCase()) ||
                String(c.id) === value
            )
            .map(c => (
              <option key={c.id} value={c.id}>
                {customerLabel(c)}
              </option>
            ))}
        </select>
      ) : customerLookupError ? (
        <>
          <p className='text-sm text-red-700'>{t.lookupError}</p>
          <input
            className='w-full rounded border p-2'
            aria-label={label}
            inputMode='numeric'
            value={value}
            onChange={e => setValue(e.target.value)}
          />
        </>
      ) : (
        <p>{t.loading}</p>
      )}
    </div>
  );
  const lineFilterPicker = (
    <div className='space-y-1'>
      <label className='block'>
        {t.line}
        <input
          className='block w-full rounded border p-2'
          aria-label={`${t.line} - ${t.searchLine}`}
          value={filterLineSearch}
          onChange={e => setFilterLineSearch(e.target.value)}
        />
      </label>
      {lines ? (
        <select
          className='w-full rounded border p-2'
          aria-label={t.line}
          value={filterLine}
          onChange={e => setFilterLine(e.target.value)}
        >
          <option value=''>{t.all}</option>
          {lines
            .filter(
              l =>
                lineLabel(l)
                  .toLowerCase()
                  .includes(filterLineSearch.toLowerCase()) ||
                String(l.id) === filterLine
            )
            .map(l => (
              <option key={l.id} value={l.id}>
                {lineLabel(l)}
              </option>
            ))}
          {existing
            .filter(
              item => !lines.some(line => line.id === item.line_number_id)
            )
            .map(item => (
              <label
                key={item.line_number_id}
                className='flex gap-2 border-b py-2'
              >
                <input
                  type='checkbox'
                  disabled={existingLoading || busy}
                  checked={chosen.includes(item.line_number_id)}
                  onChange={() => toggleLine(item.line_number_id)}
                />
                <span>
                  {item.line_number} ({item.line_number_id}) — {t.existing}
                </span>
              </label>
            ))}
        </select>
      ) : lineLookupError ? (
        <>
          <p className='text-sm text-red-700'>{t.lookupError}</p>
          <input
            className='w-full rounded border p-2'
            aria-label={t.lineId}
            value={filterLine}
            onChange={e => setFilterLine(e.target.value)}
          />
        </>
      ) : (
        <p>{t.loading}</p>
      )}
    </div>
  );
  return (
    <main
      className='mx-auto max-w-6xl space-y-6 p-4'
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <h1 className='text-2xl font-semibold'>{t.title}</h1>
      <section className='space-y-4 rounded-lg border bg-white p-4 shadow-sm'>
        {customerPicker(
          customer,
          setCustomer,
          customerSearch,
          setCustomerSearch,
          t.customer
        )}
        {existingLoading && <p role='status'>{t.loading}</p>}
        {existingError && (
          <p role='alert' className='text-red-700'>
            {existingError}
          </p>
        )}
        <details className='rounded border p-3'>
          <summary className='cursor-pointer font-medium'>
            {t.selected}: {chosen.length}
          </summary>
          <label className='block mt-2'>
            {t.searchLine}
            <input
              className='block w-full rounded border p-2'
              value={lineSearch}
              onChange={e => setLineSearch(e.target.value)}
            />
          </label>
          {lines ? (
            <div className='mt-2 max-h-60 overflow-y-auto'>
              {lines
                .filter(l =>
                  lineLabel(l).toLowerCase().includes(lineSearch.toLowerCase())
                )
                .map(l => (
                  <label key={l.id} className='flex gap-2 border-b py-2'>
                    <input
                      type='checkbox'
                      disabled={
                        existingLoading ||
                        busy ||
                        !positive(customer) ||
                        Boolean(existingError)
                      }
                      checked={chosen.includes(l.id)}
                      onChange={() => toggleLine(l.id)}
                    />{' '}
                    <span>
                      {lineLabel(l)}{' '}
                      {l.is_active === false && ` — ${t.inactive}`}{' '}
                      {existingIds.has(l.id) && ` — ${t.existing}`}
                    </span>
                  </label>
                ))}
            </div>
          ) : lineLookupError ? (
            <>
              <p className='text-sm text-red-700'>{t.lookupError}</p>
              <label>
                {t.lineId}
                <input
                  className='block rounded border p-2'
                  value={fallbackLine}
                  onChange={e => setFallbackLine(e.target.value)}
                />
              </label>
              <button
                className='mt-2 rounded border p-2'
                onClick={() => {
                  if (!positive(fallbackLine)) {
                    setError(t.invalid);
                    return;
                  }
                  setChosen(ids =>
                    ids.includes(Number(fallbackLine))
                      ? ids
                      : [...ids, Number(fallbackLine)]
                  );
                  setFallbackLine('');
                }}
              >
                {t.addLine}
              </button>
              {chosen.map(id => (
                <label className='flex gap-2' key={id}>
                  <input
                    type='checkbox'
                    checked
                    onChange={() => toggleLine(id)}
                  />
                  {id} {existingIds.has(id) && t.existing}
                </label>
              ))}
            </>
          ) : (
            <p>{t.loading}</p>
          )}
        </details>
        <div className='flex flex-wrap gap-2'>
          <button
            className='rounded bg-primary-600 px-4 py-2 text-white disabled:opacity-50'
            disabled={
              busy ||
              existingLoading ||
              !positive(customer) ||
              Boolean(existingError)
            }
            onClick={applyChanges}
          >
            {t.apply}
          </button>
          <button
            className='rounded border px-4 py-2'
            disabled={busy || !positive(customer)}
            onClick={() => void clear()}
          >
            {t.clear}
          </button>
        </div>
      </section>
      {error && (
        <p role='alert' className='text-red-700'>
          {error}
        </p>
      )}
      {notice && <p role='status'>{notice}</p>}
      <ul aria-live='polite'>
        {results.map((r, i) => (
          <li key={i}>
            {r.customer_id}, {r.line_number_id}: {resultText(r.status)}
          </li>
        ))}
      </ul>
      <section className='space-y-4 rounded-lg border bg-white p-4 shadow-sm'>
        <div className='grid gap-3 md:grid-cols-3'>
          {customerPicker(
            filterCustomer,
            setFilterCustomer,
            filterCustomerSearch,
            setFilterCustomerSearch,
            `${t.customer} (${t.filter})`
          )}
          {lineFilterPicker}
          <label>
            {t.status}
            <select
              className='block w-full rounded border p-2'
              value={active}
              onChange={e => setActive(e.target.value)}
            >
              <option value=''>{t.all}</option>
              <option value='true'>{t.active}</option>
              <option value='false'>{t.inactive}</option>
            </select>
          </label>
        </div>
        <div className='flex gap-2'>
          <button
            className='rounded border p-2'
            onClick={() => {
              if (
                (filterCustomer && !positive(filterCustomer)) ||
                (filterLine && !positive(filterLine))
              ) {
                setError(t.invalid);
                return;
              }
              setPage(1);
              setSelectedRows([]);
              setFilters({
                customer: filterCustomer,
                line: filterLine,
                active,
              });
            }}
          >
            {t.filter}
          </button>
          <button className='rounded border p-2' onClick={() => void load()}>
            {t.refresh}
          </button>
          <button
            className='rounded border p-2'
            disabled={busy || !selectedRows.length}
            onClick={() =>
              removeRows(
                (data?.items || []).filter(item =>
                  selectedRows.includes(item.id)
                )
              )
            }
          >
            {t.removeSelected}
          </button>
        </div>
        {loading ? (
          <p role='status'>{t.loading}</p>
        ) : (
          data && (
            <>
              <div className='overflow-x-auto'>
                <table className='w-full text-start'>
                  <thead>
                    <tr>
                      <th>{t.selection}</th>
                      <th>{t.customer}</th>
                      <th>{t.line}</th>
                      <th>{t.status}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map(item => (
                      <tr key={item.id} className='border-t'>
                        <td>
                          <input
                            type='checkbox'
                            aria-label={`${t.selection} ${item.customer_id} ${item.line_number}`}
                            checked={selectedRows.includes(item.id)}
                            onChange={() =>
                              setSelectedRows(ids =>
                                ids.includes(item.id)
                                  ? ids.filter(id => id !== item.id)
                                  : [...ids, item.id]
                              )
                            }
                          />
                        </td>
                        <td>
                          {customers?.find(c => c.id === item.customer_id)
                            ? customerLabel(
                                customers.find(c => c.id === item.customer_id)!
                              )
                            : item.customer_id}
                        </td>
                        <td>
                          {item.line_number} ({item.line_number_id}) {item.name}
                        </td>
                        <td>
                          {item.is_active === true
                            ? t.active
                            : item.is_active === false
                              ? t.inactive
                              : t.unknown}
                        </td>
                        <td>
                          <button
                            className='rounded border p-2'
                            disabled={busy}
                            onClick={() => removeRows([item])}
                          >
                            {t.remove}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!data.items.length && <p>{t.empty}</p>}
              <div className='flex gap-3'>
                <button
                  disabled={page === 1}
                  onClick={() => {
                    setSelectedRows([]);
                    setPage(p => p - 1);
                  }}
                >
                  {t.previous}
                </button>
                <span>{page}</span>
                <button
                  disabled={!data.has_more}
                  onClick={() => {
                    setSelectedRows([]);
                    setPage(p => p + 1);
                  }}
                >
                  {t.next}
                </button>
              </div>
            </>
          )
        )}
      </section>
    </main>
  );
}
