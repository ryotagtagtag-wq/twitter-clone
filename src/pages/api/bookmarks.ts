import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type BookmarkBody = { type: 'bookmark' | 'unbookmark'; tweetId: string };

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
  const { type } = (req.body as BookmarkBody) ?? {};

  const bookmarkRef = adminDb.doc(`users/${uid}/bookmarks/${id}`);

  if (type === 'bookmark') {
    await bookmarkRef.set({
      id,
      createdAt: FieldValue.serverTimestamp()
    });
  } else {
    await bookmarkRef.delete();
  }

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
