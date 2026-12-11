import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import { query, orderBy, limit, doc, where } from 'firebase/firestore';
import { useAuth } from '@lib/context/auth-context';
import { useLang } from '@lib/context/lang-context';
import { useCollection } from '@lib/hooks/useCollection';
import { useDocument } from '@lib/hooks/useDocument';
import { conversationsCollection, usersCollection, conversationMessagesCollection } from '@lib/firebase/collections';
import { getOrCreateConversation, sendMessage, markMessagesAsRead } from '@lib/firebase/utils';
import { HomeLayout, ProtectedLayout } from '@components/layout/common-layout';
import { MainLayout } from '@components/layout/main-layout';
import { SEO } from '@components/common/seo';
import { MainHeader } from '@components/home/main-header';
import { MainContainer } from '@components/home/main-container';
import { UserAvatar } from '@components/user/user-avatar';
import { UserName } from '@components/user/user-name';
import { UserUsername } from '@components/user/user-username';
import { Loading } from '@components/ui/loading';
import { Button } from '@components/ui/button';
import type { ReactElement, ReactNode } from 'react';
import type { Conversation } from '@lib/types/conversation';
import type { Message } from '@lib/types/conversation';
import type { User } from '@lib/types/user';

export default function MessageThread(): JSX.Element {
  const { user } = useAuth();
  const { lang, t } = useLang();
  const { query: queryParams } = useRouter();

  const targetUserId = (queryParams.userId as string) ?? '';
  const currentUserId = user?.id as string;
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: targetUserData, loading: targetUserLoading } = useDocument(
    doc(usersCollection, targetUserId),
    { allowNull: true }
  ) as { data: User | null; loading: boolean };

  const { data: conversationsData, loading: conversationsLoading } = useCollection(
    query(
      conversationsCollection,
      where('participantIds', 'array-contains', currentUserId)
    ),
    { allowNull: true }
  );

  useEffect(() => {
    if (!targetUserId || !conversationsData) return;
    const existing = conversationsData.find((c) =>
      c.participantIds.includes(targetUserId) && c.participantIds.length === 2
    );
    if (existing) {
      setConversationId(existing.id);
    } else {
      void getOrCreateConversation(currentUserId, targetUserId).then((id) => {
        setConversationId(id);
      });
    }
  }, [targetUserId, conversationsData, currentUserId]);

  const { data: messagesData, loading: messagesLoading } = useCollection(
    conversationId
      ? query(
          conversationMessagesCollection(conversationId),
          orderBy('createdAt', 'desc'),
          limit(100)
        )
      : query(conversationMessagesCollection('none')),
    {
      disabled: !conversationId,
      allowNull: true
    }
  );

  useEffect(() => {
    if (conversationId && currentUserId) {
      void markMessagesAsRead(conversationId, currentUserId);
    }
  }, [conversationId, currentUserId, messagesData]);

  const isJa = lang === 'ja';

  const send = async (): Promise<void> => {
    if (!inputValue.trim() || !conversationId) return;
    setLoading(true);
    try {
      await sendMessage({
        conversationId,
        senderId: currentUserId,
        text: inputValue.trim()
      });
      setInputValue('');
    } finally {
      setLoading(false);
    }
  };

  const messages = (messagesData ?? []).reverse();

  return (
    <MainContainer className='!pb-[1280px]'>
      <SEO title={`@${targetUserData?.username ?? targetUserId} / Twitter`} />
      <MainHeader
        useActionButton
        title={targetUserData?.name ?? t('messages.title')}
      />
      <section className='mt-0.5 flex flex-col h-[calc(100vh-150px)]'>
        {targetUserLoading || conversationsLoading || messagesLoading ? (
          <Loading className='mt-5' />
        ) : !targetUserData ? (
          <div className='flex flex-col items-center justify-center py-10 text-center'>
            <p className='text-3xl font-bold'>ユーザーが見つかりません</p>
            <p className='text-light-secondary dark:text-dark-secondary'>
              別のユーザーを検索してみてください。
            </p>
          </div>
        ) : (
          <>
            <header className='border-b border-light-border dark:border-dark-border px-4 py-3 bg-main-background/60 backdrop-blur-md sticky top-0 z-10'>
              <div className='flex items-center gap-3'>
                <UserAvatar
                  src={targetUserData.photoURL}
                  alt={targetUserData.name}
                  username={targetUserData.username}
                  size={40}
                />
                <div>
                  <UserName
                    name={targetUserData.name}
                    username={targetUserData.username}
                    verified={targetUserData.verified}
                    className='text-sm font-bold'
                  />
                  <UserUsername username={targetUserData.username} />
                </div>
              </div>
            </header>
            <div
              className='flex-1 overflow-y-auto px-4 py-3'
              style={{ scrollBehavior: 'smooth' }}
            >
              <div ref={messagesEndRef} />
              {messages.length === 0 ? (
                <div className='flex flex-col items-center justify-center py-20 text-center'>
                  <p className='text-light-secondary dark:text-dark-secondary'>
                    {isJa ? 'まだメッセージはありません' : 'No messages yet'}
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMine = msg.senderId === currentUserId;
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${
                        isMine ? 'justify-end' : 'justify-start'
                      } mb-2`}
                    >
                      <div
                        className={`max-w-[80%] px-3 py-2 rounded-xl ${
                          isMine
                            ? 'bg-main-accent text-white rounded-tr-none'
                            : 'bg-main-sidebar-background text-light-primary dark:text-dark-primary rounded-tl-none'
                        }`}
                      >
                        <p className='text-sm whitespace-pre-line break-words'>
                          {msg.text}
                        </p>
                        <p className='text-[10px] mt-0.5 opacity-70 text-right'>
                          {new Date(
                            msg.createdAt.toDate()
                          ).toLocaleTimeString(isJa ? 'ja-JP' : 'en-US', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className='border-t border-light-border dark:border-dark-border px-4 py-2 bg-main-background'>
              <div className='flex items-center gap-2'>
                <input
                  type='text'
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void send();
                  }}
                  className='flex-1 bg-transparent outline-none text-light-primary dark:text-dark-primary placeholder:text-light-secondary dark:placeholder:text-dark-secondary'
                  placeholder={isJa ? 'メッセージを送信' : 'Send a message'}
                  disabled={loading}
                />
                <Button
                  onClick={send}
                  disabled={!inputValue.trim() || loading}
                  className='bg-main-accent px-4 py-1.5 font-bold text-white disabled:opacity-50'
                >
                  {isJa ? '送信' : 'Send'}
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </MainContainer>
  );
}

MessageThread.getLayout = (page: ReactElement): ReactNode => (
  <ProtectedLayout>
    <MainLayout>
      <HomeLayout>{page}</HomeLayout>
    </MainLayout>
  </ProtectedLayout>
);
