import { useMemo } from 'react';
import { query, orderBy, limit } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useLang } from '@lib/context/lang-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useArrayDocument } from '@lib/hooks/useArrayDocument';
import { userNotificationsCollection } from '@lib/firebase/collections';
import { usersCollection } from '@lib/firebase/collections';
import { tweetsCollection } from '@lib/firebase/collections';
import { markNotificationAsRead } from '@lib/firebase/utils';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { Tweet } from '@components/tweet/tweet';
import { Loading } from '@components/ui/loading';
import { StatsEmpty } from '@components/tweet/stats-empty';
import { Button } from '@components/ui/button';
import { HeroIcon } from '@components/ui/hero-icon';
import { ToolTip } from '@components/ui/tooltip';
import type { ReactElement, ReactNode } from 'react';
import type { Notification } from '@lib/types/notification';
import type { TweetWithUser } from '@lib/types/tweet';
import type { User } from '@lib/types/user';

type NotificationItem = Notification & {
  fromUser?: User;
  tweet?: TweetWithUser;
};

export default function Notifications(): JSX.Element {
  const { user } = useAuth();
  const { lang, t } = useLang();

  const userId = user?.id as string;

  const { data: notificationsData, loading: notificationsLoading } = useCollection(
    query(
      userNotificationsCollection(userId),
      orderBy('createdAt', 'desc'),
      limit(100)
    ),
    { allowNull: true }
  );

  const notificationIds = useMemo(
    () => notificationsData?.map((n) => n.id) ?? [],
    [notificationsData]
  );

  const { data: notificationDetails, loading: detailsLoading } = useArrayDocument(
    notificationIds,
    userNotificationsCollection(userId)
  );

  const fromUserIds = useMemo(
    () =>
      notificationDetails
        ?.filter((n) => n.fromUserId !== userId)
        .map((n) => n.fromUserId) ?? [],
    [notificationDetails, userId]
  );

  const { data: fromUsersData, loading: fromUsersLoading } = useArrayDocument(
    fromUserIds,
    usersCollection
  );

  const tweetIds = useMemo(
    () =>
      notificationDetails
        ?.filter((n) => n.tweetId)
        .map((n) => n.tweetId!) ?? [],
    [notificationDetails]
  );

  const { data: tweetsData, loading: tweetsLoading } = useArrayDocument(
    tweetIds,
    tweetsCollection,
    { includeUser: true }
  );

  const fromUserMap = useMemo(() => {
    const map = new Map<string, User>();
    fromUsersData?.forEach((u) => map.set(u.id, u));
    return map;
  }, [fromUsersData]);

  const tweetMap = useMemo(() => {
    const map = new Map<string, TweetWithUser>();
    tweetsData?.forEach((t) => map.set(t.id, t));
    return map;
  }, [tweetsData]);

  const items = useMemo<NotificationItem[]>(() => {
    if (!notificationDetails) return [];
    return notificationDetails.map((n) => ({
      ...n,
      fromUser: fromUserMap.get(n.fromUserId) ?? undefined,
      tweet: n.tweetId ? tweetMap.get(n.tweetId) : undefined
    }));
  }, [notificationDetails, fromUserMap, tweetMap]);

  const unreadCount = items.filter((n) => !n.read).length;

  const markRead = async (notificationId: string): Promise<void> => {
    await markNotificationAsRead(userId, notificationId);
  };

  const isJa = lang === 'ja';

  return (
    <MainContainer>
      <SEO title={`${t('notifications.title')}`} />
      <MainHeader
        className='flex items-center justify-between'
        title={t('notifications.title')}
      >
        {unreadCount > 0 && (
          <Button
            className='dark-bg-tab group relative p-2 hover:bg-light-primary/10
                       active:bg-light-primary/20 dark:hover:bg-dark-primary/10
                       dark:active:bg-dark-primary/20'
            onClick={() => {
              void void 0;
            }}
          >
            <HeroIcon
              className='h-5 w-5'
              iconName='CheckCircleIcon'
            />
            <ToolTip tip={t('notifications.mark_read')} />
          </Button>
        )}
      </MainHeader>
      {notificationsLoading || detailsLoading || fromUsersLoading || tweetsLoading ? (
        <Loading className='mt-5' />
      ) : !notificationsData ? (
        <StatsEmpty
          title={t('notifications.no_notifications')}
          description='通知が届くとここに表示されます。'
        />
      ) : items.length === 0 ? (
        <StatsEmpty
          title={t('notifications.no_notifications')}
          description='通知が届くとここに表示されます。'
        />
      ) : (
        <div className='mt-0.5'>
          {items.map((item) => {
            const fromUser = item.fromUser;
            const fromName = fromUser?.name ?? 'ユーザー';
            const fromUsername = fromUser?.username ?? '';
            const label = isJa
              ? {
                  like: 'いいねしました',
                  retweet: 'リツイートしました',
                  reply: '返信しました',
                  follow: 'フォローしました',
                  mention: 'メンションしました'
                }[item.type] ?? item.type
              : {
                  like: 'liked your Tweet',
                  retweet: 'retweeted your Tweet',
                  reply: 'replied to your Tweet',
                  follow: 'followed you',
                  mention: 'mentioned you'
                }[item.type] ?? item.type;
            const tweet = item.tweet;

            return (
              <div
                key={item.id}
                className='accent-tab hover-card relative flex flex-col gap-y-4 px-4 py-3 outline-none border-b border-light-border dark:border-dark-border'
              >
                <div className='grid grid-cols-[auto,1fr] gap-x-3 gap-y-1'>
                  <div className='flex flex-col items-center gap-2'>
                    {fromUser ? (
                      <a href={`/user/${fromUsername}`}>
                        <img
                          className='h-10 w-10 rounded-full'
                          src={fromUser.photoURL}
                          alt={fromName}
                        />
                      </a>
                    ) : (
                      <div className='h-10 w-10 rounded-full bg-main-sidebar-background' />
                    )}
                  </div>
                  <div className='flex min-w-0 flex-col'>
                    <div className='flex justify-between gap-2 text-light-secondary dark:text-dark-secondary'>
                      <div className='flex gap-1 truncate xs:overflow-visible xs:whitespace-normal'>
                        {fromUser ? (
                          <a
                            href={`/user/${fromUsername}`}
                            className='custom-underline truncate text-sm font-bold'
                          >
                            {fromName}
                          </a>
                        ) : (
                          <span className='truncate text-sm font-bold'>{fromName}</span>
                        )}
                        <a
                          href={`/user/${fromUsername}`}
                          className='custom-underline truncate text-sm text-light-secondary dark:text-dark-secondary'
                        >
                          @{fromUsername}
                        </a>
                        <span className='text-sm text-light-secondary dark:text-dark-secondary'>
                          {label}
                        </span>
                      </div>
                    </div>
                    {item.tweetId && tweet ? (
                      <Tweet {...tweet} key={tweet.id} />
                    ) : (
                      <div className='mt-1 text-light-secondary dark:text-dark-secondary text-sm'>
                        通知の詳細を表示できません
                      </div>
                    )}
                  </div>
                </div>
                {!item.read && (
                  <div className='absolute top-2 right-2 w-2 h-2 rounded-full bg-main-accent' />
                )}
              </div>
            );
          })}
        </div>
      )}
    </MainContainer>
  );
}

Notifications.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
