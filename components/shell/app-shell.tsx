import { AppHeader } from '@/components/shell/app-header';
import { PillarNav } from '@/components/shell/pillar-nav';

interface AppShellProps {
  projectName: string;
  collectedAt: string;
  children: React.ReactNode;
}

export function AppShell({ projectName, collectedAt, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-br-page text-br-ink">
      <AppHeader projectName={projectName} collectedAt={collectedAt} />
      <PillarNav />
      <main className="mx-auto w-full max-w-content px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
