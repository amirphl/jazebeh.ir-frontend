import { handleCampaignFlowError } from './CampaignFlowErrorHandler';
import { describe, it, expect } from '@jest/globals';

describe('campaign line access errors', () => {
  it.each(['LINE_NUMBER_NOT_ASSIGNED', 'LINE_NUMBER_UNAVAILABLE'])(
    'explains %s',
    code => {
      expect(
        handleCampaignFlowError(
          { message: '', error: { code, details: null } },
          'en'
        )
      ).toMatch(/line.*(assigned|unavailable)/i);
    }
  );

  it('does not interpret an unrelated permission error as a line error', () => {
    expect(
      handleCampaignFlowError(
        { message: '', error: { code: 'FORBIDDEN', details: null } },
        'en'
      )
    ).not.toMatch(/line/i);
  });
});
