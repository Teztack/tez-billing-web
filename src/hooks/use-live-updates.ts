"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { apiPath } from "@/lib/api-client";

/*
  Live updates (the API's GET …/account/events, Server-Sent Events): when someone
  changes something — here, in another tab, or in the mobile app — the data on
  screen is refetched. Events carry ids only; the refetch goes through the normal
  routes. "ready" is sent on every (re)connect: refresh, events may have been missed.
  EventSource reconnects by itself when the server ends a stream.

  Refetches the active queries only. To be finer-grained, match event.targetType
  against your query keys.
*/

export interface LiveEvent {
  type: string;
  targetType: string;
  targetId: string;
  at: string;
}

export function useLiveUpdates(slug: string, onEvent?: (event: LiveEvent) => void): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (typeof EventSource === "undefined") return undefined;
    const source = new EventSource(apiPath(slug, "account", "/events"), { withCredentials: true });
    const refresh = () => void queryClient.invalidateQueries({ refetchType: "active" });
    const onChange = (message: MessageEvent<string>) => {
      try {
        onEvent?.(JSON.parse(message.data) as LiveEvent);
      } catch {
        // a malformed event still means "something changed"
      }
      refresh();
    };
    source.addEventListener("ready", refresh);
    source.addEventListener("change", onChange);
    return () => source.close();
  }, [slug, queryClient, onEvent]);
}
