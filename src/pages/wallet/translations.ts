export interface WalletTableTranslations {
  row: string;
  datetime: string;
  kind: string;
  depositMethod: string;
  amount: string;
  type: string;
  status: string;
  freeIncrease: string;
  creditIncrease: string;
  invoice: string;
  invoiceDownload: string;
  invoiceNotifyIssue: string;
  description: string;
  noTransactions: string;
  createdAt: string;
}

export interface WalletProformaTranslations {
  documentTitle: string;
  brandName: string;
  brandSubtitle: string;
  logoAlt: string;
  actionsLabel: string;
  downloadPdf: string;
  heroCopy: string;
  proformaNumber: string;
  issueDate: string;
  sellerInfo: string;
  sellerCompanyName: string;
  sellerNationalId: string;
  sellerRegistrationNumber: string;
  sellerAddress: string;
  sellerPostalCode: string;
  sellerPhone: string;
  buyerInfo: string;
  buyerCompanyName: string;
  buyerNationalId: string;
  buyerRegistrationNumber: string;
  buyerEconomicCode: string;
  buyerRepresentativeName: string;
  buyerPhone: string;
  buyerAddress: string;
  buyerPostalCode: string;
  buyerFullName: string;
  buyerNationalCode: string;
  buyerMobile: string;
  buyerEmail: string;
  serviceAndAmounts: string;
  serviceHeader: string;
  row: string;
  serviceDescription: string;
  quantity: string;
  netAmount: string;
  taxAmount: string;
  totalAmount: string;
  summaryTitle: string;
  payableAmount: string;
  paymentInfo: string;
  iban: string;
  bank: string;
  branch: string;
  defaultServiceDescription: string;
}

export interface WalletInvoicePreviewTranslations {
  documentTitle: string;
  invoiceNumber: string;
  date: string;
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
  sellerSignature: string;
  buyerSignature: string;
  currency: string;
  unavailable: string;
  print: string;
  openInvoice: string;
  close: string;
  loading: string;
  retry: string;
  forbidden: string;
  unavailableInvoice: string;
  loadFailed: string;
  blockedPopup: string;
}

export interface WalletTranslations {
  title: string;
  comingSoon: string;
  close: string;
  backToDashboard: string;
  currency: string;
  currentBalance: string;
  free: string;
  locked: string;
  reserved: string;
  credit: string;
  total: string;
  spendOnCampaigns: string;
  agencyShareWithTax: string;
  lastUpdated: string;
  chargeTitle: string;
  amountLabel: string;
  amountPlaceholder: string;
  errorInvalidNumber: string;
  errorMinAmount: string;
  errorMaxAmount: string;
  errorGatewayDepositOnly: string;
  errorDepositMaxAmount: string;
  errorMultipleOf: string;
  errorDepositMultipleOf: string;
  pay: string;
  payByDeposit: string;
  depositTitle: string;
  depositAmountLabel: string;
  depositTransferTotal: string;
  depositUploadLabel: string;
  depositSelectFile: string;
  depositSubmit: string;
  depositProforma: string;
  depositSectionHelp: string;
  depositTableTitle: string;
  depositColumnAmount: string;
  depositColumnStatus: string;
  depositColumnCreated: string;
  depositColumnFile: string;
  depositColumnDownload: string;
  depositColumnUpdate: string;
  depositColumnDelete: string;
  depositColumnProforma: string;
  depositColumnRejection: string;
  depositColumnNote: string;
  depositColumnLang: string;
  depositColumnPreview: string;
  depositRejectionReasons: Record<string, string>;
  depositConfirmTitle: string;
  depositConfirmBody: string;
  depositNote: string;
  depositDownloadFile: string;
  depositUpdateFile: string;
  depositDeleteFile: string;
  depositNoFile: string;
  depositNeedAmount: string;
  depositNeedFile: string;
  depositNeedReceiptForProforma: string;
  depositFileTooLarge: string;
  depositSizeHint: string;
  historyTitle: string;
  historyKindLabels: {
    chargeFree: string;
    chargeCredit: string;
    agencyShare: string;
    refund: string;
  };
  table: WalletTableTranslations;
  operationTypes: Record<string, string>;
  statuses: Record<string, string>;
  depositMethods: Record<string, string>;
  modalTitle: string;
  modalChargeAmount: string;
  modalTax: string;
  modalTotal: string;
  loading: string;
  invoiceDownloadError: string;
  invoiceNotifySuccess: string;
  invoiceErrors: {
    unauthorized: string;
    invalidTransactionUuid: string;
    transactionNotFound: string;
    forbidden: string;
    structuredForbidden: string;
    structuredUnavailable: string;
    rateLimited: string;
    alreadyAssigned: string;
    issueRequestFailed: string;
    downloadFailed: string;
  };
  invoicePreview: WalletInvoicePreviewTranslations;
  proforma: WalletProformaTranslations;
}

