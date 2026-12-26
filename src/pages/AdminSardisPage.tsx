import React, { useMemo } from 'react';
import { translations } from '../locales/translations';
import { useLanguage } from '../hooks/useLanguage';

const AdminSardisPage: React.FC = () => {
  const { language, isRTL } = useLanguage();
  const t = useMemo(() => translations[language], [language]);

  const go = (path: string) => {
    window.history.pushState({}, '', path);
    window.dispatchEvent(new CustomEvent('navigation', { detail: { path } }));
  };

  return (
    <div className='min-w-0 p-4' dir={isRTL ? 'rtl' : 'ltr'}>
      <h1 className='mb-4 break-words text-2xl font-semibold'>
        {t.adminSardis?.title || 'Sardis (Admin)'}
      </h1>
      <p className='mb-6 break-words text-gray-600'>
        {t.adminSardis?.subtitle ||
          'Admin landing page. Use the menu to navigate to sections.'}
      </p>

      <div className='grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/line-assignments')}
        >
          {language === 'fa'
            ? 'تخصیص سرشماره به مشتریان'
            : 'Customer line assignments'}
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/line-numbers')}
        >
          <div className='break-words font-medium'>
            {t.adminLineNumbers?.managementTitle || 'Line Number Management'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.lineNumbers?.description ||
              'Create, manage, update and report line numbers'}
          </div>
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/segment-price-factors')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.segmentPriceFactors?.title ||
              'Segment Price Factors'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.segmentPriceFactors?.description ||
              'Manage Level 3 price factors'}
          </div>
        </button>
        <div className='min-w-0 cursor-not-allowed rounded border px-4 py-3 text-start opacity-60'>
          <div className='break-words font-medium'>Tags</div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.common?.comingSoon || 'Coming soon'}
          </div>
        </div>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/customers')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.customers?.title || 'Customer Management'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.customers?.description ||
              'Customers shares and performance report'}
          </div>
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/campaigns')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.campaigns?.title || 'Campaigns'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.campaigns?.description ||
              'Admin campaign management'}
          </div>
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/tickets')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.support?.title || 'Tickets & Support'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.support?.description ||
              'Manage and reply to customer tickets'}
          </div>
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/payments')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.payments?.title || 'Payments'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.payments?.description ||
              'Directly charge customer wallets'}
          </div>
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/short-links')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.shortLinks?.title || 'Short Link Management'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.shortLinks?.description ||
              'Upload CSV to create short links'}
          </div>
        </button>
        <button
          className='min-w-0 rounded border px-4 py-3 text-start hover:bg-gray-50'
          onClick={() => go('/satrap/sardis/platform-settings')}
        >
          <div className='break-words font-medium'>
            {t.adminSardis?.cards?.platformSettings?.title ||
              'Platform Settings'}
          </div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.adminSardis?.cards?.platformSettings?.description ||
              'Review and manage platform settings statuses'}
          </div>
        </button>
        <div className='min-w-0 cursor-not-allowed rounded border px-4 py-3 text-start opacity-60'>
          <div className='break-words font-medium'>Sent SMS</div>
          <div className='mt-1 break-words text-xs text-gray-500'>
            {t.common?.comingSoon || 'Coming soon'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminSardisPage;
