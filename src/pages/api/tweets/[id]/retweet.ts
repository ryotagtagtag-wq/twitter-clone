import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type RetweetBody = { type: 'retweet' | 'unretweet' };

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
  const { type } = (req.body as RetweetBody) ?? {};

  const batch = adminDb.batch();
  const tweetRef = adminDb.doc(`tweets/${id}`);
  const userStatsRef = adminDb.doc(`users/${uid}/stats/stats`);

  if (type === 'retweet') {
    batch.update(tweetRef, {
      userRetweets: FieldValue.arrayUnion(uid)
    });
    batch.update(userStatsRef, {
      tweets: FieldValue.arrayUnion(id)
    });
  } else {
    batch.update(tweetRef, {
      userRetweets: FieldValue.arrayRemove(uid)
    });
    batch.update(userStatsRef, {
      tweets: FieldValue.arrayRemove(id)
    });
  }

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
