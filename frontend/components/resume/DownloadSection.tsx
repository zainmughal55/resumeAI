'use client';
import { Download, FileText, Target } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface DownloadSectionProps {
  polishedUrl?: string;
  atsUrl?: string;
}

export function DownloadSection({ polishedUrl, atsUrl }: DownloadSectionProps) {
  if (!polishedUrl && !atsUrl) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <Card className="border-blue-200 bg-blue-50/50">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-blue-800">
            <FileText className="h-5 w-5" />
            Polished Resume
          </CardTitle>
          <CardDescription className="text-blue-600 text-xs">
            Google Docs-style with clean typography and visual layout. Perfect for human reviewers.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            asChild
            variant="outline"
            className="w-full border-blue-300 text-blue-700 hover:bg-blue-100"
            disabled={!polishedUrl}
          >
            <a href={polishedUrl} target="_blank" rel="noopener noreferrer" download>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </a>
          </Button>
        </CardContent>
      </Card>

      <Card className="border-violet-200 bg-violet-50/50">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-base text-violet-800">
            <Target className="h-5 w-5" />
            ATS-Optimized Resume
          </CardTitle>
          <CardDescription className="text-violet-600 text-xs">
            Keyword-rich, plain text format that ATS scanners parse perfectly. Maximizes recruiter visibility.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            asChild
            variant="outline"
            className="w-full border-violet-300 text-violet-700 hover:bg-violet-100"
            disabled={!atsUrl}
          >
            <a href={atsUrl} target="_blank" rel="noopener noreferrer" download>
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
