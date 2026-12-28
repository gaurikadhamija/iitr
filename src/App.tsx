import { MotionConfig } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { AppShell } from './components/layout/AppShell';
import { GuidedTour } from './components/tour/GuidedTour';
import { HelpAssistantWidget } from './components/assistant/HelpAssistantWidget';
import { ToastContainer } from './components/ui/ToastContainer';
import { WarmBackground } from './components/ui/WarmBackground';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { ExploreServicesPage } from './pages/ExploreServicesPage';
import { ServiceFinderPage } from './pages/ServiceFinderPage';
import { ApplicationWizardPage } from './pages/ApplicationWizardPage';
import { MyApplicationsPage } from './pages/MyApplicationsPage';
import { DocumentCentrePage } from './pages/DocumentCentrePage';
import { PaymentsPage } from './pages/PaymentsPage';
import { AppointmentsPage } from './pages/AppointmentsPage';
import { RtoVisitAssistantPage } from './pages/RtoVisitAssistantPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { LicenceJourneyPage } from './pages/LicenceJourneyPage';
import { HelpSupportPage } from './pages/HelpSupportPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';

function DriveEaseRouter() {
  const { currentPage } = useApp();

  switch (currentPage) {
    case 'home':
      return <HomePage />;
    case 'services':
      return <ExploreServicesPage />;
    case 'service-finder':
      return <ServiceFinderPage />;
    case 'apply':
      return <ApplicationWizardPage />;
    case 'applications':
      return <MyApplicationsPage />;
    case 'documents':
      return <DocumentCentrePage />;
    case 'payments':
      return <PaymentsPage />;
    case 'appointments':
      return <AppointmentsPage />;
    case 'rto-assistant':
      return <RtoVisitAssistantPage />;
    case 'notifications':
      return <NotificationsPage />;
    case 'journey':
      return <LicenceJourneyPage />;
    case 'help':
      return <HelpSupportPage />;
    case 'settings':
      return <ProfileSettingsPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppProvider>
          <WarmBackground />
          <AppShell>
            <DriveEaseRouter />
          </AppShell>
          <GuidedTour />
          <HelpAssistantWidget />
          <ToastContainer />
        </AppProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
