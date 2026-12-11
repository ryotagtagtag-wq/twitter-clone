import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type UsernameBody = { username?: string };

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

  const { username } = (req.body as UsernameBody) ?? {};

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  const existing = await adminDb
    .collection('users')
    .where('username', '==', username)
    .limit(1)
    .get();

  if (!existing.empty) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  await adminDb.doc(`users/${uid}`).update({
    username,
    updatedAt: FieldValue.serverTimestamp()
  });

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
