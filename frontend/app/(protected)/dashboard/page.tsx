'use client';
import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { FileText, TrendingUp, Zap } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ResumeUploader } from '@/components/dashboard/ResumeUploader';
import { ResumeCard } from '@/components/dashboard/ResumeCard';
import { useAuthStore } from '@/stores/authStore';
import { useResumeStore } from '@/stores/resumeStore';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import { PLAN_LIMITS } from '../../../../shared/types/plans';

function DashboardContent() {
  const { user, fetchMe } = useAuthStore();
  const { resumes, fetchResumes, isFetching } = useResumeStore();
  const { toast } = useToast();
  const searchParams = useSearchParams();

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  useEffect(() => {
    if (searchParams.get('payment') !== 'success') return;

    api.post<{ success: boolean; data: { plan: string; changed: boolean } }>('/payment/sync-plan')
      .then(async (res: { data: { success: boolean; data: { plan: string; changed: boolean } } }) => {
        await fetchMe();
        const plan = res.data.data.plan;
        toast({
          title: 'Payment successful!',
          description: `Your plan has been upgraded to ${plan.charAt(0).toUpperCase() + plan.slice(1)}. Enjoy ResumeAI!`,
        });
      })
      .catch(() => {
        toast({ title: 'Payment received', description: 'Your plan will be updated shortly.' });
      });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const limit = user ? PLAN_LIMITS[user.plan].optimizationsPerMonth : 1;
  const used = user?.usageThisMonth ?? 0;

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">Upload your resume and let AI optimize it for ATS and human reviewers.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-2"><FileText className="h-5 w-5 text-blue-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Total Resumes</p>
              <p className="text-2xl font-bold">{resumes.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-green-100 p-2"><TrendingUp className="h-5 w-5 text-green-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Optimizations Used</p>
              <p className="text-2xl font-bold">{used}{limit !== Infinity && <span className="text-base font-normal text-muted-foreground"> / {limit}</span>}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="rounded-lg bg-violet-100 p-2"><Zap className="h-5 w-5 text-violet-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Plan</p>
              <p className="text-2xl font-bold capitalize">{user?.plan ?? '—'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Upload New Resume</CardTitle>
          <CardDescription>We&apos;ll analyze, rewrite, and generate two optimized PDF versions.</CardDescription>
        </CardHeader>
        <CardContent>
          <ResumeUploader />
        </CardContent>
      </Card>

      {/* History */}
      {resumes.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Your Resumes</h2>
          {isFetching ? (
            <p className="text-muted-foreground text-sm">Loading…</p>
          ) : (
            <div className="space-y-3">
              {resumes.map((r) => <ResumeCard key={r._id} resume={r} />)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense>
      <DashboardContent />
    </Suspense>
  );
}
