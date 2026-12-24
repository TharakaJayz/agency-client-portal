import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-muted-foreground">
        The page doesn&apos;t exist, or you don&apos;t have access to it.
      </p>
      <Link href="/" className="underline">
        Go home
      </Link>
    </main>
  );
}
