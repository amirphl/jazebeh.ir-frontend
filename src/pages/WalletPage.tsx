import React, { useMemo, useState } from 'react';
import apiService from '../services/api';
import { useLanguage } from '../hooks/useLanguage';
import { useAuth } from '../hooks/useAuth';
import WalletHeader from './wallet/components/WalletHeader';
import BalanceSummary from './wallet/components/BalanceSummary';
import ChargeForm from './wallet/components/ChargeForm';
import HistoryTable from './wallet/components/HistoryTable';
import PaymentSummaryModal from './wallet/components/PaymentSummaryModal';
import { useWalletBalance } from './wallet/hooks/useWalletBalance';
import { useWalletHistory } from './wallet/hooks/useWalletHistory';
import { formatWalletDatetime, recommendedAmounts } from './wallet/utils';
import {
  WalletCopy,
  formatWalletAmountMessage,
  getWalletCopy,
} from './wallet/translations';
import {
  MIN_GATEWAY_CHARGE,
  MIN_DEPOSIT_CHARGE,
  MAX_WALLET_CHARGE,
  WALLET_CHARGE_STEP,
  DEPOSIT_CHARGE_STEP,
} from './wallet/constants';
import DepositReceiptSection from './wallet/components/DepositReceiptSection';
import { X } from 'lucide-react';

type WalletError =
  | {
      kind:
        'invalidNumber' | 'maximum' | 'minimum' | 'increment' | 'missingAmount';
    }
  | { kind: 'external'; message: string };

