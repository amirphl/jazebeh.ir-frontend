import {
  ADMIN_CHARGE_MIN_AMOUNT,
  ADMIN_CHARGE_MAX_AMOUNT,
  ADMIN_CHARGE_INCREMENT,
} from './constants';

export interface AdminPaymentsCopy {
  title: string;
  subtitle: string;
  backToSardis: string;
  currency: string;
  form: {
    customerSearchLabel: string;
    customerSearchPlaceholder: string;
    customerLabel: string;
    customerPlaceholder: string;
    amountLabel: string;
    amountPlaceholder: string;
    adminNoteLabel: string;
    adminNotePlaceholder: string;
    submit: string;
    submitting: string;
  };
  info: {
    listLoaded: string;
    noCustomersFound: string;
    taxPreview: string;
    previewEmpty: string;
  };
  validation: {
    customerRequired: string;
    amountRequired: string;
    amountMustBeNumber: string;
    amountRange: string;
    adminNoteRequired: string;
    adminNoteLength: string;
  };
  errors: {
    listCustomersFailed: string;
    chargeFailed: string;
    idempotencyKeyReused: string;
    previewFailed: string;
    amountNotMultiple: string;
  };
  success: {
    chargeSuccess: string;
  };
  confirmation: {
    title: string;
    message: string;
    customer: string;
    baseAmount: string;
    taxAmount: string;
    totalAmount: string;
    confirm: string;
    cancel: string;
  };
  preview: {
    title: string;
    action: string;
    loading: string;
    customerId: string;
    agencyId: string;
    agencyDiscountId: string;
    discountRate: string;
    amount: string;
    tax: string;
    amountWithTax: string;
    freeIncrease: string;
    creditIncrease: string;
    agencyShareWithTax: string;
    systemShareWithTax: string;
  };
  result: {
    title: string;
    paymentRequestId: string;
    invoiceNumber: string;
    referenceNumber: string;
    customerId: string;
    adminId: string;
    amountWithTax: string;
  };
  receipts: {
    title: string;
    statusFilter: string;
    customerFilter: string;
    langFilter: string;
    refresh: string;
    table: {
      customerFullName: string;
      amount: string;
      status: string;
      lang: string;
      created: string;
      preview: string;
      download: string;
      approve: string;
      reject: string;
      reason: string;
      note: string;
    };
    errors: {
      listFailed: string;
      downloadFailed: string;
      updateFailed: string;
    };
    noData: string;
    success: {
      statusUpdated: string;
    };
    cancel: string;
    confirmApprove: string;
    confirmReject: string;
  };
  transactions: {
    title: string;
    refresh: string;
    applyFilters: string;
    customerFilter: string;
    customerNameFilter: string;
    startDate: string;
    endDate: string;
    pageSize: string;
    prevPage: string;
    nextPage: string;
    paginationLabel: string;
    table: {
      datetime: string;
      customerId: string;
      amount: string;
      customerInfo: string;
      status: string;
      operation: string;
      source: string;
      invoice: string;
      htmlInvoice: string;
      externalRef: string;
    };
    invoice: {
      openModal: string;
      alreadyAttached: string;
      attachTitle: string;
      attachPrompt: string;
      chooseFile: string;
      selectedFile: string;
      uploadAndAttach: string;
      attaching: string;
      cancel: string;
      view: string;
      delete: string;
      mutuallyExclusive: string;
      deleteTitle: string;
      deleteMessage: string;
      deleteFileMessage: string;
      deleteUnavailable: string;
      deleted: string;
      deleteFailed: string;
      associationConflict: string;
      structuredInvoiceExists: string;
      invalidAssociation: string;
      invalidTransaction: string;
      transactionNotFound: string;
      alreadyDetached: string;
    };
    htmlInvoice: {
      openModal: string;
      editorTitle: string;
      documentTitle: string;
      invoiceNumber: string;
      date: string;
      edit: string;
      invoiceNumberConflict: string;
      invalidInvoiceNumber: string;
      invalidInvoiceDate: string;
      invalidInvoice: string;
      immutableField: string;
      seller: string;
      buyer: string;
      name: string;
      nationalId: string;
      registrationNumber: string;
      postalCode: string;
      website: string;
      phone: string;
      address: string;
      row: string;
      code: string;
      description: string;
      unit: string;
      quantity: string;
      unitPrice: string;
      discount: string;
      total: string;
      final: string;
      charges: string;
      subtotal: string;
      tax: string;
      payable: string;
      payment: string;
      bankName: string;
      iban: string;
      accountNumber: string;
      accountName: string;
      invalidAmount: string;
      invalidQuantity: string;
      lookupLoading: string;
      lookupFailed: string;
      assetsLoading: string;
      assetsFailed: string;
      savedInvoice: string;
      deleting: string;
      deleteHtmlTitle: string;
      deleteHtmlMessage: string;
      createFailed: string;
      deleteFailed: string;
      invoiceConflict: string;
      created: string;
      deleted: string;
      sellerSignature: string;
      buyerSignature: string;
      previewUnavailable: string;
      currency: string;
      addItem: string;
      removeItem: string;
      unavailable: string;
      submit: string;
      submitting: string;
      update: string;
      updating: string;
      updated: string;
      close: string;
      manualOverride: string;
      useCalculated: string;
    };
    customerInfo: {
      openModal: string;
      modalTitle: string;
      transactionAmount: string;
      customerId: string;
      fullName: string;
      representativeFirstName: string;
      representativeLastName: string;
      representativeMobile: string;
      email: string;
      companyName: string;
      companyPhone: string;
      companyAddress: string;
      postalCode: string;
      nationalId: string;
      accountType: string;
      missingValue: string;
      close: string;
    };
    errors: {
      listFailed: string;
      noData: string;
      invalidPage: string;
      invalidPageSize: string;
      invalidStartDate: string;
      invalidEndDate: string;
      startDateAfterEndDate: string;
      uploadFailed: string;
      addInvoiceFailed: string;
      transactionNotFound: string;
      paymentRequestNotFound: string;
      invoiceUuidRequired: string;
      invoiceUuidInvalid: string;
      invoiceUuidMismatch: string;
      unauthorized: string;
      network: string;
      fileRequired: string;
      fileViewFailed: string;
    };
    success: {
      invoiceAttached: string;
    };
  };
}

