import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type CreateTweetBody = {
  text?: string | null;
  images?: Array<{ id: string; src: string; alt: string; type?: string }> | null;
  parent?: { id: string; username: string } | null;
  hashtags?: string[] | null;
};

async function handler(
  req: NextApiRequest & { user?: { uid: string } },
  res: NextApiResponse
): Promise<NextApiResponse | void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const uid = req.user?.uid;
  if (!uid) return res.status(401).json({ error: 'Unauthorized' });

  const { text, images, parent, hashtags } = (req.body as CreateTweetBody) ?? {};

  const batch = adminDb.batch();
  const tweetRef = adminDb.collection('tweets').doc();

  const tweetData = {
    text: text?.trim() ?? null,
    parent: parent ?? null,
    images: images ?? null,
    hashtags: hashtags ?? null,
    userLikes: [],
    createdBy: uid,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: null,
    userReplies: 0,
    userRetweets: []
  };

  batch.set(tweetRef, tweetData);

  const userRef = adminDb.doc(`users/${uid}`);
  batch.update(userRef, {
    totalTweets: FieldValue.increment(1),
    updatedAt: FieldValue.serverTimestamp()
  });

  if (images && images.length > 0) {
    batch.update(userRef, {
      totalPhotos: FieldValue.increment(1)
    });
  }

  if (parent) {
    const parentRef = adminDb.doc(`tweets/${parent.id}`);
    batch.update(parentRef, {
      userReplies: FieldValue.increment(1),
      updatedAt: FieldValue.serverTimestamp()
    });
  }

  if (hashtags && hashtags.length > 0) {
    for (const tag of hashtags) {
      const hashtagRef = adminDb.doc(`hashtags/${tag}`);
      batch.update(hashtagRef, {
        tweetCount: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  }

  await batch.commit();

  return res.status(200).json({ success: true, tweetId: tweetRef.id });
}

export default withAuth(handler);
