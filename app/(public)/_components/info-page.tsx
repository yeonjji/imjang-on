import type * as React from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { Section } from '@/components/ui/section';
import { Block } from '@/components/ui/block';
import { cn } from '@/lib/cn';

/** 읽는 문단·목록 공통 */
export const infoText = 'text-[15px] leading-relaxed text-ink';

export interface InfoHeaderProps {
  title: string;
  description?: React.ReactNode;
  meta?: React.ReactNode;
}

export function InfoHeader({ title, description, meta }: InfoHeaderProps) {
  return (
    <PageHeader
      title={title}
      description={
        description || meta ? (
          <>
            {description}
            {meta ? (
              <span className={cn(description && 'mt-1.5', 'block text-[13px] font-medium text-muted')}>{meta}</span>
            ) : null}
          </>
        ) : undefined
      }
    />
  );
}

export interface InfoPageProps extends InfoHeaderProps {
  children: React.ReactNode;
}

export function InfoPage({ children, ...header }: InfoPageProps) {
  return (
    <>
      <InfoHeader {...header} />
      <article className="mx-auto max-w-[1180px] pb-16 md:px-6">
        <div className="min-w-0 md:max-w-[760px]">{children}</div>
      </article>
    </>
  );
}

export function InfoSection({ id, title, children }: { id: string; title: React.ReactNode; children: React.ReactNode }) {
  return (
    <Section id={id} titleId={`${id}-h`} title={title} className="md:mt-8">
      <Block className="md:px-6 md:py-5">{children}</Block>
    </Section>
  );
}
