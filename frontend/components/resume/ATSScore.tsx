'use client';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

interface ATSScoreProps {
  score: number;
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  return 'text-red-600';
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Excellent ATS compatibility';
  if (score >= 60) return 'Good — minor improvements needed';
  if (score >= 40) return 'Fair — several improvements recommended';
  return 'Poor — significant ATS issues detected';
}

export function ATSScore({ score }: ATSScoreProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold text-sm">ATS Compatibility Score</h3>
        <span className={cn('text-3xl font-bold', getScoreColor(score))}>{score}<span className="text-base font-normal text-muted-foreground">/100</span></span>
      </div>
      <Progress value={score} className="h-3" />
      <p className={cn('text-xs font-medium', getScoreColor(score))}>{getScoreLabel(score)}</p>
    </div>
  );
}