const en: AdminPaymentsCopy = {
  title: 'Admin Payments',
  subtitle: 'Directly charge a customer wallet without gateway redirect.',
  backToSardis: 'Back to Sardis',
  currency: 'Toman',
  form: {
    customerSearchLabel: 'Search customer',
    customerSearchPlaceholder:
      'Search by first name, last name, or company name',
    customerLabel: 'Customer',
    customerPlaceholder: 'Select a customer',
    amountLabel: 'Amount Before Tax',
    amountPlaceholder: `Enter amount (${ADMIN_CHARGE_MIN_AMOUNT} - ${ADMIN_CHARGE_MAX_AMOUNT})`,
    adminNoteLabel: 'Admin Note',
    adminNotePlaceholder:
      'Enter the admin note (required, up to 1000 characters)',
    submit: 'Charge Wallet',
    submitting: 'Charging...',
  },
  info: {
    listLoaded: 'Customer list loaded.',
    noCustomersFound: 'No customers found for this search.',
    taxPreview: 'Tax: {{tax}} | Total with tax: {{total}}',
    previewEmpty: 'Run preview to see free balance, credit, and share changes.',
  },
  validation: {
    customerRequired: 'Please select a customer.',
    amountRequired: 'Amount is required.',
    amountMustBeNumber: 'Amount must be a number.',
    amountRange: `Amount must be between ${ADMIN_CHARGE_MIN_AMOUNT} and ${ADMIN_CHARGE_MAX_AMOUNT}.`,
    adminNoteRequired: 'Admin note is required.',
    adminNoteLength: 'Admin note must be at most 1000 characters.',
  },
  errors: {
    listCustomersFailed: 'Failed to retrieve customers list.',
    chargeFailed: 'Wallet charging by admin failed.',
    idempotencyKeyReused:
      'This request key has already been used for a different charge. Refresh the page to generate a new key before making another deposit.',
    previewFailed: 'Wallet charge impact preview failed.',
    amountNotMultiple: `Amount before tax must be a multiple of ${ADMIN_CHARGE_INCREMENT.toLocaleString('en-US')} Toman.`,
  },
  success: {
    chargeSuccess: 'Wallet charged successfully by admin.',
  },
  confirmation: {
    title: 'Confirm Wallet Charge',
    message:
      'Review the amount before continuing. The final charged amount includes 10% tax.',
    customer: 'Customer',
    baseAmount: 'Base Amount',
    taxAmount: 'Tax (10%)',
    totalAmount: 'Amount with Tax',
    confirm: 'Confirm Charge',
    cancel: 'Cancel',
  },
  preview: {
    title: 'Wallet Charge Impact Preview',
    action: 'Preview Impact',
    loading: 'Previewing...',
    customerId: 'Customer ID',
    agencyId: 'Agency ID',
    agencyDiscountId: 'Agency Discount ID',
    discountRate: 'Discount Rate',
    amount: 'Amount',
    tax: 'Tax',
    amountWithTax: 'Amount with Tax',
    freeIncrease: 'Free Increase',
    creditIncrease: 'Credit Increase',
    agencyShareWithTax: 'Agency Share With Tax',
    systemShareWithTax: 'System Share With Tax',
  },
  result: {
    title: 'Latest Charge Result',
    paymentRequestId: 'Payment Request ID',
    invoiceNumber: 'Invoice Number',
    referenceNumber: 'Reference Number',
    customerId: 'Customer ID',
    adminId: 'Admin ID',
    amountWithTax: 'Amount with Tax',
  },
  receipts: {
    title: 'Deposit Receipts',
    statusFilter: 'Status',
    customerFilter: 'Customer Name',
    langFilter: 'Language',
    refresh: 'Refresh',
    table: {
      customerFullName: 'Customer Name',
      amount: 'Amount (Pre-tax)',
      status: 'Status',
      lang: 'Lang',
      created: 'Created',
      preview: 'Preview',
      download: 'Download',
      approve: 'Approve',
      reject: 'Reject',
      reason: 'Reason (optional)',
      note: 'Attached note',
    },
    errors: {
      listFailed: 'Failed to load deposit receipts.',
      downloadFailed: 'Failed to download receipt file.',
      updateFailed: 'Failed to update receipt status.',
    },
    noData: 'No deposit receipts found.',
    success: {
      statusUpdated: 'Receipt status updated.',
    },
    cancel: 'Close',
    confirmApprove: 'Approve this receipt?',
    confirmReject: 'Reject this receipt?',
  },
  transactions: {
    title: 'Transactions',
    refresh: 'Refresh',
    applyFilters: 'Apply Filters',
    customerFilter: 'Customer ID',
    customerNameFilter: 'Customer Name',
    startDate: 'Start Date',
    endDate: 'End Date',
    pageSize: 'Page Size',
    prevPage: 'Previous',
    nextPage: 'Next',
    paginationLabel: 'Page {{current}} of {{total}}',
    table: {
      datetime: 'Date/Time',
      customerId: 'Customer Name',
      amount: 'Amount (Pre-tax)',
      customerInfo: 'Customer Info',
      status: 'Status',
      operation: 'Operation',
      source: 'Source',
      invoice: 'Invoice Attachment',
      htmlInvoice: 'HTML Invoice',
      externalRef: 'External Ref',
    },
    invoice: {
      openModal: 'Attach',
      alreadyAttached: 'Attached',
      attachTitle: 'Attach Invoice',
      attachPrompt: 'Upload an invoice and attach it to this transaction?',
      chooseFile: 'Choose file',
      selectedFile: 'Selected file',
      uploadAndAttach: 'Upload & Attach',
      attaching: 'Attaching...',
      cancel: 'Cancel',
      view: 'View invoice file',
      delete: 'Delete invoice',
      mutuallyExclusive: 'Another invoice is already saved',
      deleteTitle: 'Delete saved invoice?',
      deleteMessage:
        'The backend deletion operation is not available yet. The saved invoice remains unchanged.',
      deleteFileMessage:
        'Remove the uploaded invoice currently attached to this transaction?',
      deleteUnavailable: 'Deletion unavailable',
      deleted: 'Uploaded invoice removed.',
      deleteFailed:
        'Could not remove the uploaded invoice. The transaction was refreshed.',
      associationConflict:
        'Invoice association conflict. Removal and replacement are unavailable.',
      structuredInvoiceExists:
        'A structured invoice is associated with this transaction. The list was refreshed.',
      invalidAssociation:
        'The stored file association is invalid. The list was refreshed.',
      invalidTransaction: 'The transaction UUID is invalid.',
      transactionNotFound:
        'The transaction was not found. The list was refreshed.',
      alreadyDetached: 'This transaction has no attached invoice.',
    },
    htmlInvoice: {
      openModal: 'Create HTML invoice',
      editorTitle: 'HTML Invoice',
      documentTitle: 'Invoice',
      invoiceNumber: 'Invoice number',
      date: 'Date',
      edit: 'Edit invoice number and date',
      invoiceNumberConflict: 'Invoice number is already in use.',
      invalidInvoiceNumber:
        'Enter a positive whole invoice number within the signed 64-bit range.',
      invalidInvoiceDate: 'Enter a date in YYYY-MM-DD format.',
      invalidInvoice: 'Check the invoice number and date and try again.',
      immutableField: 'The transaction association cannot be changed.',
      seller: 'Seller details',
      buyer: 'Buyer details',
      name: 'Person / company',
      nationalId: 'National ID',
      registrationNumber: 'Registration number',
      postalCode: 'Postal code',
      website: 'Website',
      phone: 'Phone',
      address: 'Address',
      row: 'No.',
      code: 'Service code',
      description: 'Goods / service',
      unit: 'Unit',
      quantity: 'Quantity',
      unitPrice: 'Unit price',
      discount: 'Discount',
      total: 'Total',
      final: 'Final amount',
      charges: 'Other charges',
      subtotal: 'Services subtotal',
      tax: 'Tax and duties',
      payable: 'Amount payable',
      payment: 'Payment details',
      bankName: 'Bank',
      iban: 'IBAN',
      accountNumber: 'Account number',
      accountName: 'Account name',
      invalidAmount:
        'Enter a rial amount divisible by 10 within the supported range.',
      invalidQuantity: 'Enter a valid decimal quantity.',
      lookupLoading: 'Checking saved invoice…',
      lookupFailed:
        'Could not verify the saved invoice. Refresh and try again.',
      assetsLoading: 'Loading the invoice logo and stamp…',
      assetsFailed: 'Could not load the invoice logo and stamp.',
      savedInvoice: 'View saved HTML invoice',
      deleting: 'Deleting…',
      deleteHtmlTitle: 'Delete saved HTML invoice?',
      deleteHtmlMessage:
        'The saved HTML invoice will be removed from this transaction.',
      createFailed: 'Could not save the HTML invoice.',
      deleteFailed: 'Could not delete the HTML invoice.',
      invoiceConflict:
        'Another invoice was saved for this transaction. Your draft is preserved, and saving is paused.',
      created: 'HTML invoice saved.',
      deleted: 'HTML invoice deleted.',
      sellerSignature: 'Seller signature and stamp',
      buyerSignature: 'Buyer signature and stamp',
      previewUnavailable:
        'Amounts are calculated from the entered values. The invoice number is assigned when saved.',
      currency: 'Amounts in rial',
      addItem: 'Add line item',
      removeItem: 'Remove',
      unavailable: 'Unavailable',
      submit: 'Submit HTML invoice',
      submitting: 'Saving…',
      update: 'Update invoice details',
      updating: 'Updating…',
      updated: 'Invoice details updated.',
      close: 'Close',
      manualOverride: 'Manual override',
      useCalculated: 'Use calculated value',
    },
    customerInfo: {
      openModal: 'View customer details',
      modalTitle: 'Customer Details',
      transactionAmount: 'Transaction Amount',
      customerId: 'Customer ID',
      fullName: 'Full Name',
      representativeFirstName: 'Representative First Name',
      representativeLastName: 'Representative Last Name',
      representativeMobile: 'Representative Mobile',
      email: 'Email',
      companyName: 'Company Name',
      companyPhone: 'Company Phone',
      companyAddress: 'Company Address',
      postalCode: 'Postal Code',
      nationalId: 'National ID',
      accountType: 'Account Type',
      missingValue: '-',
      close: 'Close',
    },
    errors: {
      listFailed: 'Failed to load transactions.',
      noData: 'No transactions found.',
      invalidPage: 'Invalid page.',
      invalidPageSize: 'Invalid page size.',
      invalidStartDate: 'Invalid start date format.',
      invalidEndDate: 'Invalid end date format.',
      startDateAfterEndDate: 'Start date must be before end date.',
      uploadFailed: 'Failed to upload invoice file.',
      addInvoiceFailed: 'Failed to attach invoice to transaction.',
      transactionNotFound: 'Transaction not found.',
      paymentRequestNotFound: 'Payment request not found.',
      invoiceUuidRequired: 'Invoice UUID is required.',
      invoiceUuidInvalid: 'Invoice UUID is invalid.',
      invoiceUuidMismatch:
        'Invoice conflicts with existing transaction metadata.',
      unauthorized: 'Unauthorized request.',
      network: 'Network error occurred.',
      fileRequired: 'Please select an invoice file.',
      fileViewFailed: 'Failed to view invoice file.',
    },
    success: {
      invoiceAttached: 'Invoice attached successfully.',
    },
  },
};

