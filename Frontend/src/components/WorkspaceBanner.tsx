import type { ReactNode } from 'react';

interface WorkspaceBannerProps {
  section: string;
  title: string;
  children?: ReactNode;
}

export default function WorkspaceBanner({ section, title, children }: WorkspaceBannerProps) {
  return (
    <header className="workspace-banner">
      <div><p className="eyebrow">{section}</p><h1>{title}</h1></div>
      {children}
    </header>
  );
}
