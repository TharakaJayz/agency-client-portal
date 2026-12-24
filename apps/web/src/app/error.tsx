'use client'; // Error boundaries must be client components

import { Button } from '@/components/ui/button';

export default function ErrorPage({
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-muted-foreground">
        Please try again. If it keeps happening, reload the page.
      </p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
