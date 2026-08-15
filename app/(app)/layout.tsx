import { ToastProvider } from '@/lib/toast';
import AppShell from '@/components/ui/AppShell';

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <AppShell>{children}</AppShell>
    </ToastProvider>
  );
}
