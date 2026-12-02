import { Suspense } from 'react';
import { AlertsView } from '@/components/workspace/AlertsView';

export default function DemoAlertsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading alerts...</div>}>
      <AlertsView />
    </Suspense>
  );
}
