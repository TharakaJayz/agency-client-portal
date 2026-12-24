import Link from 'next/link';
import type { ReactNode } from 'react';

interface NavItem {
  href: string;
  label: string;
}

/** Shared frame for the signed-in areas: a top bar and an optional sidebar. */
export function AreaShell({
  title,
  nav,
  children,
}: {
  title: string;
  nav?: NavItem[];
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-14 items-center justify-between border-b px-4">
        <span className="font-semibold">{title}</span>
        {/* User menu arrives with sign-in (T24) */}
      </header>
      <div className="flex flex-1">
        {nav && (
          <nav aria-label="Main" className="hidden w-56 shrink-0 border-r p-3 md:block">
            <ul className="flex flex-col gap-1 text-sm">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:bg-muted block rounded-md px-3 py-2">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
