import {
  query,
  where,
  limit,
  getDocs,
  getCountFromServer
} from 'firebase/firestore';
import { usersCollection } from './collections';
import type { Query } from 'firebase/firestore';
import type { EditableUserData } from '@lib/types/user';
import type { Theme, Accent } from '@lib/types/theme';
import type { NotificationType } from '@lib/types/notification';
import type { FilesWithId, ImagesPreview } from '@lib/types/file';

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
  userData: EditableUserData
): Promise<void> {
  const res = await fetch('/api/users/profile', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify(userData)
  });

  if (!res.ok) throw new Error('Failed to update user data');
}

export async function updateUserTheme(
  userId: string,
  themeData: { theme?: Theme; accent?: Accent }
): Promise<void> {
  await updateUserData(themeData as EditableUserData);
}

export async function updateUsername(
  username?: string
): Promise<void> {
  const res = await fetch('/api/users/username', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ username })
  });

  if (!res.ok) throw new Error('Failed to update username');
}

export async function managePinnedTweet(
  type: 'pin' | 'unpin',
  userId: string,
  tweetId: string
): Promise<void> {
  const res = await fetch('/api/users/pin', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ tweetId, type })
  });

  if (!res.ok) throw new Error('Failed to manage pinned tweet');
}

export async function manageFollow(
  type: 'follow' | 'unfollow',
  userId: string,
  targetUserId: string
): Promise<void> {
  const res = await fetch('/api/users/follow', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ targetUserId, type })
  });

  if (!res.ok) throw new Error('Failed to manage follow');
}

export async function removeTweet(tweetId: string): Promise<void> {
  const res = await fetch(`/api/tweets/${tweetId}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${await getIdToken()}`
    }
  });

  if (!res.ok) throw new Error('Failed to remove tweet');
}

export async function compressImages(
  files: FilesWithId
): Promise<ImagesPreview | null> {
  if (!files.length) return null;

  const imagesPreview = await Promise.all(
    files.map(async (file) => {
      const { id, name: alt, type } = file;
      const src = await compressImageToBase64(file);

      return { id, src, alt, type };
    })
  );

  return imagesPreview;
}

export async function manageReply(
  type: 'increment' | 'decrement',
  tweetId: string
): Promise<void> {
  const res = await fetch('/api/tweets/reply', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ tweetId, type })
  });

  if (!res.ok) throw new Error('Failed to manage reply');
}

export async function manageTotalTweets(
  type: 'increment' | 'decrement'
): Promise<void> {
  const res = await fetch('/api/users/stats', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ type: 'tweets', delta: type === 'increment' ? 1 : -1 })
  });

  if (!res.ok) throw new Error('Failed to manage total tweets');
}

export async function manageTotalPhotos(
  type: 'increment' | 'decrement'
): Promise<void> {
  const res = await fetch('/api/users/stats', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ type: 'photos', delta: type === 'increment' ? 1 : -1 })
  });

  if (!res.ok) throw new Error('Failed to manage total photos');
}

export function manageRetweet(
  type: 'retweet' | 'unretweet',
  userId: string,
  tweetId: string
) {
  return async (): Promise<void> => {
    const res = await fetch(`/api/tweets/${tweetId}/retweet`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getIdToken()}`
      },
      body: JSON.stringify({ type })
    });

    if (!res.ok) throw new Error('Failed to manage retweet');
  };
}

export function manageLike(
  type: 'like' | 'unlike',
  userId: string,
  tweetId: string
) {
  return async (): Promise<void> => {
    const res = await fetch(`/api/tweets/${tweetId}/like`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${await getIdToken()}`
      },
      body: JSON.stringify({ type })
    });

    if (!res.ok) throw new Error('Failed to manage like');
  };
}

export async function manageBookmark(
  type: 'bookmark' | 'unbookmark',
  userId: string,
  tweetId: string
): Promise<void> {
  const res = await fetch('/api/bookmarks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ type, tweetId })
  });

  if (!res.ok) throw new Error('Failed to manage bookmark');
}

export async function clearAllBookmarks(): Promise<void> {
  const res = await fetch('/api/bookmarks/clear', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await getIdToken()}`
    }
  });

  if (!res.ok) throw new Error('Failed to clear bookmarks');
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

  const res = await fetch('/api/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ type, fromUserId, toUserId, tweetId })
  });

  if (!res.ok) throw new Error('Failed to create notification');
}

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
): Promise<void> {
  const res = await fetch(
    `/api/notifications/${notificationId}/read`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await getIdToken()}`
      }
    }
  );

  if (!res.ok) throw new Error('Failed to mark notification as read');
}

export async function getOrCreateConversation(
  userId: string,
  targetUserId: string
): Promise<string> {
  const res = await fetch('/api/conversations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ targetUserId })
  });

  if (!res.ok) throw new Error('Failed to get or create conversation');

  const data = (await res.json()) as { conversationId: string };
  return data.conversationId;
}

export async function sendMessage({
  conversationId,
  text
}: {
  conversationId: string;
  text: string;
}): Promise<void> {
  const res = await fetch(`/api/messages/${conversationId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ text })
  });

  if (!res.ok) throw new Error('Failed to send message');
}

export async function markMessagesAsRead(
  conversationId: string
): Promise<void> {
  const res = await fetch(
    `/api/messages/${conversationId}/read`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await getIdToken()}`
      }
    }
  );

  if (!res.ok) throw new Error('Failed to mark messages as read');
}

export async function manageBlock(
  type: 'block' | 'unblock',
  userId: string,
  targetUserId: string
): Promise<void> {
  const res = await fetch('/api/users/block', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ targetUserId, type })
  });

  if (!res.ok) throw new Error('Failed to manage block');
}

export async function manageMute(
  type: 'mute' | 'unmute',
  userId: string,
  targetUserId: string
): Promise<void> {
  const res = await fetch('/api/users/mute', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ targetUserId, type })
  });

  if (!res.ok) throw new Error('Failed to manage mute');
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

  const res = await fetch('/api/hashtags', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${await getIdToken()}`
    },
    body: JSON.stringify({ tweetId, text, isIncrement })
  });

  if (!res.ok) throw new Error('Failed to update hashtag counts');
}

async function getIdToken(): Promise<string> {
  const { auth } = await import('./app');
  const user = auth.currentUser;

  if (!user) throw new Error('No authenticated user');

  return user.getIdToken();
}

async function compressImageToBase64(
  file: File
): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const img = new Image();

    img.onload = (): void => {
      const maxWidth = 1000;
      const scale = Math.min(1, maxWidth / img.width);
      const width = img.width * scale;
      const height = img.height * scale;

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Failed to get canvas context'));
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);

      const isJpeg = file.type === 'image/jpeg' || file.type === 'image/jpg';
      const mimeType = isJpeg ? 'image/jpeg' : 'image/webp';
      const quality = isJpeg ? 0.85 : 0.8;

      const dataUrl = canvas.toDataURL(mimeType, quality);
      resolve(dataUrl);
    };

    img.onerror = (): void => {
      reject(new Error('Failed to load image'));
    };

    img.src = URL.createObjectURL(file);
  });
}
