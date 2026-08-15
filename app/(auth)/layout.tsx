import Link from 'next/link';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell">
      <div className="auth-card">
        <Link href="/login" className="auth-logo">
          Client<span>Flow.</span>
        </Link>
        {children}
      </div>
    </div>
  );
}
