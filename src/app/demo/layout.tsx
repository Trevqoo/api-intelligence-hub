import React from 'react';
import { WorkspaceProvider } from '@/components/workspace/WorkspaceProvider';
import { WorkspaceShell } from '@/components/workspace/WorkspaceShell';

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceProvider mode="demo">
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceProvider>
  );
}
