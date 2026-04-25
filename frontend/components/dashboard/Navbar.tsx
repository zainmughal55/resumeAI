'use client';
import Link from 'next/link';
import { FileText, LogOut, User, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/stores/authStore';
import { PLAN_DISPLAY } from '../../../shared/types/plans';

export function Navbar() {
  const { user, logout } = useAuthStore();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
      <div className="container flex h-16 items-center justify-between px-4 md:px-6">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-lg text-primary">
          <FileText className="h-5 w-5" />
          ResumeAI
        </Link>

        {user && (
          <div className="flex items-center gap-3">
            <Badge className={PLAN_DISPLAY[user.plan].color}>
              {PLAN_DISPLAY[user.plan].label}
            </Badge>
            <span className="hidden text-sm text-muted-foreground md:block">{user.name}</span>
            <Link href="/pricing">
              <Button variant="outline" size="sm">Upgrade</Button>
            </Link>
            <Button variant="ghost" size="icon" onClick={logout} title="Log out">
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
