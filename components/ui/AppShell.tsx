'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { initials, cn } from '@/lib/utils';
import type { User } from '@/types';

const NAV = [
  {
    section: 'Main',
    items: [
      { href: '/dashboard', label: 'Dashboard', match: ['/dashboard'] },
      { href: '/projects', label: 'Projects', match: ['/projects'] },
      { href: '/clients', label: 'Clients', match: ['/clients'] }
    ]
  },
  {
    section: 'Billing',
    items: [{ href: '/invoices', label: 'Invoices', match: ['/invoices'] }]
  },
  {
    section: 'Workspace',
    items: [
      { href: '/documents', label: 'Documents', match: ['/documents'] },
      { href: '/activity', label: 'Activity', match: ['/activity'] },
      { href: '/settings', label: 'Settings', match: ['/settings'] }
    ]
  }
];

function iconFor(href: string): string {
  switch (href) {
    case '/dashboard':
      return '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>';
    case '/projects':
      return '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>';
    case '/clients':
      return '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>';
    case '/invoices':
      return '<rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/>';
    case '/documents':
      return '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>';
    case '/activity':
      return '<circle cx="12" cy="12" r="3"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/><path d="M4.93 4.93a10 10 0 0 0 0 14.14"/>';
    case '/settings':
      return '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>';
    default:
      return '';
  }
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiFetch<{ user: User }>('/api/auth/me')
      .then((data) => setUser(data.user))
      .catch(() => {
        router.replace('/login');
      });
  }, [router]);

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore, still redirect
    }
    router.push('/login');
    router.refresh();
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    router.push(`/clients?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <>
      <nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="menu-toggle" onClick={() => setSidebarOpen(true)} aria-label="Open menu">
            <svg viewBox="0 0 24 24">
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
          <Link href="/dashboard" className="nav-logo">
            Client<span>Flow.</span>
          </Link>
        </div>

        <div className="nav-right">
          <form className="nav-search" onSubmit={handleSearch}>
            <svg viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              placeholder="Search clients…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--cream)', width: 180, padding: 0 }}
            />
          </form>
          <Link href="/activity" className="nav-bell" aria-label="Activity">
            <svg viewBox="0 0 24 24">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            <div className="notif-dot" />
          </Link>
          <Link href="/settings" className="nav-avatar" aria-label="Settings">
            {user ? initials(user.name) : '•'}
          </Link>
        </div>
      </nav>

      <div className="layout">
        <aside className={cn('sidebar', sidebarOpen && 'mobile-open')}>
          {NAV.map((section) => (
            <div className="sidebar-section" key={section.section}>
              <div className="sidebar-label">{section.section}</div>
              {section.items.map((item) => {
                const active = item.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn('sidebar-item', active && 'active')}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <svg className="si-icon" viewBox="0 0 24 24" dangerouslySetInnerHTML={{ __html: iconFor(item.href) }} />
                    <span className="si-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}

          <div className="sidebar-divider" />
          <div className="sidebar-section">
            <div className="sidebar-label">Account</div>
            <button className="sidebar-item" onClick={handleLogout}>
              <svg className="si-icon" viewBox="0 0 24 24">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              <span className="si-label">Log out</span>
            </button>
          </div>
        </aside>

        <main className="main">{children}</main>
      </div>

      <Link href="/projects?new=1" className="fab" title="New project">
        <svg viewBox="0 0 24 24">
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      </Link>

      <div className="watermark">Flow.</div>
    </>
  );
}
