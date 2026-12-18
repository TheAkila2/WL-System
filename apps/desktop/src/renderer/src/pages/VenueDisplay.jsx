import { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import api from '../services/api';
import SessionSheet from '../components/technical/SessionSheet';

const POLL_MS = 3000;

// Standalone, chrome-free page meant to fill a whole second screen/projector.
// Opened once (from the Technical Panel's session list, not per-session) and
// left running all day - it follows whichever session the Technical Panel
// marks "active" (the pre-existing Display button), the same way the web
// version's display screens always track competitions.active_session_id
// rather than being pinned to one session's URL.
export default function VenueDisplay() {
  const { view } = useParams(); // 'scoreboard' | 'intro'
  const [searchParams] = useSearchParams();
  const compact = searchParams.get('compact') === '1';
  const [session, setSession] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const activeSessionIdRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      try {
        const competitionRes = await api.get('/competitions/current');
        const activeSessionId = competitionRes.data?.data?.active_session_id;
        if (!activeSessionId) {
          if (!cancelled) setSession(null);
          activeSessionIdRef.current = null;
          return;
        }
        // Always re-fetch, not just when the active session changes - the
        // same session's screen-state fields (default screen/timer/intro
        // toggles) change constantly and need to keep propagating here.
        activeSessionIdRef.current = activeSessionId;
        const sessionRes = await api.get(`/sessions/${activeSessionId}`);
        if (!cancelled) setSession(sessionRes.data.data);
      } catch {
        // Offline/transient - keep showing whatever was last loaded.
      }
    }

    poll();
    const interval = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    // Compact mode is an in-page preview card embed (see IntroPreviewCard),
    // not a real standalone display window - never try to take over the OS
    // fullscreen state from inside someone else's page.
    if (compact) return;
    document.documentElement.requestFullscreen().catch(() => {});
  }, [compact]);

  if (!session) {
    return <div className="h-screen w-screen bg-black" />;
  }

  return (
    <SessionSheet
      session={session}
      readOnly
      venueView={view === 'intro' ? 'intro' : 'scoreboard'}
      isFullscreen={isFullscreen}
      onToggleFullscreen={handleToggleFullscreen}
      compact={compact}
    />
  );
}
