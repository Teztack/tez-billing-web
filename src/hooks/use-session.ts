"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSession, requestPasswordReset, resetPassword, signIn, signOut } from "@/api/auth/session.api";

const KEY = ["session"] as const;

/** @public */
export const useSession = () => useQuery({ queryKey: KEY, queryFn: getSession });

export function useSignIn() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (v: { email: string; password: string }) => signIn(v.email, v.password),
    onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
  });
}

/** @public */
export function useSignOut() {
  const client = useQueryClient();
  return useMutation({ mutationFn: signOut, onSuccess: () => client.clear() });
}

export const useRequestPasswordReset = () =>
  useMutation({ mutationFn: (v: { email: string; redirectTo: string }) => requestPasswordReset(v.email, v.redirectTo) });

export const useResetPassword = () => useMutation({ mutationFn: (v: { token: string; newPassword: string }) => resetPassword(v.token, v.newPassword) });
