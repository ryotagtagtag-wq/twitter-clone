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

  const { conversationId } = req.query as { conversationId: string };

  const messagesSnap = await adminDb
    .collection(`conversations/${conversationId}/messages`)
    .where('senderId', '!=', uid)
    .where('read', '==', false)
    .get();

  const batch = adminDb.batch();
  messagesSnap.docs.forEach((doc) => {
    batch.update(doc.ref, { read: true });
  });
  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
