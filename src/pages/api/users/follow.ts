import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type FollowBody = { targetUserId: string; type: 'follow' | 'unfollow' };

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

  const { targetUserId, type } = (req.body as FollowBody) ?? {};

  if (!targetUserId) {
    return res.status(400).json({ error: 'targetUserId is required' });
  }

  const batch = adminDb.batch();
  const userRef = adminDb.doc(`users/${uid}`);
  const targetRef = adminDb.doc(`users/${targetUserId}`);

  if (type === 'follow') {
    batch.update(userRef, {
      following: FieldValue.arrayUnion(targetUserId),
      updatedAt: FieldValue.serverTimestamp()
    });
    batch.update(targetRef, {
      followers: FieldValue.arrayUnion(uid),
      updatedAt: FieldValue.serverTimestamp()
    });
  } else {
    batch.update(userRef, {
      following: FieldValue.arrayRemove(targetUserId),
      updatedAt: FieldValue.serverTimestamp()
    });
    batch.update(targetRef, {
      followers: FieldValue.arrayRemove(uid),
      updatedAt: FieldValue.serverTimestamp()
    });
  }

  await batch.commit();

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
