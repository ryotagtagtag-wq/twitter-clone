import { adminAuth } from '@lib/firebase/admin';
import type { NextApiRequest, NextApiResponse } from 'next';

export interface AuthenticatedRequest extends NextApiRequest {
  user?: { uid: string; email?: string; name?: string; picture?: string };
}

export type ApiHandler = (
  req: AuthenticatedRequest,
  res: NextApiResponse
) => Promise<NextApiResponse | void>;

export function withAuth(handler: ApiHandler) {
  return async (req: AuthenticatedRequest, res: NextApiResponse): Promise<NextApiResponse | void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const idToken = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = (await adminAuth.verifyIdToken(idToken)) as {
        uid: string;
        email?: string | null;
        name?: string | null;
        picture?: string | null;
      };
      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email ?? undefined,
        name: decodedToken.name ?? undefined,
        picture: decodedToken.picture ?? undefined
      };
      return handler(req, res);
    } catch {
      return res.status(401).json({ error: 'Invalid token' });
    }
  };
}

export function methodNotAllowed(
  res: NextApiResponse,
  allowed: string[]
): void {
  res.setHeader('Allow', allowed);
  res.status(405).json({ error: 'Method not allowed' });
}
