import { getResponse } from "msw";
import { handlers } from "./handlers";

/*
  The MSW handlers behind a real port, so Next.js (server and browser) can call
  them like the real API:   MOCK_API_PORT=4199 bun run mock:api
*/

const PORT = Number(process.env.MOCK_API_PORT ?? "4046");

export function startMockApi(port = PORT) {
  return Bun.serve({
    port,
    async fetch(request) {
      const response = await getResponse(handlers, request);
      return response ?? Response.json({ error: { code: "not_found", message: "No mock for this route", requestId: "mock-req" } }, { status: 404 });
    },
  });
}

if (import.meta.main) {
  const server = startMockApi();
  process.stdout.write(`Mock API on http://localhost:${server.port}\n`);
}
