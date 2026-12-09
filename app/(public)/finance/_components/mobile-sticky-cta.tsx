import type * as React from 'react';

export function MobileStickyCta({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 mt-2.5 border-t border-line bg-surface px-4 pb-3.5 pt-2.5 lg:hidden">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-field bg-brand px-4 py-3.5 text-center text-[15px] font-bold text-white hover:bg-brand-strong"
      >
        {children}
      </a>
    </div>
  );
}
