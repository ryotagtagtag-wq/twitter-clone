import { collection, doc } from 'firebase/firestore';
import { userConverter } from '@lib/types/user';
import { tweetConverter } from '@lib/types/tweet';
import { bookmarkConverter } from '@lib/types/bookmark';
import { statsConverter } from '@lib/types/stats';
import { notificationConverter } from '@lib/types/notification';
import { conversationConverter, messageConverter } from '@lib/types/conversation';
import { hashtagConverter } from '@lib/types/hashtag';
import { blockedUserConverter, mutedUserConverter } from '@lib/types/blocked-muted';
import { db } from './app';
import type { CollectionReference, DocumentReference } from 'firebase/firestore';
import type { Bookmark } from '@lib/types/bookmark';
import type { Stats } from '@lib/types/stats';
import type { Notification } from '@lib/types/notification';
import type { Conversation } from '@lib/types/conversation';
import type { Message } from '@lib/types/conversation';
import type { BlockedUser } from '@lib/types/blocked-muted';
import type { MutedUser } from '@lib/types/blocked-muted';

export const usersCollection = collection(db, 'users').withConverter(
  userConverter
);

export const tweetsCollection = collection(db, 'tweets').withConverter(
  tweetConverter
);

export const notificationsCollection = collection(
  db,
  'notifications'
).withConverter(notificationConverter);

export const conversationsCollection = collection(
  db,
  'conversations'
).withConverter(conversationConverter);

export const hashtagsCollection = collection(db, 'hashtags').withConverter(
  hashtagConverter
);

export function userBookmarksCollection(
  id: string
): CollectionReference<Bookmark> {
  return collection(db, `users/${id}/bookmarks`).withConverter(
    bookmarkConverter
  );
}

export function userStatsCollection(id: string): CollectionReference<Stats> {
  return collection(db, `users/${id}/stats`).withConverter(statsConverter);
}

export function userNotificationsCollection(
  id: string
): CollectionReference<Notification> {
  return collection(db, `users/${id}/notifications`).withConverter(
    notificationConverter
  );
}

export function userConversationCollection(
  id: string
): DocumentReference<Conversation> {
  return doc(db, `conversations/${id}`).withConverter(conversationConverter);
}

export function conversationMessagesCollection(
  id: string
): CollectionReference<Message> {
  return collection(db, `conversations/${id}/messages`).withConverter(
    messageConverter
  );
}

export function userBlockedCollection(id: string): DocumentReference<BlockedUser> {
  return doc(db, `blocked-users/${id}`).withConverter(blockedUserConverter);
}

export function userMutedCollection(id: string): DocumentReference<MutedUser> {
  return doc(db, `muted-users/${id}`).withConverter(mutedUserConverter);
}
