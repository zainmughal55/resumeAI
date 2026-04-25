import Link from 'next/link';
import { FileText } from 'lucide-react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="p-4 border-b">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary w-fit">
          <FileText className="h-5 w-5" />
          ResumeAI
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center p-6 bg-muted/30">
        {children}
      </main>
    </div>
  );
}
