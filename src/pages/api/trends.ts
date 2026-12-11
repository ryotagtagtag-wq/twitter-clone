import { orderBy, limit, query, getDocs } from 'firebase/firestore';
import { hashtagsCollection } from '@lib/firebase/collections';
import type { NextApiRequest, NextApiResponse } from 'next';
import type { Hashtag } from '@lib/types/hashtag';

type TrendItem = {
  name: string;
  url: string;
  promoted_content: null;
  query: string;
  tweet_volume: number;
};

type TrendsResponse = {
  trends: TrendItem[];
  location: string;
};

export default async function trendsEndpoint(
  req: NextApiRequest,
  res: NextApiResponse<TrendsResponse | { error: string }>
): Promise<void> {
  const { limit: limitParam } = req.query;

  const q = query(
    hashtagsCollection,
    orderBy('tweetCount', 'desc'),
    limit(limitParam ? parseInt(limitParam as string, 10) : 50)
  );

  const snapshot = await getDocs(q);
  const hashtags = snapshot.docs.map((doc) => doc.data());

  const trends: TrendItem[] = hashtags.map((hashtag) => ({
    name: `#${hashtag.tag}`,
    url: `/hashtag/${hashtag.tag}`,
    promoted_content: null,
    query: hashtag.tag,
    tweet_volume: hashtag.tweetCount
  }));

  res.status(200).json({
    trends,
    location: 'Worldwide'
  });
}
