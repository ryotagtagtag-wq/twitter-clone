import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

async function handler(
  req: NextApiRequest & { user?: { uid: string } },
  res: NextApiResponse
): Promise<NextApiResponse | void> {
  if (req.method !== 'DELETE') {
    res.setHeader('Allow', ['DELETE']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const uid = req.user?.uid;
  if (!uid) return res.status(401).json({ error: 'Unauthorized' });

  const { id } = req.query as { id: string };

  const tweetRef = adminDb.doc(`tweets/${id}`);
  const tweetSnap = await tweetRef.get();

  if (!tweetSnap.exists) {
    return res.status(404).json({ error: 'Tweet not found' });
  }

  const tweetData = tweetSnap.data() as Record<string, unknown> | undefined;

  if (tweetData?.createdBy !== uid) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const batch = adminDb.batch();

  const userRetweets = tweetData?.userRetweets as string[] ?? [];
  const userLikes = tweetData?.userLikes as string[] ?? [];
  const images = (tweetData?.images as Array<{ id: string }> | null) ?? null;
  const parent = (tweetData?.parent as { id: string } | null) ?? null;
  const hashtags = (tweetData?.hashtags as string[] | null) ?? null;
  const ownerId = String(tweetData?.createdBy ?? '');

  const usersStatsToDelete = new Set([...userRetweets, ...userLikes]);

  usersStatsToDelete.forEach((userId: string) => {
    const userStatsRef = adminDb.doc(`users/${userId}/stats/stats`);
    batch.update(userStatsRef, {
      tweets: FieldValue.arrayRemove(id),
      likes: FieldValue.arrayRemove(id)
    });
  });

  if (hashtags && hashtags.length > 0) {
    for (const tag of hashtags) {
      const hashtagRef = adminDb.doc(`hashtags/${tag}`);
      batch.update(hashtagRef, {
        tweetCount: FieldValue.increment(-1),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  }

  if (parent) {
    batch.update(adminDb.doc(`tweets/${parent.id}`), {
      userReplies: FieldValue.increment(-1),
      updatedAt: FieldValue.serverTimestamp()
    });
  }

  batch.update(adminDb.doc(`users/${ownerId}`), {
    totalTweets: FieldValue.increment(-1),
    updatedAt: FieldValue.serverTimestamp()
  });

  if (images && images.length > 0) {
    batch.update(adminDb.doc(`users/${ownerId}`), {
      totalPhotos: FieldValue.increment(-1),
      updatedAt: FieldValue.serverTimestamp()
    });
  }

  batch.delete(tweetRef);

  const bookmarksQuery = adminDb.collectionGroup('bookmarks').where('id', '==', id);
  const bookmarksSnap = await bookmarksQuery.get();
  bookmarksSnap.docs.forEach((doc) => batch.delete(doc.ref));

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
