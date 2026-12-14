import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import LandingPage from './components/LandingPage';
import AuthModal from './components/AuthModal';
import DashboardLayout from './components/DashboardLayout';
import OverviewModule from './components/modules/OverviewModule';
import EventsModule from './components/modules/EventsModule';
import TimetableModule from './components/modules/TimetableModule';
import AcademicsModule from './components/modules/AcademicsModule';
import ExamsModule from './components/modules/ExamsModule';
import LibraryModule from './components/modules/LibraryModule';
import ComplaintsModule from './components/modules/ComplaintsModule';
import AccountsNoticesModule from './components/modules/AccountsNoticesModule';
import AIRescheduleModule from './components/modules/AIRescheduleModule';
import {
  StudentFreePeriodsModule,
  AvailableRoomsModule,
} from './components/modules/LecturerToolsModule';
import DigitalTwin3D from './components/modules/DigitalTwin3D';
import SimulationModule from './components/modules/SimulationModule';
import EmergencyModule from './components/modules/EmergencyModule';

export default function App() {
  const { user, loading, login } = useApp();
  const [authModalMode, setAuthModalMode] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');

  const handleQuickDemo = async (role, targetTab = 'overview') => {
    const emailMap = {
      admin: 'admin@ubdtce.edu.in',
      lecturer: 'rajeshwari.cse@ubdtce.edu.in',
      student: 'aarav.4bd22cs001@ubdtce.edu.in',
    };
    await login(emailMap[role], 'password123');
    setActiveTab(targetTab);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-mono text-slate-400">Initializing CAMPUS CREW...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage
          onOpenAuth={(mode) => setAuthModalMode(mode)}
          onQuickDemo={handleQuickDemo}
        />
        {authModalMode && (
          <AuthModal initialMode={authModalMode} onClose={() => setAuthModalMode(null)} />
        )}
      </>
    );
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewModule onNavigate={setActiveTab} />;
      case 'events':
        return <EventsModule />;
      case 'timetables':
      case 'timetable':
        return <TimetableModule mode="standard" />;
      case 'my-timetable':
        return <TimetableModule mode="lecturer-personal" />;
      case 'academics':
        return <AcademicsModule />;
      case 'exams':
        return <ExamsModule />;
      case 'library':
        return <LibraryModule />;
      case 'complaints':
        return <ComplaintsModule />;
      case 'accounts':
        return <AccountsNoticesModule />;
      case 'ai-reschedule':
      case 'unavailability':
        return <AIRescheduleModule />;
      case 'free-periods':
        return <StudentFreePeriodsModule />;
      case 'rooms':
        return <AvailableRoomsModule />;
      case 'digital-twin':
        return <DigitalTwin3D />;
      case 'simulation':
        return <SimulationModule />;
      case 'emergency':
        return <EmergencyModule />;
      default:
        return <OverviewModule onNavigate={setActiveTab} />;
    }
  };

  return (
    <DashboardLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {renderTab()}
    </DashboardLayout>
  );
}
