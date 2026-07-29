import { ShellFromSnapshot, StubPage } from '@/components/shell/stub-page';

export default function SuccessPage() {
  return (
    <ShellFromSnapshot>
      <StubPage
        title="Success and Support"
        description="Success planning, and support and escalation paths."
      />
    </ShellFromSnapshot>
  );
}
