import { AreaShell } from '@/components/layout/area-shell';

/** Client area (Client role): a simple top bar, no sidebar. */
export default function PortalLayout({ children }: LayoutProps<'/portal'>) {
  return <AreaShell title="Client Portal">{children}</AreaShell>;
}
