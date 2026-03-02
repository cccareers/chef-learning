import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { LessonMetadata } from '~/lib/learning/types';

interface LessonPanelProps {
  metadata: LessonMetadata;
  markdown: string;
}

export function LessonPanel({ metadata, markdown }: LessonPanelProps) {
  return (
    <section className="flex h-full min-h-0 flex-col rounded-lg border bg-bolt-elements-background-depth-2">
      <header className="border-b px-4 py-3">
        <h1 className="font-display text-xl font-semibold text-content-primary">{metadata.title}</h1>
        <p className="text-xs text-content-secondary">
          {metadata.difficulty} · {metadata.estimatedMinutes} min · v{metadata.version}
        </p>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 text-sm text-content-primary">
        <article className="prose prose-sm max-w-none dark:prose-invert">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
        </article>
      </div>
    </section>
  );
}
