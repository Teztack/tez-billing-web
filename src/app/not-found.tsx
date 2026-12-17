import { ArrowLeft } from "@/assets/icons";
import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 py-16 text-center">
      <p className="font-mono text-sm font-medium text-accent">404</p>
      <h1 className="mt-3 text-3xl font-semibold text-fg">Page not found</h1>
      <p className="mt-3 text-muted">The page you asked for doesn&apos;t exist or has moved.</p>
      <LinkButton href="/" icon={ArrowLeft} className="mt-8">
        Go to the home page
      </LinkButton>
    </main>
  );
}
