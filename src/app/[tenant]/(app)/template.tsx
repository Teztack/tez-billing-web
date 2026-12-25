"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

/* Each staff page fades up a little as it opens (opacity and transform only, under 200 ms; ADR-0004). */
export default function StaffTemplate({ children }: { children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}
