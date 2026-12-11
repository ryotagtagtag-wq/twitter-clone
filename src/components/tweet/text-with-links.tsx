import Link from 'next/link';
import cn from 'clsx';

type TextWithLinksProps = {
  text: string;
  className?: string;
};

export function TextWithLinks({ text, className }: TextWithLinksProps): JSX.Element {
  const parts: Array<{ type: 'text' | 'hashtag' | 'mention'; value: string }> = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const regexes = [
    { regex: /#([\w_]+)/gi, type: 'hashtag' as const },
    { regex: /@([\w_]+)/g, type: 'mention' as const }
  ];

  const allMatches: Array<{ index: number; end: number; type: string; value: string }> = [];

  for (const { regex, type } of regexes) {
    regex.lastIndex = 0;
    while ((match = regex.exec(text)) !== null) {
      allMatches.push({
        index: match.index,
        end: regex.lastIndex,
        type,
        value: match[0]
      });
    }
  }

  allMatches.sort((a, b) => a.index - b.index);

  for (const m of allMatches) {
    if (m.index > lastIndex)
      parts.push({ type: 'text', value: text.slice(lastIndex, m.index) });
    parts.push({ type: m.type as 'hashtag' | 'mention', value: m.value });
    lastIndex = m.end;
  }

  if (lastIndex < text.length)
    parts.push({ type: 'text', value: text.slice(lastIndex) });

  return (
    <p className={cn('whitespace-pre-line break-words', className)}>
      {parts.map((part, i) => {
        if (part.type === 'text')
          return <span key={i}>{part.value}</span>;
        if (part.type === 'hashtag') {
          const tag = part.value.slice(1);
          return (
            <Link key={i} href={`/hashtag/${tag}`}>
              <a className='custom-underline text-main-accent'>
                #{tag}
              </a>
            </Link>
          );
        }
        const username = part.value.slice(1);
        return (
          <Link key={i} href={`/user/${username}`}>
            <a className='custom-underline text-main-accent'>
              @{username}
            </a>
          </Link>
        );
      })}
    </p>
  );
}
