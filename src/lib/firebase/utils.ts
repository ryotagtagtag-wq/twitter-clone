import {
  doc,
  query,
  where,
  limit,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  increment,
  writeBatch,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  getCountFromServer,
  getDoc
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { db, storage } from './app';
import {
  usersCollection,
  tweetsCollection,
  userStatsCollection,
  userBookmarksCollection,
  notificationsCollection,
  conversationsCollection,
  hashtagsCollection,
  userNotificationsCollection,
  userConversationCollection,
  conversationMessagesCollection,
  userBlockedCollection,
  userMutedCollection
} from './collections';
import type {
  WithFieldValue,
  Query,
  DocumentReference
} from 'firebase/firestore';
import type { EditableUserData } from '@lib/types/user';
import type { FilesWithId, ImagesPreview } from '@lib/types/file';
import type { Bookmark } from '@lib/types/bookmark';
import type { Stats } from '@lib/types/stats';
import type { Theme, Accent } from '@lib/types/theme';
import type { Notification, NotificationType } from '@lib/types/notification';
import type { Conversation } from '@lib/types/conversation';
import type { Message } from '@lib/types/conversation';
import type { Hashtag } from '@lib/types/hashtag';
import type { BlockedUser } from '@lib/types/blocked-muted';
import type { MutedUser } from '@lib/types/blocked-muted';
import type { Tweet } from '@lib/types/tweet';

export async function checkUsernameAvailability(
  username: string
): Promise<boolean> {
  const { empty } = await getDocs(
    query(usersCollection, where('username', '==', username), limit(1))
  );
  return empty;
}

export async function getCollectionCount<T>(
  collection: Query<T>
): Promise<number> {
  const snapshot = await getCountFromServer(collection);
  return snapshot.data().count;
}

export async function updateUserData(
  userId: string,
  userData: EditableUserData
): Promise<void> {
  const userRef = doc(usersCollection, userId);
  await updateDoc(userRef, {
    ...userData,
    updatedAt: serverTimestamp()
  });
}

export async function updateUserTheme(
  userId: string,
  themeData: { theme?: Theme; accent?: Accent }
): Promise<void> {
  const userRef = doc(usersCollection, userId);
  await updateDoc(userRef, { ...themeData });
}

export async function updateUsername(
  userId: string,
  username?: string
): Promise<void> {
  const userRef = doc(usersCollection, userId);
  await updateDoc(userRef, {
    ...(username && { username }),
    updatedAt: serverTimestamp()
  });
}

export async function managePinnedTweet(
  type: 'pin' | 'unpin',
  userId: string,
  tweetId: string
): Promise<void> {
  const userRef = doc(usersCollection, userId);
  await updateDoc(userRef, {
    updatedAt: serverTimestamp(),
    pinnedTweet: type === 'pin' ? tweetId : null
  });
}

export async function manageFollow(
  type: 'follow' | 'unfollow',
  userId: string,
  targetUserId: string
): Promise<void> {
  const batch = writeBatch(db);

  const userDocRef = doc(usersCollection, userId);
  const targetUserDocRef = doc(usersCollection, targetUserId);

  if (type === 'follow') {
    batch.update(userDocRef, {
      following: arrayUnion(targetUserId),
      updatedAt: serverTimestamp()
    });
    batch.update(targetUserDocRef, {
      followers: arrayUnion(userId),
      updatedAt: serverTimestamp()
    });
  } else {
    batch.update(userDocRef, {
      following: arrayRemove(targetUserId),
      updatedAt: serverTimestamp()
    });
    batch.update(targetUserDocRef, {
      followers: arrayRemove(userId),
      updatedAt: serverTimestamp()
    });
  }

  await batch.commit();
}

export async function removeTweet(tweetId: string): Promise<void> {
  const tweetRef = doc(tweetsCollection, tweetId);
  const tweetSnap = await getDoc(tweetRef);

  if (tweetSnap.exists()) {
    const tweetData = tweetSnap.data();
    const hashtags = tweetData.hashtags;
    if (hashtags && hashtags.length) {
      for (const tag of hashtags) {
        await updateHashtagCounts(tweetId, `#${tag}`, false);
      }
    }
  }

  await deleteDoc(tweetRef);
}

export async function uploadImages(
  userId: string,
  files: FilesWithId
): Promise<ImagesPreview | null> {
  if (!files.length) return null;

  const imagesPreview = await Promise.all(
    files.map(async (file) => {
      const { id, name: alt, type } = file;

      const storageRef = ref(storage, `images/${userId}/${id}`);

      await uploadBytesResumable(storageRef, file);

      const src = await getDownloadURL(storageRef);

      return { id, src, alt, type };
    })
  );

  return imagesPreview;
}

export async function manageReply(
  type: 'increment' | 'decrement',
  tweetId: string
): Promise<void> {
  const tweetRef = doc(tweetsCollection, tweetId);

  try {
    await updateDoc(tweetRef, {
      userReplies: increment(type === 'increment' ? 1 : -1),
      updatedAt: serverTimestamp()
    });
  } catch {
    // do nothing, because parent tweet was already deleted
  }
}

export async function manageTotalTweets(
  type: 'increment' | 'decrement',
  userId: string
): Promise<void> {
  const userRef = doc(usersCollection, userId);
  await updateDoc(userRef, {
    totalTweets: increment(type === 'increment' ? 1 : -1),
    updatedAt: serverTimestamp()
  });
}

export async function manageTotalPhotos(
  type: 'increment' | 'decrement',
  userId: string
): Promise<void> {
  const userRef = doc(usersCollection, userId);
  await updateDoc(userRef, {
    totalPhotos: increment(type === 'increment' ? 1 : -1),
    updatedAt: serverTimestamp()
  });
}

export function manageRetweet(
  type: 'retweet' | 'unretweet',
  userId: string,
  tweetId: string
) {
  return async (): Promise<void> => {
    const batch = writeBatch(db);

    const tweetRef = doc(tweetsCollection, tweetId);
    const userStatsRef = doc(userStatsCollection(userId), 'stats');

    if (type === 'retweet') {
      batch.update(tweetRef, {
        userRetweets: arrayUnion(userId),
        updatedAt: serverTimestamp()
      });
      batch.update(userStatsRef, {
        tweets: arrayUnion(tweetId),
        updatedAt: serverTimestamp()
      });
    } else {
      batch.update(tweetRef, {
        userRetweets: arrayRemove(userId),
        updatedAt: serverTimestamp()
      });
      batch.update(userStatsRef, {
        tweets: arrayRemove(tweetId),
        updatedAt: serverTimestamp()
      });
    }

    await batch.commit();
  };
}

export function manageLike(
  type: 'like' | 'unlike',
  userId: string,
  tweetId: string
) {
  return async (): Promise<void> => {
    const batch = writeBatch(db);

    const userStatsRef = doc(userStatsCollection(userId), 'stats');
    const tweetRef = doc(tweetsCollection, tweetId);

    if (type === 'like') {
      batch.update(tweetRef, {
        userLikes: arrayUnion(userId),
        updatedAt: serverTimestamp()
      });
      batch.update(userStatsRef, {
        likes: arrayUnion(tweetId),
        updatedAt: serverTimestamp()
      });
    } else {
      batch.update(tweetRef, {
        userLikes: arrayRemove(userId),
        updatedAt: serverTimestamp()
      });
      batch.update(userStatsRef, {
        likes: arrayRemove(tweetId),
        updatedAt: serverTimestamp()
      });
    }

    await batch.commit();
  };
}

export async function manageBookmark(
  type: 'bookmark' | 'unbookmark',
  userId: string,
  tweetId: string
): Promise<void> {
  const bookmarkRef = doc(userBookmarksCollection(userId), tweetId);

  if (type === 'bookmark') {
    const bookmarkData: WithFieldValue<Bookmark> = {
      id: tweetId,
      createdAt: serverTimestamp()
    };
    await setDoc(bookmarkRef, bookmarkData);
  } else await deleteDoc(bookmarkRef);
}

export async function clearAllBookmarks(userId: string): Promise<void> {
  const bookmarksRef = userBookmarksCollection(userId);
  const bookmarksSnapshot = await getDocs(bookmarksRef);

  const batch = writeBatch(db);

  bookmarksSnapshot.forEach(({ ref }) => batch.delete(ref));

  await batch.commit();
}

export async function createNotification({
  type,
  fromUserId,
  toUserId,
  tweetId
}: {
  type: NotificationType;
  fromUserId: string;
  toUserId: string;
  tweetId: string | null;
}): Promise<void> {
  if (fromUserId === toUserId) return;

  const notificationRef = doc(userNotificationsCollection(toUserId));
  const notificationData: WithFieldValue<Notification> = {
    id: notificationRef.id,
    type,
    fromUserId,
    toUserId,
    tweetId,
    read: false,
    createdAt: serverTimestamp()
  };

  await setDoc(notificationRef, notificationData);
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const notificationRef = doc(userNotificationsCollection(userId), notificationId);
  await updateDoc(notificationRef, { read: true });
}

export async function getOrCreateConversation(
  userId: string,
  targetUserId: string
): Promise<string> {
  const conversationsSnapshot = await getDocs(
    query(
      conversationsCollection,
      where('participantIds', 'array-contains', userId)
    )
  );

  for (const docSnap of conversationsSnapshot.docs) {
    const conversation = docSnap.data();
    if (
      conversation.participantIds.includes(targetUserId) &&
      conversation.participantIds.length === 2
    ) {
      return conversation.id;
    }
  }

  const conversationRef = doc(conversationsCollection);
  const conversationData: WithFieldValue<Conversation> = {
    id: conversationRef.id,
    participantIds: [userId, targetUserId],
    updatedAt: serverTimestamp(),
    createdAt: serverTimestamp()
  };

  await setDoc(conversationRef, conversationData);

  return conversationRef.id;
}

export async function sendMessage({
  conversationId,
  senderId,
  text
}: {
  conversationId: string;
  senderId: string;
  text: string;
}): Promise<void> {
  const messageRef = doc(conversationMessagesCollection(conversationId));
  const messageData: WithFieldValue<Message> = {
    id: messageRef.id,
    conversationId,
    senderId,
    text,
    read: false,
    createdAt: serverTimestamp()
  };

  const batch = writeBatch(db);

  batch.set(messageRef, messageData);
  batch.update(doc(conversationsCollection, conversationId), {
    updatedAt: serverTimestamp()
  });

  await batch.commit();
}

export async function markMessagesAsRead(
  conversationId: string,
  currentUserId: string
): Promise<void> {
  const messagesSnapshot = await getDocs(
    query(
      conversationMessagesCollection(conversationId),
      where('senderId', '!=', currentUserId),
      where('read', '==', false)
    )
  );

  const batch = writeBatch(db);

  messagesSnapshot.forEach(({ ref }) => {
    batch.update(ref, { read: true });
  });

  await batch.commit();
}

export async function manageBlock(
  type: 'block' | 'unblock',
  userId: string,
  targetUserId: string
): Promise<void> {
  const blockedRef = userBlockedCollection(userId);
  const blockedSnap = await getDoc(blockedRef);

  const batch = writeBatch(db);

  if (type === 'block') {
    if (!blockedSnap.exists()) {
      const blockedData: WithFieldValue<BlockedUser> = {
        id: userId,
        blockerId: userId,
        blockedIds: [targetUserId],
        updatedAt: serverTimestamp()
      };
      batch.set(blockedRef, blockedData);
    } else {
      batch.update(blockedRef, {
        blockedIds: arrayUnion(targetUserId),
        updatedAt: serverTimestamp()
      });
    }
  } else {
    if (blockedSnap.exists()) {
      batch.update(blockedRef, {
        blockedIds: arrayRemove(targetUserId),
        updatedAt: serverTimestamp()
      });
    }
  }

  await batch.commit();
}

export async function manageMute(
  type: 'mute' | 'unmute',
  userId: string,
  targetUserId: string
): Promise<void> {
  const mutedRef = userMutedCollection(userId);
  const mutedSnap = await getDoc(mutedRef);

  const batch = writeBatch(db);

  if (type === 'mute') {
    if (!mutedSnap.exists()) {
      const mutedData: WithFieldValue<MutedUser> = {
        id: userId,
        muterId: userId,
        mutedIds: [targetUserId],
        updatedAt: serverTimestamp()
      };
      batch.set(mutedRef, mutedData);
    } else {
      batch.update(mutedRef, {
        mutedIds: arrayUnion(targetUserId),
        updatedAt: serverTimestamp()
      });
    }
  } else {
    if (mutedSnap.exists()) {
      batch.update(mutedRef, {
        mutedIds: arrayRemove(targetUserId),
        updatedAt: serverTimestamp()
      });
    }
  }

  await batch.commit();
}

export function extractHashtags(text: string): string[] {
  const hashtagRegex = /#([\w_]+)/gi;
  const matches = text.match(hashtagRegex);
  if (!matches) return [];

  return Array.from(new Set(matches.map((tag) => tag.slice(1).toLowerCase())));
}

export function extractMentions(text: string): string[] {
  const mentionRegex = /@([\w_]+)/gi;
  const matches = text.match(mentionRegex);
  if (!matches) return [];

  return Array.from(new Set(matches.map((mention) => mention.slice(1))));
}

export async function updateHashtagCounts(
  tweetId: string,
  text: string | null,
  isIncrement: boolean
): Promise<void> {
  if (!text) return;

  const hashtags = extractHashtags(text);
  const batch = writeBatch(db);

  for (const tag of hashtags) {
    const hashtagRef = doc(hashtagsCollection, tag);
    const hashtagSnap = await getDoc(hashtagRef);

    if (isIncrement) {
      if (!hashtagSnap.exists()) {
        const hashtagData: WithFieldValue<Hashtag> = {
          id: tag,
          tag,
          tweetCount: 1,
          updatedAt: serverTimestamp()
        };
        batch.set(hashtagRef, hashtagData);
      } else {
        batch.update(hashtagRef, {
          tweetCount: increment(1),
          updatedAt: serverTimestamp()
        });
      }
    } else {
      if (hashtagSnap.exists()) {
        const currentCount = hashtagSnap.data().tweetCount;
        if (currentCount <= 1) {
          batch.delete(hashtagRef);
        } else {
          batch.update(hashtagRef, {
            tweetCount: increment(-1),
            updatedAt: serverTimestamp()
          });
        }
      }
    }
  }

  await batch.commit();
}
