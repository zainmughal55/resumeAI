'use client';
import Link from 'next/link';
import { FileText, Clock, CheckCircle, XCircle, Loader2, Trash2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ResumeDTO, ResumeStatus } from '../../../shared/types';
import { useResumeStore } from '@/stores/resumeStore';
import { useToast } from '@/hooks/use-toast';
import { formatBytes } from '@/lib/utils';

const STATUS_CONFIG: Record<ResumeStatus, { label: string; icon: React.ReactNode; variant: 'default' | 'secondary' | 'success' | 'destructive' | 'warning' | 'outline' }> = {
  uploaded:   { label: 'Uploaded',   icon: <Clock className="h-3 w-3" />,           variant: 'secondary' },
  parsing:    { label: 'Parsing…',   icon: <Loader2 className="h-3 w-3 animate-spin" />, variant: 'warning' },
  analyzing:  { label: 'Analyzing…', icon: <Loader2 className="h-3 w-3 animate-spin" />, variant: 'warning' },
  generating: { label: 'Generating…',icon: <Loader2 className="h-3 w-3 animate-spin" />, variant: 'warning' },
  done:       { label: 'Done',        icon: <CheckCircle className="h-3 w-3" />,     variant: 'success' },
  failed:     { label: 'Failed',      icon: <XCircle className="h-3 w-3" />,         variant: 'destructive' },
};

export function ResumeCard({ resume }: { resume: ResumeDTO }) {
  const { deleteResume } = useResumeStore();
  const { toast } = useToast();
  const cfg = STATUS_CONFIG[resume.status];

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!confirm('Delete this resume? This cannot be undone.')) return;
    try {
      await deleteResume(resume._id);
      toast({ title: 'Resume deleted' });
    } catch {
      toast({ variant: 'destructive', title: 'Could not delete resume' });
    }
  };

  return (
    <Link href={`/resume/${resume._id}`}>
      <Card className="hover:shadow-md transition-shadow cursor-pointer group">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary/10 p-2.5 shrink-0">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium text-sm truncate">{resume.originalFile.filename}</p>
                <Badge variant={cfg.variant} className="flex items-center gap-1 shrink-0">
                  {cfg.icon}{cfg.label}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {formatBytes(resume.originalFile.size)}
                {resume.jobTarget && ` · ${resume.jobTarget}`}
              </p>
              {resume.analysis && (
                <p className="text-xs text-muted-foreground mt-1">
                  ATS Score: <span className="font-semibold text-foreground">{resume.analysis.atScore}/100</span>
                  {' · '}{resume.analysis.detectedSkills.length} skills detected
                </p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
              onClick={handleDelete}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
