import React from 'react';
import { useKabmeet } from '../../context/KabmeetContext';
import { buildPath, type AppRoute } from '../../lib/routes';

export interface PageTarget {
  to: AppRoute;
  sessionId?: string;
  communitySlug?: string | null;
  eventSlug?: string | null;
  section?: string | null;
}

/** A link to a page of the site. It opens in place, and in a new tab with Ctrl or the middle button, like every link. */
export function PageLink({
  to,
  sessionId,
  communitySlug = null,
  eventSlug = null,
  section = null,
  onClick,
  children,
  ...rest
}: PageTarget & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { navigate } = useKabmeet();
  return (
    <a
      {...rest}
      href={buildPath(to, { sessionId, communitySlug, eventSlug, section })}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        navigate(to, { sessionId, communitySlug, eventSlug, section });
      }}
    >
      {children}
    </a>
  );
}