export const walletTranslations: Record<'en' | 'fa', WalletTranslations> = {
  en: {
    title: 'Wallet & Charge',
    comingSoon: 'Coming Soon',
    close: 'Close',
    backToDashboard: 'Back to Dashboard',
    currency: 'Toman',
    currentBalance: 'Current Balance',
    free: 'Free',
    locked: 'Locked',
    reserved: 'Reserved',
    credit: 'Credit',
    total: 'Total',
    spendOnCampaigns: 'Spend on Campaigns',
    agencyShareWithTax: 'Agency share (with tax)',
    lastUpdated: 'Last Updated',
    chargeTitle: 'Charge Wallet',
    amountLabel: 'Amount (Toman)',
    amountPlaceholder: 'Enter amount',
    errorInvalidNumber: 'Please enter a valid number',
    errorMinAmount: 'Amount must be at least {amount} Toman',
    errorMaxAmount: 'Amount must be at most {amount} Toman',
    errorGatewayDepositOnly:
      'Amounts above {amount} Toman can only be paid via deposit receipt',
    errorDepositMaxAmount: 'Deposit amount must be at most {amount} Toman',
    errorMultipleOf: 'Amount must be a multiple of {amount} Toman',
    errorDepositMultipleOf:
      'Deposit amount must be a multiple of {amount} Toman',
    pay: 'Pay (Gateway)',
    payByDeposit: 'Pay via Deposit Receipt',
    depositTitle: 'Pay With Deposit Receipt',
    depositAmountLabel: 'Amount (Toman)',
    depositTransferTotal: 'Total to transfer:',
    depositUploadLabel: 'Receipt file (JPG, PNG, PDF)',
    depositSelectFile: 'Choose file',
    depositSubmit: 'Submit',
    depositProforma: 'Download Proforma Invoice (PDF)',
    depositSectionHelp:
      'Enter the amount, upload your bank receipt, then submit for review.',
    depositTableTitle: 'Deposit Receipts',
    depositColumnAmount: 'Amount',
    depositColumnStatus: 'Status',
    depositColumnCreated: 'Created At',
    depositColumnFile: 'File',
    depositColumnDownload: 'Download receipt',
    depositColumnUpdate: 'Update',
    depositColumnDelete: 'Delete',
    depositColumnProforma: 'Proforma',
    depositColumnRejection: 'Note',
    depositColumnNote: 'Attached note',
    depositColumnLang: 'Lang',
    depositColumnPreview: 'Preview',
    depositRejectionReasons: {
      'Submitted by customer': 'Submitted by customer',
      'Rejected by admin': 'Rejected by admin',
      'Approved and credited': 'Approved and credited',
    },
    depositConfirmTitle: 'Submit deposit receipt?',
    depositConfirmBody:
      'We will send your receipt for manual review. Continue?',
    depositNote: 'Attached note (optional)',
    depositDownloadFile: 'Download file',
    depositUpdateFile: 'Update file',
    depositDeleteFile: 'Delete file',
    depositNoFile: '-',
    depositNeedAmount: 'Enter amount first',
    depositNeedFile: 'Please select a file',
    depositNeedReceiptForProforma: 'Submit a receipt first to get proforma.',
    depositFileTooLarge: 'File must be 5 MB or smaller.',
    depositSizeHint: 'Supported: JPG, PNG, PDF up to 5 MB.',
    historyTitle: 'Payment & Charge History',
    historyKindLabels: {
      chargeFree: 'Charge Free',
      chargeCredit: 'Charge Credit',
      agencyShare: 'Agency Share',
      refund: 'Refund',
    },
    table: {
      row: 'Row',
      datetime: 'Datetime',
      kind: 'Kind',
      depositMethod: 'Deposit Method',
      amount: 'Amount',
      type: 'Type',
      status: 'Status',
      freeIncrease: 'Free Increase',
      creditIncrease: 'Credit Increase',
      invoice: 'Invoice',
      invoiceDownload: 'Download invoice',
      invoiceNotifyIssue: 'Notify invoice issuer',
      description: 'Description',
      noTransactions: 'No transactions',
      createdAt: 'Created At',
    },
    operationTypes: {
      'Wallet Recharge': 'Wallet Recharge',
      'Wallet Withdrawal': 'Wallet Withdrawal',
      'Fund Freeze': 'Fund Freeze',
      'Fund Unfreeze': 'Fund Unfreeze',
      'Fund Lock': 'Fund Lock',
      'Fund Unlock': 'Fund Unlock',
      Refund: 'Refund',
      'Service Fee': 'Service Fee',
      'Balance Adjustment': 'Balance Adjustment',
      'Wallet Credit': 'Wallet Credit',
      'Wallet Debit': 'Wallet Debit',
      'Charge Agency Share with Tax': 'Charge Agency Share with Tax',
      'Discharge Agency Share with Tax': 'Discharge Agency Share with Tax',
    },
    statuses: {
      Pending: 'Pending',
      Approved: 'Approved',
      Rejected: 'Rejected',
      Completed: 'Completed',
      Failed: 'Failed',
      Cancelled: 'Cancelled',
      Reversed: 'Reversed',
    },
    depositMethods: {
      payment_gateway: 'Payment Gateway',
      deposit_receipt: 'Deposit Receipt',
      admin_charge: 'Admin Charge',
    },
    modalTitle: 'Payment Confirmation',
    modalChargeAmount: 'Charge Amount:',
    modalTax: 'Tax (10%):',
    modalTotal: 'Total to Pay:',
    loading: 'Loading...',
    invoiceDownloadError: 'Unable to generate invoice',
    invoiceNotifySuccess: 'Invoice issue request submitted',
    invoiceErrors: {
      unauthorized: 'Please log in again.',
      invalidTransactionUuid: 'Invalid transaction ID.',
      transactionNotFound: 'Transaction not found.',
      forbidden:
        'You are not allowed to request invoice issuance for this transaction.',
      structuredForbidden: 'You are not allowed to access this invoice.',
      structuredUnavailable: 'This invoice is unavailable.',
      rateLimited:
        'You have already submitted an invoice issue request in the last 24 hours. Please try again later.',
      alreadyAssigned: 'Invoice is already linked to this transaction.',
      issueRequestFailed: 'Failed to submit invoice issue request.',
      downloadFailed: 'Failed to download invoice file.',
    },
    invoicePreview: {
      documentTitle: 'Pro Forma Invoice',
      invoiceNumber: 'Invoice number',
      date: 'Date',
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
      sellerSignature: 'Seller signature and stamp',
      buyerSignature: 'Buyer signature and stamp',
      currency: 'Amounts in rial',
      unavailable: 'Unavailable',
      print: 'Print / save PDF',
      openInvoice: 'Open invoice',
      close: 'Close',
      loading: 'Loading invoice…',
      retry: 'Retry',
      forbidden: 'You are not allowed to view this invoice.',
      unavailableInvoice: 'This invoice is unavailable.',
      loadFailed: 'Could not load the invoice. Please try again.',
      blockedPopup: 'Please allow pop-ups to open the invoice.',
    },
    proforma: {
      documentTitle: 'Customer Proforma Invoice',
      brandName: 'Jazebeh',
      brandSubtitle: 'Service Proforma Invoice',
      logoAlt: 'Jazebeh logo',
      actionsLabel: 'Proforma actions',
      downloadPdf: 'Download PDF',
      heroCopy: 'Financial summary and buyer details for service delivery.',
      proformaNumber: 'Proforma Number',
      issueDate: 'Date',
      sellerInfo: 'Seller Information',
      sellerCompanyName: 'Company Name',
      sellerNationalId: 'National ID',
      sellerRegistrationNumber: 'Registration No.',
      sellerAddress: 'Address',
      sellerPostalCode: 'Postal Code',
      sellerPhone: 'Phone',
      buyerInfo: 'Buyer Information',
      buyerCompanyName: 'Company / Organization',
      buyerNationalId: 'National ID',
      buyerRegistrationNumber: 'Registration No.',
      buyerEconomicCode: 'Economic Code',
      buyerRepresentativeName: 'Representative',
      buyerPhone: 'Phone',
      buyerAddress: 'Address',
      buyerPostalCode: 'Postal Code',
      buyerFullName: 'Full Name',
      buyerNationalCode: 'National Code',
      buyerMobile: 'Mobile',
      buyerEmail: 'Email',
      serviceAndAmounts: 'Service Details and Amounts',
      serviceHeader: 'Goods / Services',
      row: 'Row',
      serviceDescription: 'Description',
      quantity: 'Quantity',
      netAmount: 'Net Amount',
      taxAmount: 'VAT',
      totalAmount: 'Total',
      summaryTitle: 'Financial Summary',
      payableAmount: 'Payable Amount',
      paymentInfo: 'Payment Information',
      iban: 'IBAN',
      bank: 'Bank',
      branch: 'Branch',
      defaultServiceDescription: 'Performance Marketing',
    },
  },
  fa: {
    title: 'مدیریت مالی',
    comingSoon: 'به زودی',
    close: 'بستن',
    backToDashboard: 'بازگشت به پیشخوان',
    currency: 'تومان',
    currentBalance: 'موجودی فعلی',
    free: 'موجودی در دسترس',
    locked: 'قفل‌شده',
    reserved: 'رزرو شده',
    credit: 'اعتبار هدیه',
    total: 'جمع کل',
    spendOnCampaigns: 'هزینه ارسال‌های گذشته',
    agencyShareWithTax: 'درآمد آژانس (با مالیات)',
    lastUpdated: 'آخرین بروزرسانی',
    chargeTitle: 'شارژ کیف پول',
    amountLabel: 'مبلغ (تومان)',
    amountPlaceholder: 'مبلغ را وارد کنید',
    errorInvalidNumber: 'لطفاً یک عدد معتبر وارد کنید',
    errorMinAmount: 'مبلغ باید حداقل {amount} تومان باشد',
    errorMaxAmount: 'مبلغ باید حداکثر {amount} تومان باشد',
    errorGatewayDepositOnly:
      'مبالغ بیشتر از {amount} تومان فقط از طریق فیش واریزی قابل پرداخت است',
    errorDepositMaxAmount: 'مبلغ پرداخت با فیش باید حداکثر {amount} تومان باشد',
    errorMultipleOf: 'مبلغ باید مضربی از {amount} تومان باشد',
    errorDepositMultipleOf:
      'مبلغ پرداخت با فیش باید مضربی از {amount} تومان باشد',
    pay: 'پرداخت از طریق درگاه پرداخت',
    payByDeposit: 'پرداخت از طریق فیش واریزی',
    depositTitle: 'پرداخت از طریق فیش واریزی',
    depositAmountLabel: 'مبلغ (تومان)',
    depositTransferTotal: 'مبلغ قابل واریز:',
    depositUploadLabel: 'فایل رسید (JPG, PNG, PDF)',
    depositSelectFile: 'بارگذاری فیش واریز',
    depositSubmit: 'ثبت',
    depositProforma: 'دانلود پیش‌فاکتور (PDF)',
    depositSectionHelp:
      'مبلغ را وارد کنید، فایل رسید را بارگذاری کنید و برای بررسی ارسال نمایید.',
    depositTableTitle: 'فیش‌های واریز',
    depositColumnAmount: 'مبلغ',
    depositColumnStatus: 'وضعیت',
    depositColumnCreated: 'تاریخ ثبت',
    depositColumnFile: 'فایل',
    depositColumnDownload: 'فیش',
    depositColumnUpdate: 'به‌روزرسانی',
    depositColumnDelete: 'حذف',
    depositColumnProforma: 'پیش‌فاکتور',
    depositColumnRejection: 'پیام ادمین',
    depositColumnNote: 'یادداشت',
    depositColumnLang: 'زبان',
    depositColumnPreview: 'پیش‌نمایش',
    depositRejectionReasons: {
      'Submitted by customer': 'در انتظار تایید',
      'Rejected by admin': 'رد شده',
      'Approved and credited': 'تایید شده',
    },
    depositConfirmTitle: 'فیش واریز ارسال شود؟',
    depositConfirmBody: 'فیش برای بررسی مالی ارسال می‌شود. ادامه می‌دهید؟',
    depositNote: 'یادداشت ضمیمه',
    depositDownloadFile: 'دانلود',
    depositUpdateFile: 'به‌روزرسانی فایل',
    depositDeleteFile: 'حذف فایل',
    depositNoFile: '-',
    depositNeedAmount: 'ابتدا مبلغ را وارد کنید',
    depositNeedFile: 'لطفاً فایل را انتخاب کنید',
    depositNeedReceiptForProforma:
      'برای دریافت پیش‌فاکتور ابتدا رسید ثبت کنید.',
    depositFileTooLarge: 'حجم فایل نباید بیش از ۵ مگابایت باشد.',
    depositSizeHint: 'فرمت‌های مجاز: JPG، PNG، PDF تا ۵ مگابایت.',
    historyTitle: 'تراکنش‌های مالی',
    historyKindLabels: {
      chargeFree: 'شارژ سامانه',
      chargeCredit: 'شارژ اعتبار هدیه',
      agencyShare: 'سهم از فروش',
      refund: 'استرداد وجه',
    },
    table: {
      row: 'ردیف',
      datetime: 'تاریخ و زمان',
      kind: 'نوع',
      depositMethod: 'نوع تراکنش',
      amount: 'مبلغ',
      type: 'نوع',
      status: 'وضعیت',
      freeIncrease: 'افزایش موجودی آزاد',
      creditIncrease: 'افزایش اعتبار',
      invoice: 'فاکتور',
      invoiceDownload: 'دانلود فاکتور',
      invoiceNotifyIssue: 'درخواست فاکتور',
      description: 'توضیحات',
      noTransactions: 'تراکنشی یافت نشد',
      createdAt: 'تاریخ ایجاد',
    },
    operationTypes: {
      'Wallet Recharge': 'شارژ کیف پول',
      'Wallet Withdrawal': 'برداشت از کیف پول',
      'Fund Freeze': 'مسدودسازی وجه',
      'Fund Unfreeze': 'آزادسازی وجه',
      'Fund Lock': 'قفل‌کردن وجه',
      'Fund Unlock': 'بازکردن قفل وجه',
      Refund: 'بازپرداخت',
      'Service Fee': 'کارمزد خدمات',
      'Balance Adjustment': 'تعدیل موجودی',
      'Wallet Credit': 'واریز به کیف پول',
      'Wallet Debit': 'برداشت از کیف پول',
      'Charge Agency Share with Tax': 'کسر سهم آژانس با مالیات',
      'Discharge Agency Share with Tax': 'واریز سهم آژانس با مالیات',
    },
    statuses: {
      Pending: 'در انتظار تایید',
      Approved: 'تایید شده',
      Rejected: 'رد شده',
      Completed: 'تکمیل‌شده',
      Failed: 'ناموفق',
      Cancelled: 'لغو شده',
      Reversed: 'معکوس شده',
    },
    depositMethods: {
      payment_gateway: 'درگاه پرداخت',
      deposit_receipt: 'فیش واریزی',
      admin_charge: 'شارژ ادمین',
    },
    modalTitle: 'تأیید پرداخت',
    modalChargeAmount: 'مبلغ شارژ:',
    modalTax: 'مالیات (۱۰٪):',
    modalTotal: 'مبلغ قابل پرداخت:',
    loading: 'در حال بارگذاری...',
    invoiceDownloadError: 'امکان دریافت فاکتور نیست',
    invoiceNotifySuccess: 'درخواست صدور فاکتور ثبت شد',
    invoiceErrors: {
      unauthorized: 'لطفاً دوباره وارد شوید.',
      invalidTransactionUuid: 'شناسه تراکنش نامعتبر است.',
      transactionNotFound: 'تراکنش پیدا نشد.',
      forbidden: 'اجازه ثبت درخواست صدور فاکتور برای این تراکنش را ندارید.',
      structuredForbidden: 'اجازه دسترسی به این فاکتور را ندارید.',
      structuredUnavailable: 'این فاکتور در دسترس نیست.',
      rateLimited:
        'در ۲۴ ساعت گذشته درخواست صدور فاکتور ثبت کرده‌اید. لطفاً بعداً دوباره تلاش کنید.',
      alreadyAssigned: 'فاکتور برای این تراکنش قبلاً ثبت شده است.',
      issueRequestFailed: 'ثبت درخواست صدور فاکتور ناموفق بود.',
      downloadFailed: 'دانلود فایل فاکتور ناموفق بود.',
    },
    invoicePreview: {
      documentTitle: 'پیش‌فاکتور فروش کالا و خدمات',
      invoiceNumber: 'شماره فاکتور',
      date: 'تاریخ',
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
      sellerSignature: 'مهر و امضای فروشنده',
      buyerSignature: 'مهر و امضای خریدار',
      currency: 'مبالغ به ریال',
      unavailable: 'در دسترس نیست',
      print: 'چاپ / ذخیره PDF',
      openInvoice: 'باز کردن فاکتور',
      close: 'بستن',
      loading: 'در حال بارگذاری فاکتور…',
      retry: 'تلاش دوباره',
      forbidden: 'اجازه مشاهده این فاکتور را ندارید.',
      unavailableInvoice: 'این فاکتور در دسترس نیست.',
      loadFailed: 'بارگذاری فاکتور انجام نشد. دوباره تلاش کنید.',
      blockedPopup: 'لطفاً باز شدن پنجره جدید را مجاز کنید.',
    },
    proforma: {
      documentTitle: 'پیش‌فاکتور مشتری',
      brandName: 'جاذبه',
      brandSubtitle: 'پیش‌فاکتور خدمات',
      logoAlt: 'لوگوی جاذبه',
      actionsLabel: 'عملیات پیش‌فاکتور',
      downloadPdf: 'دانلود PDF',
      heroCopy: 'خلاصه اطلاعات مالی و مشخصات خریدار برای ارائه خدمت',
      proformaNumber: 'شماره پیش‌فاکتور',
      issueDate: 'تاریخ',
      sellerInfo: 'اطلاعات فروشنده',
      sellerCompanyName: 'نام شرکت',
      sellerNationalId: 'شناسه ملی',
      sellerRegistrationNumber: 'شماره ثبت',
      sellerAddress: 'نشانی',
      sellerPostalCode: 'کد پستی',
      sellerPhone: 'تلفن ثابت',
      buyerInfo: 'اطلاعات خریدار',
      buyerCompanyName: 'نام شرکت / سازمان',
      buyerNationalId: 'شناسه ملی',
      buyerRegistrationNumber: 'شماره ثبت',
      buyerEconomicCode: 'کد اقتصادی',
      buyerRepresentativeName: 'نماینده',
      buyerPhone: 'شماره تماس',
      buyerAddress: 'نشانی',
      buyerPostalCode: 'کد پستی',
      buyerFullName: 'نام و نام خانوادگی',
      buyerNationalCode: 'کد ملی',
      buyerMobile: 'شماره موبایل',
      buyerEmail: 'ایمیل',
      serviceAndAmounts: 'شرح خدمات و مبالغ',
      serviceHeader: 'شرح کالا یا خدمات',
      row: 'ردیف',
      serviceDescription: 'شرح کالا یا خدمات',
      quantity: 'تعداد',
      netAmount: 'مبلغ خالص',
      taxAmount: 'مالیات بر ارزش افزوده',
      totalAmount: 'جمع کل',
      summaryTitle: 'جمع‌بندی مالی',
      payableAmount: 'مبلغ قابل پرداخت',
      paymentInfo: 'اطلاعات پرداخت',
      iban: 'شماره شبا',
      bank: 'بانک',
      branch: 'شعبه',
      defaultServiceDescription: 'بازاریابی عملکردی',
    },
  },
};

export type WalletLocale = keyof typeof walletTranslations;

export const getWalletCopy = (language: string): WalletTranslations =>
  walletTranslations[language as WalletLocale] || walletTranslations.en;

export type WalletCopy = WalletTranslations;

export const formatWalletAmountMessage = (
  template: string,
  amount: number,
  language: string
): string =>
  template.replace(
    '{amount}',
    amount.toLocaleString(language.toLowerCase() === 'fa' ? 'fa-IR' : 'en-US')
  );
