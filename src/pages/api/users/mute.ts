import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type MuteBody = { targetUserId: string; type: 'mute' | 'unmute' };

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

  const { targetUserId, type } = (req.body as MuteBody) ?? {};

  if (!targetUserId) {
    return res.status(400).json({ error: 'targetUserId is required' });
  }

  const mutedRef = adminDb.doc(`muted-users/${uid}`);
  const mutedSnap = await mutedRef.get();
  const batch = adminDb.batch();

  if (type === 'mute') {
    if (!mutedSnap.exists) {
      batch.set(mutedRef, {
        id: uid,
        muterId: uid,
        mutedIds: [targetUserId],
        updatedAt: FieldValue.serverTimestamp()
      });
    } else {
      batch.update(mutedRef, {
        mutedIds: FieldValue.arrayUnion(targetUserId),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  } else {
    if (mutedSnap.exists) {
      batch.update(mutedRef, {
        mutedIds: FieldValue.arrayRemove(targetUserId),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  }

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
