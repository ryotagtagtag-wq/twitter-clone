import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type PinBody = { tweetId: string; type: 'pin' | 'unpin' };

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

  const { tweetId, type } = (req.body as PinBody) ?? {};

  if (!tweetId) {
    return res.status(400).json({ error: 'tweetId is required' });
  }

  await adminDb.doc(`users/${uid}`).update({
    pinnedTweet: type === 'pin' ? tweetId : null,
    updatedAt: FieldValue.serverTimestamp()
  });

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
