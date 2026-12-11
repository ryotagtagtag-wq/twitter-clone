import { useState, useMemo } from 'react';
import { useRouter } from 'next/router';
import { query, where, orderBy, limit, startAt, endAt } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useLang } from '@lib/context/lang-context';
import { usersCollection } from '@lib/firebase/collections';
import { tweetsCollection } from '@lib/firebase/collections';
import { useCollection } from '@lib/hooks/useCollection';
import { useArrayDocument } from '@lib/hooks/useArrayDocument';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { UserCard } from '@components/user/user-card';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { StatsEmpty } from '@components/tweet/stats-empty';
import type { ReactElement, ReactNode } from 'react';
import type { TweetWithUser } from '@lib/types/tweet';
import type { User } from '@lib/types/user';

type SearchTab = 'users' | 'tweets';

export default function Search(): JSX.Element {
  const { user } = useAuth();
  const { t } = useLang();
  const { query: queryParams } = useRouter();

  const q = (queryParams.q as string) ?? '';
  const [tab, setTab] = useState<SearchTab>('tweets');

  const userId = user?.id as string;
  const trimmedQ = q.trim();
  const hasQuery = trimmedQ.length > 0;

  const prefixEnd = trimmedQ + '\uf8ff';

  const { data: usersData, loading: usersLoading } = useCollection(
    query(
      usersCollection,
      where('username', '>=', trimmedQ.toLowerCase()),
      where('username', '<=', prefixEnd.toLowerCase()),
      orderBy('username'),
      limit(50)
    ),
    { disabled: !hasQuery || tab !== 'users', allowNull: true }
  );

  const tweetIds = useMemo(() => {
    if (!hasQuery || tab !== 'tweets') return [];
    return [];
  }, [hasQuery, tab]);

  const { data: tweetsData, loading: tweetsLoading } = useCollection(
    query(
      tweetsCollection,
      where('text', '>=', trimmedQ),
      where('text', '<=', prefixEnd),
      where('parent', '==', null),
      orderBy('createdAt', 'desc'),
      limit(50)
    ),
    {
      disabled: !hasQuery || tab !== 'tweets',
      allowNull: true,
      includeUser: true
    }
  );

  return (
    <MainContainer>
      <SEO title={`${t('search.title')}`} />
      <MainHeader useActionButton title={t('search.title')} />
      <section className='mt-0.5'>
        <div className='flex items-center gap-2 px-4 py-2 bg-main-background sticky top-0 z-10'>
          <div className='flex flex-1 items-center justify-between gap-4 rounded-full bg-main-search-background px-4 py-2 transition focus-within:bg-main-background focus-within:ring-2 focus-within:ring-main-accent'>
            <input
              className='peer flex-1 bg-transparent outline-none placeholder:text-light-secondary dark:placeholder:text-dark-secondary'
              type='text'
              placeholder={t('search.placeholder')}
              defaultValue={q}
            />
          </div>
        </div>
        <nav className='border-b border-light-border dark:border-dark-border'>
          <div className='flex'>
            <button
              className={cx(
                'flex items-center gap-2 py-4 px-4 border-b-2',
                tab === 'users'
                  ? 'border-main-accent text-main-accent font-bold'
                  : 'text-light-secondary dark:text-dark-secondary hover:text-main-accent dark:hover:text-main-accent'
              )}
              onClick={() => setTab('users')}
            >
              <span className='font-bold'>{t('search.users')}</span>
            </button>
            <button
              className={cx(
                'flex items-center gap-2 py-4 px-4 border-b-2',
                tab === 'tweets'
                  ? 'border-main-accent text-main-accent font-bold'
                  : 'text-light-secondary dark:text-dark-secondary hover:text-main-accent dark:hover:text-main-accent'
              )}
              onClick={() => setTab('tweets')}
            >
              <span className='font-bold'>{t('search.tweets')}</span>
            </button>
          </div>
        </nav>
        {usersLoading || tweetsLoading ? (
          <Loading className='mt-5' />
        ) : tab === 'users' ? (
          usersData && usersData.length ? (
            <div className='mt-0.5'>
              {usersData.map((userData) => (
                <UserCard {...userData} key={userData.id} follow />
              ))}
            </div>
          ) : (
            <StatsEmpty
              title={t('search.no_users')}
              description={`"${trimmedQ}" に一致するユーザーは見つかりませんでした。`}
            />
          )
        ) : (
          tweetsData && tweetsData.length ? (
            <div className='mt-0.5'>
              {tweetsData.map((tweet) => (
                <Tweet {...tweet} key={tweet.id} />
              ))}
            </div>
          ) : (
            <StatsEmpty
              title={t('search.no_tweets')}
              description={`"${trimmedQ}" に一致するツイートは見つかりませんでした。`}
            />
          )
        )}
      </section>
    </MainContainer>
  );
}

function cx(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

Search.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
