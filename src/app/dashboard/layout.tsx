import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth/session';
import { WorkspaceProvider } from '@/components/workspace/WorkspaceProvider';
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession();
  if (!session) {
    redirect('/auth/sign-in');
  }
  if (!session.activeOrganization) {
    redirect('/onboarding');
  }

  return (
    <WorkspaceProvider mode="authenticated">
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceProvider>
  );
}
