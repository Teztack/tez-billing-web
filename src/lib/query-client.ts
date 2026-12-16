import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";

/*
  One QueryClient per browser tab (and per request on the server).
  Data stays fresh for a minute; 4xx answers are not retried (they won't change).
*/

const STALE_MS = 60_000;
const MAX_RETRIES = 2;

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_MS,
        refetchOnWindowFocus: false,
        retry: (failures, error) => !(error instanceof ApiError && error.status < 500) && failures < MAX_RETRIES,
      },
    },
  });
}
