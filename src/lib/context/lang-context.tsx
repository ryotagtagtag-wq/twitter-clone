import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { updateUserData } from '@lib/firebase/utils';
import { useAuth } from './auth-context';
import type { ReactNode } from 'react';

export type Lang = 'ja' | 'en';

type LangContext = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
};

export const LangContext = createContext<LangContext | null>(null);

type LangContextProviderProps = {
  children: ReactNode;
};

const translations: Record<string, Record<Lang, string>> = {
  // Common
  'common.loading': { ja: '読み込み中...', en: 'Loading...' },
  'common.error': { ja: 'エラーが発生しました', en: 'An error occurred' },
  'common.something_went_wrong': { ja: '何か問題が発生しました', en: 'Something went wrong' },
  'common.try_loading': { ja: '再読み込みをお試しください', en: 'Try loading again' },
  'common.today': { ja: '今日', en: 'Today' },
  'common.yesterday': { ja: '昨日', en: 'Yesterday' },
  'common.follows_you': { ja: 'あなたをフォローしています', en: 'Follows you' },

  // Nav
  'nav.home': { ja: 'ホーム', en: 'Home' },
  'nav.explore': { ja: '探す', en: 'Explore' },
  'nav.notifications': { ja: '通知', en: 'Notifications' },
  'nav.messages': { ja: 'メッセージ', en: 'Messages' },
  'nav.bookmarks': { ja: 'ブックマーク', en: 'Bookmarks' },
  'nav.lists': { ja: 'リスト', en: 'Lists' },
  'nav.profile': { ja: 'プロフィール', en: 'Profile' },
  'nav.tweet': { ja: 'ツイート', en: 'Tweet' },
  'nav.logout': { ja: 'ログアウト', en: 'Log out' },
  'nav.logout_confirm': { ja: 'Twitter からログアウトしますか？', en: 'Log out of Twitter?' },
  'nav.logout_desc': { ja: 'いつでも再度ログインできます。アカウントを切り替えるだけなら、既存アカウントを追加できます。', en: 'You can always log back in. If you just want to switch accounts, you can add an existing account.' },
  'nav.settings': { ja: '設定とプライバシー', en: 'Settings and privacy' },
  'nav.help_center': { ja: 'ヘルプセンター', en: 'Help center' },
  'nav.display': { ja: '表示', en: 'Display' },
  'nav.topics': { ja: 'トピック', en: 'Topics' },
  'nav.twitter_circle': { ja: 'Twitter Circle', en: 'Twitter Circle' },

  // Auth
  'auth.sign_up_google': { ja: 'Google で登録', en: 'Sign up with Google' },
  'auth.sign_up_apple': { ja: 'Apple で登録', en: 'Sign up with Apple' },
  'auth.sign_up_phone_email': { ja: '電話番号またはメールで登録', en: 'Sign up with phone or email' },
  'auth.sign_in': { ja: 'ログイン', en: 'Sign in' },
  'auth.already_have_account': { ja: 'アカウントをお持ちですか？', en: 'Already have an account?' },
  'auth.terms': { ja: '利用規約', en: 'Terms of Service' },
  'auth.privacy': { ja: 'プライバシーポリシー', en: 'Privacy Policy' },
  'auth.cookie_use': { ja: 'Cookie の使用', en: 'Cookie Use' },
  'auth.sign_up_agree': { ja: '登録することで、利用規約およびプライバシーポリシー（Cookie の使用を含む）に同意したことになります。', en: 'By signing up, you agree to the Terms of Service and Privacy Policy, including Cookie Use.' },

  // Home
  'home.title': { ja: 'ホーム / Twitter', en: 'Home / Twitter' },
  'home.whats_happening': { ja: '今起きていること', en: "What's happening?" },
  'home.tweet_your_reply': { ja: '返信をツイート', en: 'Tweet your reply' },
  'home.your_tweet_sent': { ja: 'ツイートを送信しました', en: 'Your Tweet was sent' },
  'home.view': { ja: '表示', en: 'View' },
  'home.pinned_tweet': { ja: 'ピン留めツイート', en: 'Pinned Tweet' },
  'home.replied': { ja: 'リツイートしました', en: 'Retweeted' },
  'home.replying_to': { ja: '返信先:', en: 'Replying to' },
  'home.retweeted': { ja: 'リツイート', en: 'Retweet' },
  'home.undo_retweet': { ja: 'リツイートを元に戻す', en: 'Undo Retweet' },
  'home.like': { ja: 'いいね', en: 'Like' },
  'home.unlike': { ja: 'いいねを解除', en: 'Unlike' },
  'home.copy_link': { ja: 'ツイートのリンクをコピー', en: 'Copy link to Tweet' },
  'home.bookmark': { ja: 'ブックマーク', en: 'Bookmark' },
  'home.remove_bookmark': { ja: 'ブックマークから削除', en: 'Remove Tweet from Bookmarks' },
  'home.added_bookmarks': { ja: 'ブックマークに追加しました', en: 'Tweet added to your Bookmarks' },
  'home.removed_bookmarks': { ja: 'ブックマークから削除しました', en: 'Tweet removed from your bookmarks' },
  'home.copied': { ja: 'クリップボードにコピーしました', en: 'Copied to clipboard' },
  'home.delete_tweet': { ja: 'ツイートを削除しますか？', en: 'Delete Tweet?' },
  'home.delete_desc': { ja: 'これは元に戻せません。プロフィール、フォローしているアカウントのタイムライン、Twitter 検索結果から削除されます。', en: "This can't be undone and it will be removed from your profile, the timeline of any accounts that follow you, and from Twitter search results." },
  'home.delete': { ja: '削除', en: 'Delete' },
  'home.pin_profile': { ja: 'プロフィールにピン留め', en: 'Pin to your profile' },
  'home.unpin_profile': { ja: 'プロフィールからピン留めを外す', en: 'Unpin from profile' },
  'home.follow': { ja: 'フォロー', en: 'Follow' },
  'home.unfollow': { ja: 'フォローを解除', en: 'Unfollow' },
  'home.follow_user': { ja: '@{username} をフォロー', en: 'Follow @{username}' },
  'home.unfollow_user': { ja: '@{username} のフォローを解除', en: 'Unfollow @{username}' },
  'home.analytics': { ja: 'アナリティクス', en: 'Analytics' },
  'home.everyone': { ja: '全員', en: 'Everyone' },
  'home.everyone_can_reply': { ja: '全員が返信可能', en: 'Everyone can reply' },
  'home.discard_tweet': { ja: 'ツイートを破棄しますか？', en: 'Discard Tweet?' },
  'home.discard_desc': { ja: 'これは元に戻せず、下書きを失います。', en: "This can't be undone and you'll lose your draft." },
  'home.discard': { ja: '破棄', en: 'Discard' },
  'home.reset': { ja: 'リセット', en: 'Reset' },
  'home.profile_updated': { ja: 'プロフィールを更新しました', en: 'Profile updated successfully' },
  'home.please_choose_gif_photo': { ja: 'GIF または写真を最大 4 つ選択してください', en: 'Please choose a GIF or photo up to 4' },

  // Search
  'search.title': { ja: '検索 / Twitter', en: 'Search / Twitter' },
  'search.placeholder': { ja: 'Twitter を検索', en: 'Search Twitter' },
  'search.users': { ja: 'ユーザー', en: 'Users' },
  'search.tweets': { ja: 'ツイート', en: 'Tweets' },
  'search.no_users': { ja: 'ユーザーが見つかりません', en: 'No users found' },
  'search.no_tweets': { ja: 'ツイートが見つかりません', en: 'No tweets found' },

  // Hashtag
  'hashtag.trending_in': { ja: '{location} でトレンド', en: 'Trending in {location}' },
  'hashtag.tweets': { ja: 'ツイート', en: 'tweets' },
  'hashtag.show_more': { ja: 'さらに表示', en: 'Show more' },

  // Notifications
  'notifications.title': { ja: '通知 / Twitter', en: 'Notifications / Twitter' },
  'notifications.no_notifications': { ja: '通知はありません', en: 'No notifications' },
  'notifications.mark_read': { ja: '既読にする', en: 'Mark as read' },
  'notifications.like': { ja: 'あなたのツイートにいいねしました', en: 'liked your Tweet' },
  'notifications.retweet': { ja: 'あなたのツイートをリツイートしました', en: 'retweeted your Tweet' },
  'notifications.reply': { ja: 'あなたのツイートに返信しました', en: 'replied to your Tweet' },
  'notifications.follow': { ja: 'あなたをフォローしました', en: 'followed you' },
  'notifications.mention': { ja: 'あなたにメンションしました', en: 'mentioned you' },

  // Messages
  'messages.title': { ja: 'メッセージ / Twitter', en: 'Messages / Twitter' },
  'messages.no_conversation': { ja: '会話を選択してください', en: 'Select a conversation' },
  'messages.send_message': { ja: 'メッセージを送信', en: 'Send a message' },
  'messages.conversation_with': { ja: '{name} との会話', en: 'Conversation with {name}' },

  // Profile
  'profile.edit_profile': { ja: 'プロフィールを編集', en: 'Edit profile' },
  'profile.message': { ja: 'メッセージ', en: 'Message' },
  'profile.switch_professional': { ja: 'プロアカウントに切り替え', en: 'Switch to professional' },
  'profile.account_doesnt_exist': { ja: 'このアカウントは存在しません', en: "This account doesn't exist" },
  'profile.try_searching': { ja: '別のアカウントを検索してみてください。', en: 'Try searching for another.' },
  'profile.tweets': { ja: 'ツイート', en: 'Tweets' },
  'profile.tweets_replies': { ja: 'ツイートと返信', en: 'Tweets & replies' },
  'profile.media': { ja: 'メディア', en: 'Media' },
  'profile.likes': { ja: 'いいね', en: 'Likes' },
  'profile.following': { ja: 'フォロー中', en: 'Following' },
  'profile.followers': { ja: 'フォロワー', en: 'Followers' },
  'profile.no_tweet': { ja: 'ツイートなし', en: 'No Tweet' },
  'profile.no_photo_gif': { ja: '写真・GIF なし', en: 'No Photo & GIF' },
  'profile.no_like': { ja: 'いいねなし', en: 'No Like' },
  'profile.joined': { ja: '参加日: {date}', en: 'Joined {date}' },
  'profile.hasnt_tweeted': { ja: '{username} さんはまだツイートしていません', en: "{username} hasn't tweeted" },
  'profile.when_they_do': { ja: 'ツイートするとここに表示されます。', en: 'When they do, their Tweets will show up here.' },
  'profile.hasnt_liked': { ja: '{username} さんはまだいいねしていません', en: "{username} hasn't liked any Tweets" },
  'profile.when_they_like': { ja: 'いいねするとここに表示されます。', en: 'When they do, those Tweets will show up here.' },
  'profile.hasnt_media': { ja: '{username} さんはまだメディアをツイートしていません', en: "{username} hasn't Tweeted Media" },
  'profile.once_they_do': { ja: 'メディアをツイートするとここに表示されます。', en: 'Once they do, those Tweets will show up here.' },
  'profile.be_in_know': { ja: '情報をキャッチしよう', en: 'Be in the know' },
  'profile.following_desc': { ja: 'アカウントをフォローすると、気になるトピックや人の状況を把握しやすくなります。', en: 'Following accounts is an easy way to curate your timeline and know what is happening with the topics and people you are interested in.' },
  'profile.looking_followers': { ja: 'フォロワーを探していますか？', en: 'Looking for followers?' },
  'profile.followers_desc': { ja: 'フォローされるとここに表示されます。ツイートや他のユーザーとの交流がフォロワー増加につながります。', en: 'When someone follows this account, they will show up here. Tweeting and interacting with others helps boost followers.' },
  'profile.copy_link_profile': { ja: 'プロフィールのリンクをコピー', en: 'Copy link to Profile' },

  // User nav
  'user.tweets': { ja: 'ツイート', en: 'Tweets' },
  'user.tweets_replies': { ja: 'ツイートと返信', en: 'Tweets & replies' },
  'user.media': { ja: 'メディア', en: 'Media' },
  'user.likes': { ja: 'いいね', en: 'Likes' },
  'user.following': { ja: 'フォロー中', en: 'Following' },
  'user.followers': { ja: 'フォロワー', en: 'Followers' },

  // Bookmarks
  'bookmarks.title': { ja: 'ブックマーク / Twitter', en: 'Bookmarks / Twitter' },
  'bookmarks.save_tweets': { ja: '後で見るためにツイートを保存', en: 'Save Tweets for later' },
  'bookmarks.desc': { ja: '見逃したくないツイートはブックマークして、後で簡単に見つけましょう。', en: "Don't let the good ones fly away! Bookmark Tweets to easily find them again in the future." },
  'bookmarks.clear_all': { ja: 'すべてのブックマークを削除しますか？', en: 'Clear all Bookmarks?' },
  'bookmarks.clear_desc': { ja: 'これは元に戻せず、ブックマークに追加したすべてのツイートが削除されます。', en: "This can't be undone and you'll remove all Tweets you've added to your Bookmarks." },
  'bookmarks.clear': { ja: 'すべて削除', en: 'Clear' },
  'bookmarks.clear_bookmarks': { ja: 'ブックマークをクリア', en: 'Clear bookmarks' },
  'bookmarks.success': { ja: 'すべてのブックマークを正常に削除しました', en: 'Successfully cleared all bookmarks' },

  // Trends
  'trends.title': { ja: 'トレンド / Twitter', en: 'Trends / Twitter' },
  'trends.trends_for_you': { ja: 'あなたへのトレンド', en: 'Trends for you' },
  'trends.settings': { ja: '設定', en: 'Settings' },

  // Update username
  'username.what_call_you': { ja: 'ユーザー名は何にしますか？', en: 'What should we call you?' },
  'username.desc_new': { ja: 'ユーザー名は固有です。後からいつでも変更できます。', en: 'Your @username is unique. You can always change it later.' },
  'username.desc_change': { ja: 'ユーザー名を変更しますか？', en: 'Change your username?' },
  'username.desc_change2': { ja: 'ユーザー名は固有です。ここでいつでも変更できます。', en: 'Your @username is unique. You can always change it here again.' },
  'username.skip': { ja: 'スキップ', en: 'Skip' },
  'username.cancel': { ja: 'キャンセル', en: 'Cancel' },
  'username.set_username': { ja: 'ユーザー名を設定', en: 'Set username' },
  'username.taken': { ja: 'このユーザー名は既に使用されています。別のユーザー名を選んでください。', en: 'This username has been taken. Please choose another.' },
  'username.success': { ja: 'ユーザー名を更新しました', en: 'Username updated successfully' },
  'username.username_too_short': { ja: 'ユーザー名は 4 文字以上にしてください。', en: 'Your username must be longer than 4 characters.' },
  'username.username_too_long': { ja: 'ユーザー名は 15 文字以内にしてください。', en: 'Your username must be shorter than 15 characters.' },
  'username.username_invalid_chars': { ja: 'ユーザー名には英字、数字、_ のみ使用できます。', en: "Your username can only contain letters, numbers and '_'." },
  'username.username_include_letter': { ja: '数字以外の文字を含めてください。', en: 'Include a non-number character.' },
  'username.username_current': { ja: 'これは現在のユーザー名です。', en: 'This is your current username.' },

  // Edit profile modal
  'edit_profile.title': { ja: 'プロフィールを編集', en: 'Edit profile' },
  'edit_profile.reset': { ja: 'リセット', en: 'Reset' },
  'edit_profile.save': { ja: '保存', en: 'Save' },
  'edit_profile.add_photo': { ja: '写真を追加', en: 'Add photo' },
  'edit_profile.remove_photo': { ja: '写真を削除', en: 'Remove photo' },
  'edit_profile.name': { ja: '名前', en: 'Name' },
  'edit_profile.bio': { ja: '自己紹介', en: 'Bio' },
  'edit_profile.location': { ja: '地域', en: 'Location' },
  'edit_profile.website': { ja: 'ウェブサイト', en: 'Website' },
  'edit_profile.name_blank': { ja: '名前は空にできません', en: "Name can't be blank" },

  // Display modal
  'display.customize': { ja: '表示をカスタマイズ', en: 'Customize your view' },
  'display.desc': { ja: 'これらの設定はこのブラウザのすべての Twitter アカウントに適用されます。', en: 'These settings affect all the Twitter accounts on this browser.' },
  'display.color': { ja: '色', en: 'Color' },
  'display.background': { ja: '背景', en: 'Background' },
  'display.done': { ja: '完了', en: 'Done' },
  'display.theme_light': { ja: '既定', en: 'Default' },
  'display.theme_dim': { ja: 'ディム', en: 'Dim' },
  'display.theme_dark': { ja: 'ライツアウト', en: 'Lights out' },

  // Sidebar mobile
  'sidebar.account_info': { ja: 'アカウント情報', en: 'Account info' },
  'sidebar.profile': { ja: 'プロフィール', en: 'Profile' },
  'sidebar.settings_privacy': { ja: '設定とプライバシー', en: 'Settings and privacy' },
  'sidebar.help_center': { ja: 'ヘルプセンター', en: 'Help center' },

  // Date
  'date.now': { ja: 'いま', en: 'now' },

  // User card
  'user_card.follows_you': { ja: 'フォロー中', en: 'Follows you' },

  // Tweet stats modal
  'tweet_stats.liked_by': { ja: 'いいねしたユーザー', en: 'Liked by' },
  'tweet_stats.retweeted_by': { ja: 'リツイートしたユーザー', en: 'Retweeted by' },
  'tweet_stats.reply': { ja: '返信', en: 'Reply' },
  'tweet_stats.replies': { ja: '返信', en: 'replies' },
  'tweet_stats.retweet': { ja: 'リツイート', en: 'Retweet' },
  'tweet_stats.retweets': { ja: 'リツイート', en: 'retweets' },
  'tweet_stats.like': { ja: 'いいね', en: 'Like' },
  'tweet_stats.likes': { ja: 'いいね', en: 'likes' },

  // 404
  '404.title': { ja: 'ページが見つかりません / Twitter', en: 'Page not found / Twitter' },
  '404.desc': { ja: 'お探しのページが見つかりませんでした。', en: 'Sorry we couldn’t find the page you were looking for.' },

  // Login footer
  'footer.about': { ja: 'About', en: 'About' },
  'footer.help_center': { ja: 'ヘルプセンター', en: 'Help Center' },
  'footer.privacy': { ja: 'プライバシーポリシー', en: 'Privacy Policy' },
  'footer.cookie': { ja: 'Cookie ポリシー', en: 'Cookie Policy' },
  'footer.accessibility': { ja: 'アクセシビリティ', en: 'Accessibility' },
  'footer.ads_info': { ja: '広告情報', en: 'Ads Info' },
  'footer.blog': { ja: 'ブログ', en: 'Blog' },
  'footer.status': { ja: 'ステータス', en: 'Status' },
  'footer.careers': { ja: '採用情報', en: 'Careers' },
  'footer.brand': { ja: 'ブランドリソース', en: 'Brand Resources' },
  'footer.advertising': { ja: '広告', en: 'Advertising' },
  'footer.marketing': { ja: 'マーケティング', en: 'Marketing' },
  'footer.business': { ja: 'Twitter for Business', en: 'Twitter for Business' },
  'footer.developers': { ja: 'デベロッパー', en: 'Developers' },
  'footer.directory': { ja: 'ディレクトリ', en: 'Directory' },
  'footer.settings': { ja: '設定', en: 'Settings' },
  'footer.copyright': { ja: '© 2022 Twitter, Inc.', en: '© 2022 Twitter, Inc.' },

  // Aside footer
  'footer_terms': { ja: '利用規約', en: 'Terms of Service' },
  'footer_privacy': { ja: 'プライバシーポリシー', en: 'Privacy Policy' },
  'footer_cookie': { ja: 'Cookie ポリシー', en: 'Cookie Policy' },
  'footer_accessibility': { ja: 'アクセシビリティ', en: 'Accessibility' },
  'footer_ads': { ja: '広告情報', en: 'Ads Info' }
};

function setInitialLang(): Lang {
  if (typeof window === 'undefined') return 'ja';

  const savedLang = localStorage.getItem('lang') as Lang | null;
  if (savedLang === 'ja' || savedLang === 'en') return savedLang;

  const browserLang = navigator.language.startsWith('ja') ? 'ja' : 'en';
  return browserLang;
}

export function LangContextProvider({ children }: LangContextProviderProps): JSX.Element {
  const { user } = useAuth();
  const [lang, setLangState] = useState<Lang>(setInitialLang);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    localStorage.setItem('lang', lang);
    if (user) {
      void updateUserData(user.id, { lang } as never);
    }
  }, [user, lang]);

  const setLang = useCallback((nextLang: Lang): void => {
    setLangState(nextLang);
  }, []);

  const t = useCallback((key: string): string => {
    return translations[key]?.[lang] ?? translations[key]?.['en'] ?? key;
  }, [lang]);

  const value: LangContext = {
    lang,
    setLang,
    t
  };

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContext {
  const context = useContext(LangContext);
  if (!context)
    throw new Error('useLang must be used within a LangContextProvider');
  return context;
}
