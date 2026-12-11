import { withAuth } from '@lib/api/auth-middleware';
import { adminDb } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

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

  await adminDb.doc(`users/${uid}/notifications/${id}`).update({
    read: true
  });

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
