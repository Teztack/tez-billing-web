import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl p-8 text-center">
      <h1 className="text-2xl font-semibold text-fg">Page not found</h1>
      <p className="mt-2 text-muted">The page you asked for doesn&apos;t exist or has moved.</p>
      <p className="mt-6">
        <Link href="/" className="text-fg underline">
          Go to the home page
        </Link>
      </p>
    </main>
  );
}
