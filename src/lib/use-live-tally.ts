import { useEffect, useState } from "react";
import { emptyTally, type Tally } from "./poll";
import { fetchTally, subscribePollUpdates } from "./poll-api";

/**
 * Live poll tally backed by Supabase Realtime doorbell broadcasts.
 * Coalesces rapid bursts, refetches on reconnect/tab focus, and keeps a fallback poll interval.
 */
export function useLiveTally(liveEnabled = true): { tally: Tally; live: boolean } {
  const [tally, setTally] = useState<Tally>(emptyTally);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let alive = true;
    let inFlight = false;
    let pending = false;
    let throttleTimer: ReturnType<typeof setTimeout> | null = null;
    let hadSubscribed = false;

    const load = () => {
      if (!alive) return;
      if (inFlight) {
        pending = true;
        return;
      }
      inFlight = true;
      fetchTally()
        .then((next) => {
          if (alive) setTally(next);
        })
        .catch(() => {})
        .finally(() => {
          inFlight = false;
          if (pending && alive) {
            pending = false;
            scheduleLoad();
          }
        });
    };

    const scheduleLoad = () => {
      if (!alive || throttleTimer !== null) return;
      throttleTimer = setTimeout(() => {
        throttleTimer = null;
        load();
      }, 150);
    };

    load();
    if (!liveEnabled) {
      setLive(false);
      return () => {
        alive = false;
      };
    }

    const unsubscribe = subscribePollUpdates(scheduleLoad, (status) => {
      if (!alive) return;
      if (status === "SUBSCRIBED") {
        setLive(true);
        if (hadSubscribed) load();
        hadSubscribed = true;
      } else {
        setLive(false);
      }
    });

    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      alive = false;
      if (throttleTimer !== null) clearTimeout(throttleTimer);
      document.removeEventListener("visibilitychange", onVisible);
      unsubscribe();
    };
  }, [liveEnabled]);

  // Safety-net polling: infrequent while Realtime is connected, faster if WebSockets are blocked.
  useEffect(() => {
    if (!liveEnabled) return;
    let alive = true;
    const intervalMs = live ? 15000 : 4000;
    const id = setInterval(() => {
      fetchTally()
        .then((next) => {
          if (alive) setTally(next);
        })
        .catch(() => {});
    }, intervalMs);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [liveEnabled, live]);

  return { tally, live };
}