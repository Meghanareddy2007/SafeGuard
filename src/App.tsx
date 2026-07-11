import React from 'react';
import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { Auth } from './components/Auth';
import { Layout } from './components/Layout';
import { SOS } from './components/SOS';
import { Contacts } from './components/Contacts';
import { Devices } from './components/devices';
import { Location } from './components/location';
import { History } from './components/history';
import { Profile } from './components/profile';
import { SafeRoute } from './components/SafeRoute';
import { VoiceSOS } from './components/VoiceSOS';
import { FakeCall } from './components/FakeCall';
import { ShakeSOS } from './components/ShakeSOS';
import { CheckInTimer } from './components/CheckInTimer';
import { TrustedCircle } from './components/TrustedCircle';
import { DangerZoneMap } from './components/DangerZoneMap';
function AppContent() {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState('sos');

  useEffect(() => {
    if (user) {
      setCurrentPage('sos');
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-400 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading SafeGuard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Auth />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'sos':
        return <SOS />;
      case 'contacts':
        return <Contacts />;
      case 'devices':
        return <Devices />;
      case 'location':
        return <Location />;
      case 'history':
        return <History />;
      case 'profile':
        return <Profile />;
      case 'saferoute':
        return <SafeRoute />;
      case 'voicesos':
        return <VoiceSOS />;
      case 'fakecall': 
        return <FakeCall />;
      case 'shake': 
        return <ShakeSOS />;
      case 'checkin': 
        return <CheckInTimer />;
      case 'circle': 
        return <TrustedCircle />;
      case 'dangermap': 
        return <DangerZoneMap />;
      default:
        return <SOS />;
    }
  };

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
