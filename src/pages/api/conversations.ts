import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type ConversationBody = { targetUserId: string };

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

  const { targetUserId } = (req.body as ConversationBody) ?? {};

  if (!targetUserId) {
    return res.status(400).json({ error: 'targetUserId is required' });
  }

  const conversationsSnap = await adminDb
    .collection('conversations')
    .where('participantIds', 'array-contains', uid)
    .get();

  for (const doc of conversationsSnap.docs) {
    const conversation = doc.data() as Record<string, unknown>;
    const participantIds = conversation.participantIds as string[] | undefined;
    if (
      participantIds?.includes(targetUserId) &&
      participantIds.length === 2
    ) {
      return res.status(200).json({ conversationId: doc.id });
    }
  }

  const conversationRef = adminDb.collection('conversations').doc();
  await conversationRef.set({
    id: conversationRef.id,
    participantIds: [uid, targetUserId],
    updatedAt: FieldValue.serverTimestamp(),
    createdAt: FieldValue.serverTimestamp()
  });

  return res.status(200).json({ conversationId: conversationRef.id });
}

export default withAuth(handler);
