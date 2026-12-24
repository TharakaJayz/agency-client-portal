import Link from 'next/link';

import { ApiWarmup } from '@/components/layout/api-warmup';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-24 text-center">
      <ApiWarmup />
      <h1 className="text-4xl font-semibold tracking-tight">Keep every client in the loop</h1>
      <p className="text-muted-foreground max-w-xl text-lg">
        Post progress updates and files, and collect approvals, in one portal your clients actually
        use.
      </p>
      <div className="flex gap-3">
        <Button render={<Link href="/signup" />}>Start free</Button>
        <Button variant="outline" render={<Link href="/demo" />}>
          Try the demo
        </Button>
      </div>
    </section>
  );
}
