import { ShellFromSnapshot, StubPage } from '@/components/shell/stub-page';

export default function OnboardingPage() {
  return (
    <ShellFromSnapshot>
      <StubPage
        title="Onboarding and Adoption"
        description="Enablement resources, Academy courses, and event implementation progress."
      />
    </ShellFromSnapshot>
  );
}
