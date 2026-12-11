import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';

export type BlockedUser = {
  id: string;
  blockerId: string;
  blockedIds: string[];
  updatedAt: Timestamp;
};

export type MutedUser = {
  id: string;
  muterId: string;
  mutedIds: string[];
  updatedAt: Timestamp;
};

export const blockedUserConverter: FirestoreDataConverter<BlockedUser> = {
  toFirestore(blockedUser) {
    return { ...blockedUser };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { id, ...data } as BlockedUser;
  }
};

export const mutedUserConverter: FirestoreDataConverter<MutedUser> = {
  toFirestore(mutedUser) {
    return { ...mutedUser };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { id, ...data } as MutedUser;
  }
};
