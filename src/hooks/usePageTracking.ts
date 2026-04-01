import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const SESSION_KEY = "nexus_tracking_session";
const DEBOUNCE_MS = 800;

function getSessionId(): string {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export const usePageTracking = () => {
  const location = useLocation();
  const lastPath = useRef("");
  const timerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (navigator.doNotTrack === "1") return;

    const path = location.pathname;
    if (path === lastPath.current) return;
    lastPath.current = path;

    // Debounce rapid navigations (e.g. redirects)
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const sessionId = getSessionId();
      supabase.functions.invoke("track-pageview", {
        body: { path, referrer: document.referrer || null, session_id: sessionId },
      }).catch(() => {});
    }, DEBOUNCE_MS);

    return () => clearTimeout(timerRef.current);
  }, [location.pathname]);
};
