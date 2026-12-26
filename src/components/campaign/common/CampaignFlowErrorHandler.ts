import { ApiResponse } from '../../../services/api';
import { campaignFlowErrorI18n } from './campaignFlowErrorTranslations';
import { getErrorMessage } from '../../../utils/errorHandler';

type SupportedLanguage = 'en' | 'fa';

const normalizeErrorCode = (errorCode?: string) =>
  (errorCode || '').trim().toUpperCase();

export const handleCampaignFlowError = (
  response: Pick<ApiResponse<unknown>, 'message' | 'error'> | undefined,
  language: SupportedLanguage
): string => {
  const copy = campaignFlowErrorI18n[language] || campaignFlowErrorI18n.en;
  const rawCode = response?.error?.code || response?.message || '';
  const normalizedCode = normalizeErrorCode(rawCode);

  if (
    response?.error?.code &&
    ['LINE_NUMBER_NOT_ASSIGNED', 'LINE_NUMBER_UNAVAILABLE'].includes(
      normalizedCode
    )
  ) {
    return getErrorMessage(normalizedCode, language);
  }

  if (normalizedCode && copy.errorCodes[normalizedCode]) {
    return copy.errorCodes[normalizedCode];
  }

  if (
    normalizedCode.includes('NETWORK') ||
    normalizedCode.includes('TIMEOUT') ||
    normalizedCode.includes('FETCH') ||
    normalizedCode === 'FAILED TO FETCH'
  ) {
    return copy.networkError;
  }

  return copy.unknownError;
};
