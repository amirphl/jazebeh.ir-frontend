import { beforeEach, expect, it, jest } from '@jest/globals';
import {
  clearAllDraftRecoveries,
  saveCloneRecoveryIdentity,
  loadCloneRecoveryIdentities,
  clearDraftRecovery,
  loadDraftRecoveries,
  saveDraftRecovery,
} from './campaignDraftRecovery';
import { createCampaignCreationDraft } from './campaignCreationDraft';

beforeEach(() => sessionStorage.clear());

it('keeps recovery records isolated by account and operation and clears them explicitly', () => {
  const draft = createCampaignCreationDraft({
    uuid: 'cloned',
    segment: { campaignTitle: 'Draft' },
  });
  expect(saveDraftRecovery('user-a', 'clone', 'source', draft)).toBe(true);
  expect(saveDraftRecovery('user-b', 'resume', 'source', draft)).toBe(true);
  expect(loadDraftRecoveries('user-a', 'clone').source.uuid).toBe('cloned');
  expect(loadDraftRecoveries('user-b', 'clone')).toEqual({});
  clearDraftRecovery('user-a', 'clone', 'source');
  expect(loadDraftRecoveries('user-a', 'clone')).toEqual({});
  expect(loadDraftRecoveries('user-b', 'resume').source.uuid).toBe('cloned');
  clearAllDraftRecoveries();
  expect(loadDraftRecoveries('user-b', 'resume')).toEqual({});
});

it('reports when recovery storage is unavailable', () => {
  const setItem = jest
    .spyOn(Storage.prototype, 'setItem')
    .mockImplementation(() => {
      throw new Error('unavailable');
    });
  try {
    expect(
      saveDraftRecovery(
        'user-a',
        'bundle',
        'create',
        createCampaignCreationDraft()
      )
    ).toBe(false);
  } finally {
    setItem.mockRestore();
  }
});

it('stores clone identities separately by account and clears them with recoveries', () => {
  expect(
    saveCloneRecoveryIdentity('user-a', 'source', { id: 8, uuid: 'cloned' })
  ).toBe(true);
  expect(loadCloneRecoveryIdentities('user-a')).toEqual({
    source: { id: 8, uuid: 'cloned' },
  });
  expect(loadCloneRecoveryIdentities('user-b')).toEqual({});
  clearAllDraftRecoveries();
  expect(loadCloneRecoveryIdentities('user-a')).toEqual({});
});
