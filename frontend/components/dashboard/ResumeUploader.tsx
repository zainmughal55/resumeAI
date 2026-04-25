'use client';
import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, File, X, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn, formatBytes } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { useResumeStore } from '@/stores/resumeStore';
import { useRouter } from 'next/navigation';

export function ResumeUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [jobTarget, setJobTarget] = useState('');
  const { uploadAndAnalyze, isUploading } = useResumeStore();
  const { toast } = useToast();
  const router = useRouter();

  const onDrop = useCallback((accepted: File[]) => {
    if (accepted[0]) setFile(accepted[0]);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxSize: 5 * 1024 * 1024,
    multiple: false,
    onDropRejected: (rejections) => {
      const msg = rejections[0]?.errors[0]?.message ?? 'File rejected';
      toast({ variant: 'destructive', title: 'Upload error', description: msg });
    },
  });

  const handleSubmit = async () => {
    if (!file) return;
    try {
      const resume = await uploadAndAnalyze(file, jobTarget || undefined);
      toast({ title: 'Upload successful!', description: 'AI analysis started. This takes 30–60 seconds.' });
      router.push(`/resume/${resume._id}`);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: err?.response?.data?.message ?? 'Something went wrong.',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          'flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 transition-colors cursor-pointer',
          isDragActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/30',
          file && 'border-green-400 bg-green-50'
        )}
      >
        <input {...getInputProps()} />
        {file ? (
          <div className="flex items-center gap-3 text-sm">
            <File className="h-8 w-8 text-green-600 shrink-0" />
            <div>
              <p className="font-medium text-green-700">{file.name}</p>
              <p className="text-muted-foreground">{formatBytes(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setFile(null); }}
              className="ml-2 text-muted-foreground hover:text-destructive"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <>
            <UploadCloud className={cn('h-12 w-12 mb-3', isDragActive ? 'text-primary' : 'text-muted-foreground')} />
            <p className="font-medium text-sm">{isDragActive ? 'Drop it here' : 'Drag & drop your resume'}</p>
            <p className="text-xs text-muted-foreground mt-1">PDF or DOCX, max 5 MB</p>
            <Button variant="outline" size="sm" className="mt-4">Browse files</Button>
          </>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="jobTarget">Target Job Role (optional)</Label>
        <Input
          id="jobTarget"
          placeholder="e.g. Senior Software Engineer, Product Manager"
          value={jobTarget}
          onChange={(e) => setJobTarget(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Helps the AI tailor skill gap analysis to your target role.</p>
      </div>

      <Button onClick={handleSubmit} disabled={!file || isUploading} className="w-full" size="lg">
        {isUploading ? (
          <><Loader2 className="h-4 w-4 animate-spin" /> Uploading &amp; analyzing…</>
        ) : (
          <><UploadCloud className="h-4 w-4" /> Optimize My Resume</>
        )}
      </Button>
    </div>
  );
}
