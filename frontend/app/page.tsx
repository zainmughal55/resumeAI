import Link from 'next/link';
import { ArrowRight, CheckCircle, FileText, Target, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

const FEATURES = [
  { icon: Zap, title: 'AI Skill Analysis', desc: 'Detects your skills, identifies gaps, and scores ATS compatibility in seconds.' },
  { icon: FileText, title: 'Polished Resume', desc: 'Beautiful Google Docs-style PDF ready to impress human recruiters.' },
  { icon: Target, title: 'ATS-Optimized Resume', desc: 'Keyword-dense plain-text PDF that gets past automated screening systems.' },
];

const STEPS = [
  { n: 1, title: 'Upload', desc: 'Drop your existing resume (PDF or DOCX) and optionally specify your target role.' },
  { n: 2, title: 'AI Analyzes', desc: 'Our AI extracts skills, identifies gaps, scores ATS compatibility, and suggests improvements.' },
  { n: 3, title: 'Get 2 Resumes', desc: 'Download a polished version for humans and an ATS-optimized version for applicant systems.' },
];

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2 font-bold text-lg text-primary">
            <FileText className="h-5 w-5" />
            ResumeAI
          </div>
          <nav className="flex items-center gap-2">
            <Link href="/pricing">
              <Button variant="ghost" size="sm">Pricing</Button>
            </Link>
            <Link href="/login">
              <Button variant="outline" size="sm">Sign In</Button>
            </Link>
            <Link href="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="flex-1 flex items-center bg-gradient-to-b from-blue-50/60 to-background">
        <div className="container px-4 md:px-6 py-20 text-center space-y-8">
          <div className="inline-flex items-center rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground gap-1.5 shadow-sm">
            <Zap className="h-3 w-3 text-yellow-500" />
            Powered by GPT-4o
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl lg:text-7xl max-w-4xl mx-auto leading-tight">
            Two AI-Optimized Resumes in{' '}
            <span className="text-primary">Under 60 Seconds</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Upload your resume. Get a polished PDF for human reviewers and an ATS-optimized PDF for applicant tracking systems — both rewritten by AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/register">
              <Button size="lg" className="gap-2">
                Optimize My Resume Free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline">View Pricing</Button>
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {['No credit card required', 'Free plan available', '1 resume on free tier'].map((t) => (
              <span key={t} className="flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5 text-green-500" />{t}</span>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 border-t">
        <div className="container px-4 md:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Everything you need to land the interview</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex flex-col items-center text-center p-6 rounded-xl border bg-card hover:shadow-md transition-shadow">
                <div className="rounded-xl bg-primary/10 p-3 mb-4">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-muted/30 border-t">
        <div className="container px-4 md:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">How it works</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {STEPS.map(({ n, title, desc }) => (
              <div key={n} className="relative flex flex-col items-center text-center">
                <div className="flex items-center justify-center h-12 w-12 rounded-full bg-primary text-primary-foreground font-bold text-lg mb-4 shadow">
                  {n}
                </div>
                <h3 className="font-semibold text-lg mb-2">{title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 border-t bg-primary text-primary-foreground">
        <div className="container px-4 md:px-6 text-center space-y-6">
          <h2 className="text-3xl font-bold">Ready to get more interviews?</h2>
          <p className="text-primary-foreground/80 max-w-xl mx-auto">
            Join thousands of job seekers who use ResumeAI to stand out. Start free — no credit card needed.
          </p>
          <Link href="/register">
            <Button size="lg" variant="secondary" className="gap-2">
              Get Started for Free
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8">
        <div className="container px-4 md:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <FileText className="h-4 w-4 text-primary" /> ResumeAI
          </div>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link>
            <Link href="/login" className="hover:text-foreground transition-colors">Sign In</Link>
          </div>
          <p>© {new Date().getFullYear()} ResumeAI. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
