import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type LikeBody = { type: 'like' | 'unlike' };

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

  const { id } = req.query as { id: string };
  const { type } = (req.body as LikeBody) ?? {};

  const batch = adminDb.batch();
  const tweetRef = adminDb.doc(`tweets/${id}`);
  const userStatsRef = adminDb.doc(`users/${uid}/stats/stats`);

  if (type === 'like') {
    batch.update(tweetRef, {
      userLikes: FieldValue.arrayUnion(uid)
    });
    batch.update(userStatsRef, {
      likes: FieldValue.arrayUnion(id)
    });
  } else {
    batch.update(tweetRef, {
      userLikes: FieldValue.arrayRemove(uid)
    });
    batch.update(userStatsRef, {
      likes: FieldValue.arrayRemove(id)
    });
  }

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
