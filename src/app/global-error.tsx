"use client";

/* Last-resort boundary (the root layout itself failed): plain HTML and inline styles, no providers or stylesheet. */
const PAGE = { maxWidth: "30rem", margin: "6rem auto", padding: "0 1.5rem", fontFamily: "ui-sans-serif, system-ui, sans-serif", textAlign: "center" } as const;
const BUTTON = {
  marginTop: "1.5rem",
  minHeight: "2.75rem",
  padding: "0 1rem",
  borderRadius: "0.5rem",
  border: "1px solid currentColor",
  background: "transparent",
  color: "inherit",
  font: "inherit",
  cursor: "pointer",
} as const;

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ colorScheme: "light dark" }}>
        <main style={PAGE}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: "600" }}>Something went wrong</h1>
          <p style={{ opacity: "0.75" }}>Reload the page or try again in a moment.</p>
          <button type="button" onClick={reset} style={BUTTON}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
