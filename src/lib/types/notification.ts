import type { Timestamp, FirestoreDataConverter } from 'firebase/firestore';

export type NotificationType = 'like' | 'retweet' | 'reply' | 'follow' | 'mention';

export type Notification = {
  id: string;
  type: NotificationType;
  fromUserId: string;
  toUserId: string;
  tweetId: string | null;
  read: boolean;
  createdAt: Timestamp;
};

export const notificationConverter: FirestoreDataConverter<Notification> = {
  toFirestore(notification) {
    return { ...notification };
  },
  fromFirestore(snapshot, options) {
    const { id } = snapshot;
    const data = snapshot.data(options);

    return { id, ...data } as Notification;
  }
};
