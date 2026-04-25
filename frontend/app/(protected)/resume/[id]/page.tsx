'use client';
import { useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ATSScore } from '@/components/resume/ATSScore';
import { SkillsList } from '@/components/resume/SkillBadge';
import { DownloadSection } from '@/components/resume/DownloadSection';
import { useResumeStore } from '@/stores/resumeStore';
import { useToast } from '@/hooks/use-toast';
import useSWR from 'swr';
import api from '@/lib/api';
import type { ResumeDTO } from '../../../../../shared/types';

const POLLING_STATUSES = new Set(['uploaded', 'parsing', 'analyzing', 'generating']);

export default function ResumeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const updateResumeInList = useResumeStore((s) => s.updateResumeInList);

  const { data, error, isLoading, mutate } = useSWR<ResumeDTO>(
    id ? `/resume/${id}` : null,
    async (url: string) => {
      const res = await api.get<{ data: { resume: ResumeDTO } }>(url);
      return res.data.data.resume;
    },
    {
      refreshInterval: (data) => (data && POLLING_STATUSES.has(data.status) ? 4000 : 0),
      onSuccess: (data) => updateResumeInList(data),
    }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] gap-2 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading resume…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <AlertCircle className="h-10 w-10 text-destructive" />
        <p className="text-muted-foreground">Resume not found or you don&apos;t have access.</p>
        <Button variant="outline" onClick={() => router.push('/dashboard')}>Back to Dashboard</Button>
      </div>
    );
  }

  const isProcessing = POLLING_STATUSES.has(data.status);

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => router.push('/dashboard')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold truncate">{data.originalFile.filename}</h1>
          {data.jobTarget && <p className="text-sm text-muted-foreground">Target: {data.jobTarget}</p>}
        </div>
        <Badge variant={data.status === 'done' ? 'success' : data.status === 'failed' ? 'destructive' : 'warning'}>
          {isProcessing && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
          {data.status.charAt(0).toUpperCase() + data.status.slice(1)}
        </Badge>
      </div>

      {isProcessing && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4 flex items-center gap-3">
            <Loader2 className="h-5 w-5 text-blue-600 animate-spin shrink-0" />
            <div>
              <p className="font-medium text-blue-800 text-sm">AI is working on your resume…</p>
              <p className="text-blue-600 text-xs">This typically takes 30–90 seconds. This page auto-updates.</p>
            </div>
          </CardContent>
        </Card>
      )}

      {data.status === 'failed' && (
        <Card className="border-destructive bg-destructive/5">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-destructive text-sm">Processing failed</p>
              <p className="text-muted-foreground text-xs">{data.errorMessage ?? 'An unknown error occurred.'}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {data.generatedResumes && (data.generatedResumes.polished || data.generatedResumes.ats) && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Download Your Optimized Resumes</CardTitle>
          </CardHeader>
          <CardContent>
            <DownloadSection
              polishedUrl={data.generatedResumes.polished?.cloudinaryUrl}
              atsUrl={data.generatedResumes.ats?.cloudinaryUrl}
            />
          </CardContent>
        </Card>
      )}

      {data.analysis && (
        <>
          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">ATS Compatibility</CardTitle></CardHeader>
            <CardContent>
              <ATSScore score={data.analysis.atScore} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3"><CardTitle className="text-base">Skills Analysis</CardTitle></CardHeader>
            <CardContent>
              <SkillsList detected={data.analysis.detectedSkills} missing={data.analysis.missingSkills} />
            </CardContent>
          </Card>

          {data.analysis.suggestions.length > 0 && (
            <Card>
              <CardHeader className="pb-3"><CardTitle className="text-base">AI Improvement Suggestions</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-2.5">
                  {data.analysis.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-sm">
                      <span className="shrink-0 flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold h-5 w-5 mt-0.5">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
