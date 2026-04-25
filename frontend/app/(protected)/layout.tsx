'use client';
import { useEffect } from 'react';
import { Navbar } from '@/components/dashboard/Navbar';
import { useAuthStore } from '@/stores/authStore';

export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const fetchMe = useAuthStore((s) => s.fetchMe);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <Navbar />
      <main className="flex-1 container px-4 py-8 md:px-6">{children}</main>
    </div>
  );
}
