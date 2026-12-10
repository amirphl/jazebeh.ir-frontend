import type { CampaignData } from '../types/campaign';

type RecoveryKind = 'clone' | 'resume' | 'bundle';
const PREFIX = 'campaign_draft_recovery:';

const keyFor = (userUuid: string, kind: RecoveryKind, source: string) =>
  `${PREFIX}${encodeURIComponent(userUuid)}:${kind}:${encodeURIComponent(source)}`;

export const saveDraftRecovery = (
  userUuid: string | undefined,
  kind: RecoveryKind,
  source: string,
  draft: CampaignData
): boolean => {
  if (!userUuid) return false;
  try {
    sessionStorage.setItem(
      keyFor(userUuid, kind, source),
      JSON.stringify(draft)
    );
    return true;
  } catch {
    return false;
  }
};

export const loadDraftRecoveries = (
  userUuid: string | undefined,
  kind: RecoveryKind
): Record<string, CampaignData> => {
  if (!userUuid) return {};
  const prefix = `${PREFIX}${encodeURIComponent(userUuid)}:${kind}:`;
  const result: Record<string, CampaignData> = {};
  try {
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      try {
        const draft = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (
          draft &&
          typeof draft === 'object' &&
          draft.segment &&
          draft.content &&
          draft.budget &&
          draft.payment
        ) {
          result[decodeURIComponent(key.slice(prefix.length))] = draft;
        }
      } catch {
        // Ignore malformed entries without affecting other recoveries.
      }
    }
  } catch {
    return result;
  }
  return result;
};

export const clearDraftRecovery = (
  userUuid: string | undefined,
  kind: RecoveryKind,
  source: string
): void => {
  if (!userUuid) return;
  try {
    sessionStorage.removeItem(keyFor(userUuid, kind, source));
  } catch {
    /* Storage is unavailable. */
  }
};

export interface CloneRecoveryIdentity {
  id: number;
  uuid: string;
}

const cloneIdentityKey = (userUuid: string, source: string) =>
  `${PREFIX}${encodeURIComponent(userUuid)}:clone-identity:${encodeURIComponent(source)}`;

export const saveCloneRecoveryIdentity = (
  userUuid: string | undefined,
  source: string,
  identity: CloneRecoveryIdentity
): boolean => {
  if (!userUuid) return false;
  try {
    sessionStorage.setItem(
      cloneIdentityKey(userUuid, source),
      JSON.stringify(identity)
    );
    return true;
  } catch {
    return false;
  }
};

export const loadCloneRecoveryIdentities = (
  userUuid: string | undefined
): Record<string, CloneRecoveryIdentity> => {
  if (!userUuid) return {};
  const prefix = `${PREFIX}${encodeURIComponent(userUuid)}:clone-identity:`;
  const result: Record<string, CloneRecoveryIdentity> = {};
  try {
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (!key?.startsWith(prefix)) continue;
      try {
        const value = JSON.parse(sessionStorage.getItem(key) || 'null');
        if (
          value &&
          Number.isSafeInteger(value.id) &&
          value.id > 0 &&
          typeof value.uuid === 'string' &&
          value.uuid.trim()
        ) {
          result[decodeURIComponent(key.slice(prefix.length))] = {
            id: value.id,
            uuid: value.uuid,
          };
        }
      } catch {
        // Ignore invalid records.
      }
    }
  } catch {
    return result;
  }
  return result;
};

export const clearCloneRecoveryIdentity = (
  userUuid: string | undefined,
  source: string
): void => {
  if (!userUuid) return;
  try {
    sessionStorage.removeItem(cloneIdentityKey(userUuid, source));
  } catch {
    /* Storage is unavailable. */
  }
};

export const clearAllDraftRecoveries = (): void => {
  try {
    const keys: string[] = [];
    for (let index = 0; index < sessionStorage.length; index += 1) {
      const key = sessionStorage.key(index);
      if (key?.startsWith(PREFIX)) keys.push(key);
    }
    keys.forEach(key => sessionStorage.removeItem(key));
  } catch {
    /* Storage is unavailable. */
  }
};