const fa: AdminPaymentsCopy = {
  title: 'شارژ توسط ادمین',
  subtitle: 'شارژ مستقیم کیف پول مشتری بدون هدایت به درگاه پرداخت.',
  backToSardis: 'بازگشت به ساردیس',
  currency: 'تومن',
  form: {
    customerSearchLabel: 'جستجوی مشتری',
    customerSearchPlaceholder: 'جستجو بر اساس نام، نام خانوادگی یا نام شرکت',
    customerLabel: 'مشتری',
    customerPlaceholder: 'یک مشتری انتخاب کنید',
    amountLabel: 'مبلغ قبل از مالیات (تومان)',
    amountPlaceholder: `مبلغ را وارد کنید (${ADMIN_CHARGE_MIN_AMOUNT} تا ${ADMIN_CHARGE_MAX_AMOUNT})`,
    adminNoteLabel: 'یادداشت ادمین',
    adminNotePlaceholder:
      'یادداشت ادمین را وارد کنید (الزامی، حداکثر ۱۰۰۰ کاراکتر)',
    submit: 'شارژ کیف پول',
    submitting: 'در حال شارژ...',
  },
  info: {
    listLoaded: 'لیست مشتریان دریافت شد.',
    noCustomersFound: 'مشتری‌ای با این جستجو پیدا نشد.',
    taxPreview: 'مالیات: {{tax}} | مبلغ با مالیات: {{total}}',
    previewEmpty:
      'برای مشاهده تغییرات موجودی آزاد، کردیت و سهم‌ها پیش‌نمایش را اجرا کنید.',
  },
  validation: {
    customerRequired: 'لطفا یک مشتری انتخاب کنید.',
    amountRequired: 'مبلغ الزامی است.',
    amountMustBeNumber: 'مبلغ باید عدد باشد.',
    amountRange: `مبلغ باید بین ${ADMIN_CHARGE_MIN_AMOUNT} و ${ADMIN_CHARGE_MAX_AMOUNT} باشد.`,
    adminNoteRequired: 'یادداشت ادمین الزامی است.',
    adminNoteLength: 'یادداشت ادمین باید حداکثر ۱۰۰۰ کاراکتر باشد.',
  },
  errors: {
    listCustomersFailed: 'دریافت لیست مشتریان ناموفق بود.',
    chargeFailed: 'شارژ کیف پول توسط ادمین ناموفق بود.',
    idempotencyKeyReused:
      'این شناسهٔ درخواست قبلاً برای شارژ دیگری استفاده شده است. برای ایجاد شناسهٔ جدید و انجام شارژ دیگری، صفحه را تازه‌سازی کنید.',
    previewFailed: 'پیش‌نمایش اثر شارژ کیف پول ناموفق بود.',
    amountNotMultiple: `مبلغ قبل از مالیات باید مضربی از ${ADMIN_CHARGE_INCREMENT.toLocaleString('fa-IR')} تومان باشد.`,
  },
  success: {
    chargeSuccess: 'کیف پول با موفقیت توسط ادمین شارژ شد.',
  },
  confirmation: {
    title: 'تأیید شارژ کیف پول',
    message:
      'قبل از ادامه مبلغ را بررسی کنید. مبلغ نهایی شامل ۱۰٪ مالیات خواهد بود.',
    customer: 'مشتری',
    baseAmount: 'مبلغ پایه',
    taxAmount: 'مالیات (۱۰٪)',
    totalAmount: 'مبلغ با مالیات',
    confirm: 'تأیید شارژ',
    cancel: 'انصراف',
  },
  preview: {
    title: 'پیش‌نمایش اثر شارژ کیف پول',
    action: 'پیش‌نمایش',
    loading: 'در حال پیش‌نمایش...',
    customerId: 'شناسه مشتری',
    agencyId: 'شناسه آژانس',
    agencyDiscountId: 'شناسه تخفیف آژانس',
    discountRate: 'نرخ تخفیف',
    amount: 'مبلغ',
    tax: 'مالیات',
    amountWithTax: 'مبلغ با مالیات',
    freeIncrease: 'افزایش موجودی آزاد',
    creditIncrease: 'افزایش کردیت',
    agencyShareWithTax: 'سهم آژانس با مالیات',
    systemShareWithTax: 'سهم سیستم با مالیات',
  },
  result: {
    title: 'نتیجه آخرین شارژ',
    paymentRequestId: 'شناسه درخواست پرداخت',
    invoiceNumber: 'شماره فاکتور',
    referenceNumber: 'شماره مرجع',
    customerId: 'شناسه مشتری',
    adminId: 'شناسه ادمین',
    amountWithTax: 'مبلغ با مالیات (تومان)',
  },
  receipts: {
    title: 'فیش‌های واریز',
    statusFilter: 'وضعیت',
    customerFilter: 'نام مشتری',
    langFilter: 'زبان',
    refresh: 'بروزرسانی',
    table: {
      customerFullName: 'نام مشتری',
      amount: 'مبلغ (قبل از مالیات)',
      status: 'وضعیت',
      lang: 'زبان',
      created: 'تاریخ ثبت',
      preview: 'پیش‌نمایش',
      download: 'دانلود',
      approve: 'تأیید',
      reject: 'رد',
      reason: 'دلیل (اختیاری)',
      note: 'یادداشت ضمیمه',
    },
    errors: {
      listFailed: 'دریافت لیست رسیدها ناموفق بود.',
      downloadFailed: 'دانلود فایل رسید ناموفق بود.',
      updateFailed: 'به‌روزرسانی وضعیت رسید ناموفق بود.',
    },
    noData: 'رسید واریزی یافت نشد.',
    success: {
      statusUpdated: 'وضعیت رسید به‌روزرسانی شد.',
    },
    cancel: 'بستن',
    confirmApprove: 'این رسید تأیید شود؟',
    confirmReject: 'این رسید رد شود؟',
  },
  transactions: {
    title: 'تراکنش‌ها',
    refresh: 'بروزرسانی',
    applyFilters: 'اعمال فیلتر',
    customerFilter: 'شناسه مشتری',
    customerNameFilter: 'نام مشتری',
    startDate: 'از تاریخ',
    endDate: 'تا تاریخ',
    pageSize: 'اندازه صفحه',
    prevPage: 'قبلی',
    nextPage: 'بعدی',
    paginationLabel: 'صفحه {{current}} از {{total}}',
    table: {
      datetime: 'تاریخ/زمان',
      customerId: 'نام مشتری',
      amount: 'مبلغ (قبل از مالیات)',
      customerInfo: 'اطلاعات مشتری',
      status: 'وضعیت',
      operation: 'عملیات',
      source: 'منبع',
      invoice: 'فاکتور فایل',
      htmlInvoice: 'فاکتور HTML',
      externalRef: 'مرجع خارجی',
    },
    invoice: {
      openModal: 'ضمیمه کردن',
      alreadyAttached: 'متصل شده',
      attachTitle: 'ضمیمه‌کردن فاکتور',
      attachPrompt: 'فایل فاکتور بارگذاری و به این تراکنش ضمیمه شود؟',
      chooseFile: 'انتخاب فایل',
      selectedFile: 'فایل انتخاب شده',
      uploadAndAttach: 'بارگذاری و ضمیمه شود',
      attaching: 'در حال ضمیمه کردن...',
      cancel: 'انصراف',
      view: 'مشاهده فایل فاکتور',
      delete: 'حذف فاکتور',
      mutuallyExclusive: 'فاکتور دیگری قبلاً ذخیره شده است',
      deleteTitle: 'فاکتور ذخیره‌شده حذف شود؟',
      deleteMessage:
        'عملیات حذف در API مدیریت هنوز در دسترس نیست و فاکتور ذخیره‌شده بدون تغییر باقی می‌ماند.',
      deleteFileMessage:
        'فاکتور بارگذاری‌شده‌ای که اکنون به این تراکنش متصل است جدا شود؟',
      deleteUnavailable: 'حذف در دسترس نیست',
      deleted: 'فایل فاکتور حذف شد.',
      deleteFailed: 'حذف فایل فاکتور انجام نشد. تراکنش به‌روزرسانی شد.',
      associationConflict:
        'تعارض در اتصال فاکتور. حذف و جایگزینی در دسترس نیست.',
      structuredInvoiceExists:
        'برای این تراکنش فاکتور ساختاریافته ثبت شده است. فهرست به‌روزرسانی شد.',
      invalidAssociation:
        'اتصال فایل ذخیره‌شده نامعتبر است. فهرست به‌روزرسانی شد.',
      invalidTransaction: 'شناسه تراکنش نامعتبر است.',
      transactionNotFound: 'تراکنش پیدا نشد. فهرست به‌روزرسانی شد.',
      alreadyDetached: 'فاکتوری به این تراکنش متصل نیست.',
    },
    htmlInvoice: {
      openModal: 'ایجاد فاکتور HTML',
      editorTitle: 'فاکتور HTML',
      documentTitle: 'صورتحساب فروش کالا و خدمات',
      invoiceNumber: 'شماره فاکتور',
      date: 'تاریخ',
      edit: 'ویرایش شماره و تاریخ فاکتور',
      invoiceNumberConflict: 'این شماره فاکتور قبلاً استفاده شده است.',
      invalidInvoiceNumber:
        'شماره فاکتور باید عدد صحیح مثبت در محدوده عدد صحیح ۶۴ بیتی باشد.',
      invalidInvoiceDate: 'تاریخ را با قالب YYYY-MM-DD وارد کنید.',
      invalidInvoice: 'شماره فاکتور و تاریخ را بررسی و دوباره تلاش کنید.',
      immutableField: 'اتصال فاکتور به تراکنش قابل تغییر نیست.',
      seller: 'مشخصات فروشنده',
      buyer: 'مشخصات خریدار',
      name: 'نام شخص / شرکت',
      nationalId: 'شناسه ملی / کد ملی',
      registrationNumber: 'شماره ثبت',
      postalCode: 'کد پستی',
      website: 'وب‌سایت',
      phone: 'تلفن',
      address: 'نشانی',
      row: 'ردیف',
      code: 'کد خدمت',
      description: 'شرح کالا / خدمت',
      unit: 'واحد',
      quantity: 'تعداد',
      unitPrice: 'مبلغ واحد',
      discount: 'تخفیف',
      total: 'مبلغ کل',
      final: 'مبلغ نهایی',
      charges: 'سایر هزینه‌ها',
      subtotal: 'جمع مبلغ خدمات',
      tax: 'مالیات و عوارض',
      payable: 'مبلغ قابل پرداخت',
      payment: 'اطلاعات پرداخت',
      bankName: 'بانک',
      iban: 'شماره شبا',
      accountNumber: 'شماره حساب',
      accountName: 'به نام',
      invalidAmount: 'مبلغ ریالی مضرب ۱۰ و در محدوده پشتیبانی‌شده وارد کنید.',
      invalidQuantity: 'تعداد اعشاری معتبر وارد کنید.',
      lookupLoading: 'در حال بررسی فاکتور ذخیره‌شده…',
      lookupFailed: 'بررسی فاکتور ذخیره‌شده انجام نشد. دوباره تلاش کنید.',
      assetsLoading: 'در حال دریافت نشان و مهر فاکتور…',
      assetsFailed: 'دریافت نشان و مهر فاکتور انجام نشد.',
      savedInvoice: 'مشاهده فاکتور HTML ذخیره‌شده',
      deleting: 'در حال حذف…',
      deleteHtmlTitle: 'فاکتور HTML ذخیره‌شده حذف شود؟',
      deleteHtmlMessage: 'فاکتور HTML ذخیره‌شده از این تراکنش حذف می‌شود.',
      createFailed: 'ذخیره فاکتور HTML انجام نشد.',
      deleteFailed: 'حذف فاکتور HTML انجام نشد.',
      invoiceConflict:
        'فاکتور دیگری برای این تراکنش ذخیره شده است. پیش‌نویس شما حفظ شد و ذخیره‌سازی متوقف است.',
      created: 'فاکتور HTML ذخیره شد.',
      deleted: 'فاکتور HTML حذف شد.',
      sellerSignature: 'مهر و امضای فروشنده',
      buyerSignature: 'مهر و امضای خریدار',
      previewUnavailable:
        'مبالغ بر اساس داده‌های واردشده محاسبه می‌شوند. شماره فاکتور هنگام ذخیره اختصاص می‌یابد.',
      currency: 'مبالغ به ریال',
      addItem: 'افزودن ردیف',
      removeItem: 'حذف',
      unavailable: 'در دسترس نیست',
      submit: 'ثبت فاکتور HTML',
      submitting: 'در حال ذخیره…',
      update: 'به‌روزرسانی مشخصات فاکتور',
      updating: 'در حال به‌روزرسانی…',
      updated: 'مشخصات فاکتور به‌روزرسانی شد.',
      close: 'بستن',
      manualOverride: 'ورود دستی',
      useCalculated: 'استفاده از مبلغ محاسبه‌شده',
    },
    customerInfo: {
      openModal: 'مشاهده اطلاعات مشتری',
      modalTitle: 'جزئیات مشتری',
      transactionAmount: 'مبلغ تراکنش',
      customerId: 'شناسه مشتری',
      fullName: 'نام کامل',
      representativeFirstName: 'نام نماینده',
      representativeLastName: 'نام خانوادگی نماینده',
      representativeMobile: 'موبایل نماینده',
      email: 'ایمیل',
      companyName: 'نام شرکت',
      companyPhone: 'تلفن شرکت',
      companyAddress: 'آدرس شرکت',
      postalCode: 'کد پستی',
      nationalId: 'شناسه ملی',
      accountType: 'نوع حساب',
      missingValue: '-',
      close: 'بستن',
    },
    errors: {
      listFailed: 'دریافت لیست تراکنش‌ها ناموفق بود.',
      noData: 'تراکنشی یافت نشد.',
      invalidPage: 'شماره صفحه نامعتبر است.',
      invalidPageSize: 'اندازه صفحه نامعتبر است.',
      invalidStartDate: 'فرمت تاریخ شروع نامعتبر است.',
      invalidEndDate: 'فرمت تاریخ پایان نامعتبر است.',
      startDateAfterEndDate: 'تاریخ شروع باید قبل از تاریخ پایان باشد.',
      uploadFailed: 'بارگذاری فایل فاکتور ناموفق بود.',
      addInvoiceFailed: 'ضمیمه کردن فاکتور به تراکنش ناموفق بود.',
      transactionNotFound: 'تراکنش پیدا نشد.',
      paymentRequestNotFound: 'درخواست پرداخت پیدا نشد.',
      invoiceUuidRequired: 'شناسه فاکتور الزامی است.',
      invoiceUuidInvalid: 'شناسه فاکتور نامعتبر است.',
      invoiceUuidMismatch: 'شناسه فاکتور با متادیتای موجود تراکنش مغایرت دارد.',
      unauthorized: 'دسترسی غیرمجاز.',
      network: 'خطای شبکه رخ داد.',
      fileRequired: 'لطفا فایل فاکتور را انتخاب کنید.',
      fileViewFailed: 'مشاهده فایل فاکتور ناموفق بود.',
    },
    success: {
      invoiceAttached: 'فاکتور با موفقیت متصل شد.',
    },
  },
};

export const adminPaymentsTranslations: Record<'en' | 'fa', AdminPaymentsCopy> =
  {
    en,
    fa,
  };
