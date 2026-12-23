"use client";

import { MotionConfig } from "motion/react";
import { Suspense, type ReactNode } from "react";
import { ToastProvider } from "@/components/ui";
import { NavHistory } from "./NavHistory";

/* The staff app's client frame: toasts, the visit history for Back (NavHistory), and Motion that stays still for
   people who ask for less motion (ADR-0004). */
export function StaffProviders({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <Suspense fallback={null}>
          <NavHistory />
        </Suspense>
        {children}
      </ToastProvider>
    </MotionConfig>
  );
}
