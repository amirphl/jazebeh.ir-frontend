import { afterEach, expect, it, jest } from '@jest/globals';
import { renderHook, waitFor } from '@testing-library/react';
import adminApiService from '../../../services/adminApi';
import { useAdminInvoiceAssets } from './useAdminInvoiceAssets';

const originalCreateObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'createObjectURL'
);
const originalRevokeObjectURL = Object.getOwnPropertyDescriptor(
  URL,
  'revokeObjectURL'
);

afterEach(() => {
  jest.restoreAllMocks();
  if (originalCreateObjectURL) {
    Object.defineProperty(URL, 'createObjectURL', originalCreateObjectURL);
  } else {
    delete (URL as any).createObjectURL;
  }
  if (originalRevokeObjectURL) {
    Object.defineProperty(URL, 'revokeObjectURL', originalRevokeObjectURL);
  } else {
    delete (URL as any).revokeObjectURL;
  }
});

it('loads both private image assets and leases blob URLs for standalone printing', async () => {
  const image = new Blob(['png'], { type: 'image/png' });
  const getImage = jest
    .spyOn(adminApiService, 'getInvoiceImageAsset')
    .mockResolvedValue({ success: true, message: 'OK', blob: image });
  const revoke = jest.fn();
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revoke,
  });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: jest
      .fn()
      .mockReturnValueOnce('blob:logo')
      .mockReturnValueOnce('blob:stamp'),
  });

  const { result, unmount } = renderHook(() => useAdminInvoiceAssets());
  await waitFor(() => expect(result.current.state.status).toBe('ready'));

  expect(getImage).toHaveBeenCalledTimes(2);
  expect(getImage).toHaveBeenNthCalledWith(
    1,
    'logo',
    expect.objectContaining({ signal: expect.any(AbortSignal) })
  );
  expect(getImage).toHaveBeenNthCalledWith(
    2,
    'stamp',
    expect.objectContaining({ signal: expect.any(AbortSignal) })
  );
  const lease = result.current.leaseForStandalonePrint();
  const secondLease = result.current.leaseForStandalonePrint();

  unmount();
  expect(revoke).not.toHaveBeenCalled();
  lease.onResourcesReleased();
  expect(revoke).not.toHaveBeenCalled();
  secondLease.onResourcesReleased();
  expect(revoke).toHaveBeenCalledTimes(2);
  expect(revoke).toHaveBeenCalledWith('blob:logo');
  expect(revoke).toHaveBeenCalledWith('blob:stamp');
});

it('reports private asset failures and aborts both requests on unmount', async () => {
  const signals: AbortSignal[] = [];
  jest
    .spyOn(adminApiService, 'getInvoiceImageAsset')
    .mockImplementation((_asset, options) => {
      if (options?.signal) signals.push(options.signal);
      return Promise.resolve({ success: false, message: 'ASSET_NOT_FOUND' });
    });

  const { result, unmount } = renderHook(() => useAdminInvoiceAssets());
  await waitFor(() => expect(result.current.state.status).toBe('error'));
  expect(result.current.state).toMatchObject({
    status: 'error',
    message: 'ASSET_NOT_FOUND',
  });

  unmount();
  expect(signals).toHaveLength(2);
  expect(signals.every(signal => signal.aborted)).toBe(true);
});
