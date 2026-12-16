import { useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';
import SessionSelector from '../components/technical/SessionSelector';
import SessionSheet from '../components/technical/SessionSheet';
import socketService from '../services/socket';
import { PageHeader } from '../components/ui/PageHeader';
import { Card } from '../components/ui/Card';

export default function TechnicalPanel() {
  const [selectedSession, setSelectedSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    fetchSessions();
    socketService.connect();
    return () => socketService.disconnect();
  }, []);

  const fetchSessions = async () => {
    try {
      const response = await api.get('/sessions');
      setSessions(response.data.data || []);
    } catch (error) {
      toast.error('Failed to load sessions');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  if (!selectedSession) {
    return (
      <div>
        <PageHeader title="Technical Panel" subtitle="Competition sheet management system" />
        <Card className="p-8">
          <SessionSelector sessions={sessions} onSelectSession={setSelectedSession} loading={loading} />
        </Card>
      </div>
    );
  }

  return (
    <div className={isFullscreen ? 'fixed inset-0 z-50 bg-white dark:bg-neutral-900 overflow-auto' : ''}>
      <SessionSheet
        session={selectedSession}
        onBack={() => setSelectedSession(null)}
        onToggleFullscreen={handleToggleFullscreen}
        isFullscreen={isFullscreen}
      />
    </div>
  );
}
