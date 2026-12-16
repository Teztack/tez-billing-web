import { setupServer } from "msw/node";
import { handlers } from "@/mocks/handlers";

/** The mock API for unit tests. Override per test with server.use(http.get(...)). */
export const server = setupServer(...handlers);
