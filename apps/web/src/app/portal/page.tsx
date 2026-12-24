import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Your projects' };

export default function ClientDashboardPage() {
  return <h1 className="text-2xl font-semibold">Your projects</h1>;
}
