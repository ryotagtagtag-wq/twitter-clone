import { useMemo } from 'react';
import { query, where, orderBy, limit, doc } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useLang } from '@lib/context/lang-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useArrayDocument } from '@lib/hooks/useArrayDocument';
import { conversationsCollection } from '@lib/firebase/collections';
import { usersCollection } from '@lib/firebase/collections';
import { getOrCreateConversation } from '@lib/firebase/utils';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { Loading } from '@components/ui/loading';
import { StatsEmpty } from '@components/tweet/stats-empty';
import type { ReactElement, ReactNode } from 'react';
import type { Conversation } from '@lib/types/conversation';
import type { User } from '@lib/types/user';

export default function Messages(): JSX.Element {
  const { user } = useAuth();
  const { t } = useLang();

  const userId = user?.id as string;

  const { data: conversationsData, loading: conversationsLoading } = useCollection(
    query(
      conversationsCollection,
      where('participantIds', 'array-contains', userId),
      orderBy('updatedAt', 'desc'),
      limit(50)
    ),
    { allowNull: true }
  );

  const otherUserIds = useMemo(
    () =>
      conversationsData
        ?.map((c) => c.participantIds.find((id) => id !== userId))
        .filter(Boolean) as string[] ?? [],
    [conversationsData, userId]
  );

  const { data: usersData, loading: usersLoading } = useArrayDocument(
    otherUserIds,
    usersCollection
  );

  const userMap = useMemo(() => {
    const map = new Map<string, User>();
    usersData?.forEach((u) => map.set(u.id, u));
    return map;
  }, [usersData]);

  const items = useMemo(() => {
    if (!conversationsData) return [];
    return conversationsData
      .map((c) => {
        const otherId = c.participantIds.find((id) => id !== userId);
        if (!otherId) return null;
        const otherUser = userMap.get(otherId);
        return { conversationId: c.id, otherUser, updatedAt: c.updatedAt };
      })
      .filter(Boolean);
  }, [conversationsData, userMap, userId]);

  const content = (
    <div className='mt-0.5'>
      {items.map((item) => {
        const conversationId = item?.conversationId;
        const otherUser = item?.otherUser;
        if (!conversationId || !otherUser) return null;
        return (
          <a
            key={conversationId}
            href={`/messages/${otherUser.id}`}
            className='accent-tab hover-card relative flex flex-col gap-y-4 px-4 py-3 outline-none border-b border-light-border dark:border-dark-border'
          >
            <div className='grid grid-cols-[auto,1fr] gap-x-3 gap-y-1'>
              <div className='flex flex-col items-center gap-2'>
                <img
                  className='h-10 w-10 rounded-full'
                  src={otherUser.photoURL}
                  alt={otherUser.name}
                />
              </div>
              <div className='flex min-w-0 flex-col'>
                <div className='flex justify-between gap-2 text-light-secondary dark:text-dark-secondary'>
                  <div className='flex gap-1 truncate xs:overflow-visible xs:whitespace-normal'>
                    <span className='truncate text-sm font-bold'>
                      {otherUser.name}
                    </span>
                    <span className='truncate text-sm text-light-secondary dark:text-dark-secondary'>
                      @{otherUser.username}
                    </span>
                  </div>
                </div>
                <div className='mt-1 text-light-secondary dark:text-dark-secondary text-sm'>
                  メッセージを送信
                </div>
              </div>
            </div>
          </a>
        );
      })}
    </div>
  );

  return (
    <MainContainer>
      <SEO title={`${t('messages.title')}`} />
      <MainHeader useActionButton title={t('messages.title')} />
      <section className='mt-0.5'>
        {conversationsLoading || usersLoading
          ? <Loading className='mt-5' />
          : !conversationsData
          ? (
            <StatsEmpty
              title={t('messages.no_conversation')}
              description='メッセージを送信するとここに会話が表示されます。'
            />
          )
          : items.length === 0
          ? (
            <StatsEmpty
              title={t('messages.no_conversation')}
              description='メッセージを送信するとここに会話が表示されます。'
            />
          )
          : content}
      </section>
    </MainContainer>
  );
}

Messages.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
