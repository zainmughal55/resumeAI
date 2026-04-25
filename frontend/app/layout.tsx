import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/ui/toaster';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: { default: 'ResumeAI — AI-Powered Resume Optimizer', template: '%s | ResumeAI' },
  description:
    'Upload your resume and get two AI-optimized versions: a polished Google Docs-style PDF and an ATS-ready resume with skill gap analysis.',
  keywords: ['resume', 'ATS', 'AI resume', 'resume optimizer', 'job application'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
