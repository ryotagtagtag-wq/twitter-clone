import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type MessageBody = { text?: string };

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
  const { text } = (req.body as MessageBody) ?? {};

  if (!text?.trim()) {
    return res.status(400).json({ error: 'Text is required' });
  }

  const messageRef = adminDb
    .collection(`conversations/${conversationId}/messages`)
    .doc();
  const batch = adminDb.batch();

  batch.set(messageRef, {
    id: messageRef.id,
    conversationId,
    senderId: uid,
    text: text.trim(),
    read: false,
    createdAt: FieldValue.serverTimestamp()
  });
  batch.update(adminDb.doc(`conversations/${conversationId}`), {
    updatedAt: FieldValue.serverTimestamp()
  });

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