const WalletPage: React.FC = () => {
  const { language } = useLanguage();
  const { accessToken, user } = useAuth();
  const isMarketingAgency = user?.account_type === 'marketing_agency';
  const walletCopy: WalletCopy = useMemo(
    () => getWalletCopy(language),
    [language]
  );
  const currencyLabel = walletCopy.currency;

  const {
    balances,
    loading: loadingBalance,
    error: balanceError,
  } = useWalletBalance(accessToken);
  const {
    items: historyItems,
    page: historyPage,
    hasNext: historyHasNext,
    loading: loadingHistory,
    error: historyError,
    goNext: nextHistory,
    goPrev: prevHistory,
    refresh: refreshHistory,
  } = useWalletHistory(accessToken);
  const [chargeAmount, setChargeAmount] = useState<number | ''>('');
  const [chargeInput, setChargeInput] = useState('');
  const [errorState, setError] = useState<WalletError | null>(null);
  const error = (() => {
    switch (errorState?.kind) {
      case 'invalidNumber':
        return walletCopy.errorInvalidNumber;
      case 'maximum':
        return formatWalletAmountMessage(
          walletCopy.errorMaxAmount,
          MAX_WALLET_CHARGE,
          language
        );
      case 'minimum':
        return formatWalletAmountMessage(
          walletCopy.errorMinAmount,
          MIN_GATEWAY_CHARGE,
          language
        );
      case 'increment':
        return formatWalletAmountMessage(
          walletCopy.errorMultipleOf,
          WALLET_CHARGE_STEP,
          language
        );
      case 'missingAmount':
        return walletCopy.depositNeedAmount;
      case 'external':
        return errorState.message;
      default:
        return '';
    }
  })();
  const [depositError, setDepositError] = useState<
    'minimum' | 'increment' | null
  >(null);
  const depositErrorMessage =
    depositError === 'minimum'
      ? formatWalletAmountMessage(
          walletCopy.errorMinAmount,
          MIN_DEPOSIT_CHARGE,
          language
        )
      : depositError === 'increment'
        ? formatWalletAmountMessage(
            walletCopy.errorDepositMultipleOf,
            DEPOSIT_CHARGE_STEP,
            language
          )
        : '';
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [paymentSubmitting, setPaymentSubmitting] = useState<boolean>(false);

  const handleChargeAmountChange = (value: string) => {
    setChargeInput(value);
    setDepositError(null);
    if (value === '') {
      setChargeAmount('');
      setError(null);
      return;
    }

    const numValue = Number(value);
    if (!/^\d+$/.test(value) || Number.isNaN(numValue)) {
      setChargeAmount('');
      setError({ kind: 'invalidNumber' });
      return;
    }

    const minBypass = (window as any).__disableMinCharge === true;
    if (numValue > MAX_WALLET_CHARGE) {
      setError({ kind: 'maximum' });
    } else if (!minBypass && numValue < MIN_GATEWAY_CHARGE) {
      setError({ kind: 'minimum' });
    } else if (numValue % WALLET_CHARGE_STEP !== 0) {
      setError({ kind: 'increment' });
    } else {
      setError(null);
    }

    setChargeAmount(numValue);
  };

  const handleRecommendedAmountClick = (amount: number) => {
    setChargeAmount(amount);
    setChargeInput(String(amount));
    setDepositError(null);
    setError(null);
  };

  const handlePayClick = () => {
    if (!error && chargeAmount !== '') {
      setShowPaymentModal(true);
    }
  };

  const handleDepositPayClick = () => {
    if (!error && chargeAmount !== '') {
      if (chargeAmount < MIN_DEPOSIT_CHARGE) {
        setDepositError('minimum');
      } else if (chargeAmount % DEPOSIT_CHARGE_STEP !== 0) {
        setDepositError('increment');
      } else {
        setShowDepositModal(true);
      }
    } else {
      setError({ kind: 'missingAmount' });
    }
  };

  const handlePaymentContinue = async () => {
    if (chargeAmount === '' || error) return;
    if (paymentSubmitting) return;
    setPaymentSubmitting(true);
    try {
      const baseAmount = Number(chargeAmount);
      const tax = Math.round(baseAmount * 0.1);
      const amountWithTax = baseAmount + tax;
      const resp = await apiService.startWalletCharge(amountWithTax, language);
      if (resp.success && resp.data && (resp.data as any).token) {
        const token = (resp.data as any).token;
        // Build and submit a form to Atipay
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = 'https://mipg.atipay.net/v1/redirect-to-gateway';
        form.hidden = true;
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'token';
        input.value = token;
        form.appendChild(input);
        document.body.appendChild(form);
        form.submit();
      } else {
        setShowPaymentModal(false);
        setError({
          kind: 'external',
          message: resp.message || 'Failed to start payment',
        });
      }
    } catch (e) {
      setShowPaymentModal(false);
      setError({
        kind: 'external',
        message: e instanceof Error ? e.message : 'Network error',
      });
    } finally {
      setPaymentSubmitting(false);
    }
  };

  return (
    <div className='min-h-screen bg-gray-50'>
      <WalletHeader
        onBack={() => (window.location.href = '/dashboard')}
        copy={walletCopy}
      />

      <div className='max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        <div className='bg-white rounded-lg shadow-sm border border-gray-200 p-8'>
          <div className='space-y-6'>
            <BalanceSummary
              balances={balances}
              loading={loadingBalance}
              error={balanceError}
              currencyLabel={currencyLabel}
              formatDatetime={iso => formatWalletDatetime(iso, language)}
              isMarketingAgency={isMarketingAgency}
              copy={walletCopy}
            />

            <ChargeForm
              amount={chargeAmount}
              inputValue={chargeInput}
              error={error}
              depositError={depositErrorMessage}
              onAmountChange={handleChargeAmountChange}
              onSelectRecommended={handleRecommendedAmountClick}
              onPay={handlePayClick}
              onPayByDeposit={handleDepositPayClick}
              recommendedAmounts={recommendedAmounts}
              currencyLabel={currencyLabel}
              copy={walletCopy}
              language={language}
            />

            <HistoryTable
              items={historyItems}
              loading={loadingHistory}
              error={historyError}
              page={historyPage}
              hasNext={historyHasNext}
              accessToken={accessToken}
              language={language}
              currencyLabel={currencyLabel}
              formatDatetime={iso => formatWalletDatetime(iso, language)}
              onNext={nextHistory}
              onPrev={prevHistory}
              onRefresh={refreshHistory}
              copy={walletCopy}
            />
          </div>
        </div>
      </div>

      <PaymentSummaryModal
        isOpen={showPaymentModal}
        amount={Number(chargeAmount) || 0}
        currencyLabel={currencyLabel}
        loading={paymentSubmitting}
        onConfirm={handlePaymentContinue}
        onCancel={() => setShowPaymentModal(false)}
        copy={walletCopy}
      />

      {showDepositModal && (
        <div
          className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
          onClick={event => {
            if (event.target === event.currentTarget)
              setShowDepositModal(false);
          }}
        >
          <div className='w-full max-w-5xl rounded-lg bg-white shadow-xl max-h-[90vh] overflow-y-auto'>
            <div className='flex items-center justify-between border-b border-gray-200 px-6 py-4'>
              <h3 className='text-lg font-semibold text-gray-900'>
                {walletCopy.payByDeposit}
              </h3>
              <button
                onClick={() => setShowDepositModal(false)}
                className='text-gray-400 hover:text-gray-600'
              >
                <X className='h-5 w-5' />
              </button>
            </div>
            <div className='p-6'>
              <DepositReceiptSection
                accessToken={accessToken}
                language={language}
                currencyLabel={currencyLabel}
                amount={chargeAmount}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletPage;
