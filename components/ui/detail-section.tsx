import type * as React from 'react';
import { cn } from '@/lib/cn';
import { Block } from './block';
import { Section } from './section';

export interface DetailSectionProps {
  id?: string;
  titleId: string;
  title: React.ReactNode;
  caption?: React.ReactNode;
  action?: React.ReactNode;
  bodyClassName?: string;
  ref?: React.Ref<HTMLElement>;
  children: React.ReactNode;
}

export function DetailSection({ id, titleId, title, caption, action, bodyClassName, ref, children }: DetailSectionProps) {
  return (
    <Section
      ref={ref}
      id={id}
      titleId={titleId}
      title={title}
      caption={caption}
      action={action}
      actionClassName="max-md:ml-0 max-md:w-full"
      className="md:mt-9 md:first:mt-0"
    >
      <Block className={cn('md:p-6', bodyClassName)}>{children}</Block>
    </Section>
  );
}
