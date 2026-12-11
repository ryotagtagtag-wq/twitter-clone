import { useRouter } from 'next/router';
import { doc, query, where, orderBy, limit } from 'firebase/firestore';
import { useCollection } from '@lib/hooks/useCollection';
import { useLang } from '@lib/context/lang-context';
import { tweetsCollection, hashtagsCollection } from '@lib/firebase/collections';
import { useDocument } from '@lib/hooks/useDocument';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { StatsEmpty } from '@components/tweet/stats-empty';
import { AsideTrends } from '@components/aside/aside-trends';
import { Aside } from '@components/aside/aside';
import type { ReactElement, ReactNode } from 'react';

export default function HashtagPage(): JSX.Element {
  const { t } = useLang();
  const { query: queryParams } = useRouter();

  const tag = (queryParams.tag as string) ?? '';

  const { data: hashtagData, loading: hashtagLoading } = useDocument(
    doc(hashtagsCollection, tag.toLowerCase()),
    { disabled: !tag, allowNull: true }
  ) as { data: { tag: string; tweetCount: number } | null; loading: boolean };

  const { data: tweetsData, loading: tweetsLoading } = useCollection(
    query(
      tweetsCollection,
      where('hashtags', 'array-contains', tag.toLowerCase()),
      where('parent', '==', null),
      orderBy('createdAt', 'desc'),
      limit(50)
    ),
    {
      disabled: !tag,
      allowNull: true,
      includeUser: true
    }
  );

  return (
    <MainContainer>
      <SEO
        title={`#${tag} / Twitter`}
        description={`#${tag} のツイート`}
      />
      <MainHeader useActionButton title={`#${tag}`} />
      <section className='mt-0.5'>
        {hashtagLoading || tweetsLoading ? (
          <Loading className='mt-5' />
        ) : !tag ? (
          <StatsEmpty
            title={t('search.no_tweets')}
            description='ハッシュタグが指定されていません。'
          />
        ) : tweetsData && tweetsData.length ? (
          <div className='mt-0.5'>
            <div className='px-4 py-3 border-b border-light-border dark:border-dark-border'>
              <h2 className='text-xl font-bold'>#{tag}</h2>
              <p className='text-light-secondary dark:text-dark-secondary text-sm'>
                {hashtagData?.tweetCount ?? 0} 件のツイート
              </p>
            </div>
            {tweetsData.map((tweet) => (
              <Tweet {...tweet} key={tweet.id} />
            ))}
          </div>
        ) : (
          <StatsEmpty
            title={`#${tag} のツイートはありません`}
            description='このハッシュタグを含むツイートはまだありません。'
          />
        )}
      </section>
    </MainContainer>
  );
}

HashtagPage.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>
        {page}
        <Aside>
          <AsideTrends />
        </Aside>
      </HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
