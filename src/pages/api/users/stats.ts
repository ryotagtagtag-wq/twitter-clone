import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type StatsBody = { type: 'tweets' | 'photos'; delta?: number };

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

  const { type, delta } = (req.body as StatsBody) ?? {};
  const incrementValue = delta ?? 1;

  const updateData: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp()
  };

  if (type === 'tweets') {
    updateData.totalTweets = FieldValue.increment(incrementValue);
  } else if (type === 'photos') {
    updateData.totalPhotos = FieldValue.increment(incrementValue);
  } else {
    return res.status(400).json({ error: 'Invalid type' });
  }

  await adminDb.doc(`users/${uid}`).update(updateData);

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
