import { withAuth } from '@lib/api/auth-middleware';
import { adminDb, FieldValue } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

type ProfileBody = {
  bio?: string | null;
  name?: string;
  website?: string | null;
  location?: string | null;
  photoURL?: string | null;
  coverPhotoURL?: string | null;
  lang?: string | null;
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

  const body = (req.body as ProfileBody) ?? {};
  const { bio, name, website, location, photoURL, coverPhotoURL, lang } = body;

  const updateData: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp()
  };

  if (bio !== undefined) updateData.bio = bio;
  if (name !== undefined) updateData.name = name;
  if (website !== undefined) updateData.website = website;
  if (location !== undefined) updateData.location = location;
  if (photoURL !== undefined) updateData.photoURL = photoURL;
  if (coverPhotoURL !== undefined) updateData.coverPhotoURL = coverPhotoURL;
  if (lang !== undefined) updateData.lang = lang;

  await adminDb.doc(`users/${uid}`).update(updateData);

  return res.status(200).json({ success: true });
}

export default withAuth(handler);
