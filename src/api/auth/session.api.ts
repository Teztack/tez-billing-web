import { request } from "@/lib/api-client";

/* Login endpoints (Better Auth on the API, reached through the /api proxy). */

export interface SessionUser {
  id: string;
  name: string;
  email: string;
}

export const getSession = () => request<{ user: SessionUser } | null>("/api/auth/get-session");

export const signIn = (email: string, password: string) =>
  request<{ user: SessionUser }>("/api/auth/sign-in/email", { method: "POST", body: JSON.stringify({ email, password }) });

export const signOut = () => request<{ success: boolean }>("/api/auth/sign-out", { method: "POST", body: "{}" });

/** Always answers the same, whether or not the email has an account. `redirectTo`: this site's /reset-password page. */
export const requestPasswordReset = (email: string, redirectTo: string) =>
  request<{ status: boolean }>("/api/auth/request-password-reset", { method: "POST", body: JSON.stringify({ email, redirectTo }) });

export const resetPassword = (token: string, newPassword: string) =>
  request<{ status: boolean }>("/api/auth/reset-password", { method: "POST", body: JSON.stringify({ token, newPassword }) });
