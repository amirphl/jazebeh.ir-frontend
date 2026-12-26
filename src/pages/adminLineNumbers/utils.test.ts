import { describe, expect, it } from '@jest/globals';
import { buildCreatePayload, createInitialLineNumberForm } from './utils';

describe('line number creation', () => {
  it.each(['payamsms', 'candoo', 'persiafava'] as const)(
    'includes the selected %s provider in the request',
    provider => {
      expect(
        buildCreatePayload({
          ...createInitialLineNumberForm(),
          lineNumber: '100001',
          provider,
        }).provider
      ).toBe(provider);
    }
  );
});
