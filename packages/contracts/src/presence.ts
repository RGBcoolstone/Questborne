/** Shared Presence contract used by Questborne web and native clients. */
export const PRESENCE_STATUSES = ['online', 'studying', 'gaming', 'away', 'invisible'] as const;
export const PRESENCE_VISIBILITIES = ['private', 'friends', 'public'] as const;

export type PresenceStatus = typeof PRESENCE_STATUSES[number];
export type PresenceVisibility = typeof PRESENCE_VISIBILITIES[number];
export type PresencePlatform = 'web' | 'windows' | 'android' | 'ios';

export interface PresenceActivity {
  type: 'game' | 'study' | 'custom';
  title: string;
  platform: PresencePlatform;
}

export interface PresenceRecord {
  status: PresenceStatus;
  visibility: PresenceVisibility;
  activity: PresenceActivity | null;
  source: 'manual' | 'desktop' | 'android';
  startedAt: string;
  updatedAt: string;
}
