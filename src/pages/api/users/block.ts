import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type BlockBody = { targetUserId: string; type: 'block' | 'unblock' };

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

  const { targetUserId, type } = (req.body as BlockBody) ?? {};

  if (!targetUserId) {
    return res.status(400).json({ error: 'targetUserId is required' });
  }

  const blockedRef = adminDb.doc(`blocked-users/${uid}`);
  const blockedSnap = await blockedRef.get();
  const batch = adminDb.batch();

  if (type === 'block') {
    if (!blockedSnap.exists) {
      batch.set(blockedRef, {
        id: uid,
        blockerId: uid,
        blockedIds: [targetUserId],
        updatedAt: FieldValue.serverTimestamp()
      });
    } else {
      batch.update(blockedRef, {
        blockedIds: FieldValue.arrayUnion(targetUserId),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  } else {
    if (blockedSnap.exists) {
      batch.update(blockedRef, {
        blockedIds: FieldValue.arrayRemove(targetUserId),
        updatedAt: FieldValue.serverTimestamp()
      });
    }
  }

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
