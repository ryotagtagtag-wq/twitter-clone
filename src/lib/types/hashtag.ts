import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';

export type Hashtag = {
  id: string;
  tag: string;
  tweetCount: number;
  updatedAt: Timestamp;
};

export const hashtagConverter: FirestoreDataConverter<Hashtag> = {
  toFirestore(hashtag) {
    return { ...hashtag };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { id, ...data } as Hashtag;
  }
};
