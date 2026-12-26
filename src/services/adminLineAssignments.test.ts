import { afterEach, describe, expect, it, jest } from '@jest/globals';
import adminApi from './adminApi';

describe('assignment requests', () => {
  afterEach(() => { jest.restoreAllMocks(); });
  it.each(['POST', 'DELETE'] as const)(
    'sends the %s batch as JSON',
    async method => {
      AbortSignal.timeout = () => new AbortController().signal;
      const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'Content-Type': 'application/json' }),
        json: async () => ({ success: true, data: { results: [] } }),
      } as Response);
      const items = [{ customer_id: 12, line_number_id: 34 }];
      await adminApi.changeLineNumberAssignments(method, items);
      const options = fetchMock.mock.calls[0][1];
      expect(options?.method).toBe(method);
      expect(JSON.parse(String(options?.body))).toEqual({ items });
    }
  );
});
