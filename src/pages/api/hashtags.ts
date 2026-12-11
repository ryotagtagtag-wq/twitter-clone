import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type HashtagBody = {
  tweetId: string;
  text?: string | null;
  isIncrement: boolean;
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

  const { tweetId, text, isIncrement } = (req.body as HashtagBody) ?? {};

  if (!tweetId) {
    return res.status(400).json({ error: 'tweetId is required' });
  }

  const batch = adminDb.batch();

  if (text) {
    const hashtags = text.match(/#([\w_]+)/gi) ?? [];
    const uniqueHashtags = Array.from(
      new Set(hashtags.map((t) => t.slice(1).toLowerCase()))
    );

    for (const tag of uniqueHashtags) {
      const hashtagRef = adminDb.doc(`hashtags/${tag}`);
      batch.update(hashtagRef, {
        tweetCount: FieldValue.increment(isIncrement ? 1 : -1),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  }

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
