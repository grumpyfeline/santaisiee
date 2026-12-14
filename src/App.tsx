/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SantaiSieProvider, useSantaiSie } from './context/SantaiSieContext';
import { LandingPage } from './components/LandingPage';
import { AuthPage } from './components/AuthPage';
import { CapacityMonitoringPage } from './components/CapacityMonitoringPage';
import { VenueDiagramCrowdPage } from './components/VenueDiagramCrowdPage';
import { CrowdQueueMonitoringPage } from './components/CrowdQueueMonitoringPage';
import { StaffOperationsPage } from './components/StaffOperationsPage';

function SantaiSieRouter() {
  const { route } = useSantaiSie();

  switch (route) {
    case 'auth':
      return <AuthPage />;
    case 'capacity':
      return <CapacityMonitoringPage />;
    case 'venue-diagram':
      return <VenueDiagramCrowdPage />;
    case 'crowd-queue':
      return <CrowdQueueMonitoringPage />;
    case 'staff':
      return <StaffOperationsPage />;
    case 'landing':
    default:
      return <LandingPage />;
  }
}

export default function App() {
  return (
    <SantaiSieProvider>
      <SantaiSieRouter />
    </SantaiSieProvider>
  );
}
