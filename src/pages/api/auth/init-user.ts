import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type InitUserBody = {
  displayName?: string | null;
  photoURL?: string | null;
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

  const { displayName, photoURL } = (req.body as InitUserBody) ?? {};

  const userRef = adminDb.doc(`users/${uid}`);
  const userSnap = await userRef.get();

  if (userSnap.exists) {
    return res.status(200).json({ exists: true });
  }

  let available = false;
  let randomUsername = '';

  while (!available) {
    const normalizeName = (displayName ?? 'user').replace(/\s/g, '').toLowerCase();
    const randomInt = Math.floor(Math.random() * 10000) + 1;
    randomUsername = `${normalizeName}${randomInt}`;

    const usernameSnap = await adminDb
      .collection('users')
      .where('username', '==', randomUsername)
      .limit(1)
      .get();

    if (usernameSnap.docs.length === 0) available = true;
  }

  const batch = adminDb.batch();

  const userData = {
    id: uid,
    bio: null,
    name: displayName ?? '',
    theme: null,
    accent: null,
    lang: null,
    website: null,
    location: null,
    photoURL: photoURL ?? '/assets/twitter-avatar.jpg',
    username: randomUsername,
    verified: false,
    following: [],
    followers: [],
    blockedIds: [],
    mutedIds: [],
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: null,
    totalTweets: 0,
    totalPhotos: 0,
    pinnedTweet: null,
    coverPhotoURL: null
  };

  const statsData = {
    likes: [],
    tweets: [],
    updatedAt: null
  };

  batch.create(userRef, userData);
  batch.create(adminDb.doc(`users/${uid}/stats/stats`), statsData);

  await batch.commit();

  return res.status(200).json({ success: true, username: randomUsername });
}

export default withAuth(handler);
