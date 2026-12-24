import { AreaShell } from '@/components/layout/area-shell';

const NAV = [
  { href: '/app', label: 'Dashboard' },
  { href: '/app/projects', label: 'Projects' },
  { href: '/app/clients', label: 'Clients' },
  { href: '/app/team', label: 'Team' },
  { href: '/app/settings', label: 'Settings' },
  { href: '/app/billing', label: 'Billing' },
];

/** Agency area (Owner and Staff). Access rules are added with sign-in (T24). */
export default function AgencyLayout({ children }: LayoutProps<'/app'>) {
  return (
    <AreaShell title="Agency Portal" nav={NAV}>
      {children}
    </AreaShell>
  );
}
