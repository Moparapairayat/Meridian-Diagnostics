import { Fragment } from 'react';
import { parseMarkdown, type Inline } from '@/lib/knowledge/markdown';

function Runs({ parts }: { parts: Inline[] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.bold ? (
          <strong key={i} className="font-semibold text-ink">
            {p.text}
          </strong>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}

/**
 * Renders a Knowledge Hub article. Text is only ever passed to React as
 * children, so it is escaped; raw HTML in an article shows as plain text.
 */
export function Markdown({ source, lang = 'en' }: { source: string; lang?: 'en' | 'bn' }) {
  const blocks = parseMarkdown(source);
  // Bangla steps are numbered ১, ২, ৩ (CSS counter style "bengali").
  const olStyle = lang === 'bn' ? '[list-style-type:bengali]' : 'list-decimal';
  return (
    <div lang={lang} className="space-y-4 text-[1rem] leading-relaxed text-ink-2">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case 'heading':
            return b.level === 2 ? (
              <h2 key={i} className="pt-2 text-lg font-semibold text-ink">
                <Runs parts={b.content} />
              </h2>
            ) : (
              <h3 key={i} className="pt-1 text-base font-semibold text-ink">
                <Runs parts={b.content} />
              </h3>
            );
          case 'ul':
            return (
              <ul key={i} className="list-disc space-y-1.5 pl-6 marker:text-primary">
                {b.items.map((item, j) => (
                  <li key={j}>
                    <Runs parts={item} />
                  </li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={i} className={`${olStyle} space-y-1.5 pl-6 marker:font-semibold marker:text-primary`}>
                {b.items.map((item, j) => (
                  <li key={j}>
                    <Runs parts={item} />
                  </li>
                ))}
              </ol>
            );
          default:
            return (
              <p key={i}>
                <Runs parts={b.content} />
              </p>
            );
        }
      })}
    </div>
  );
}
