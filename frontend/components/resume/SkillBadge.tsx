import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface SkillBadgeProps {
  skill: string;
  type: 'detected' | 'missing';
}

export function SkillBadge({ skill, type }: SkillBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn(
        'text-xs font-normal',
        type === 'detected' ? 'border-green-300 bg-green-50 text-green-800' : 'border-orange-300 bg-orange-50 text-orange-800'
      )}
    >
      {skill}
    </Badge>
  );
}

interface SkillsListProps {
  detected: string[];
  missing: string[];
}

export function SkillsList({ detected, missing }: SkillsListProps) {
  return (
    <div className="space-y-4">
      {detected.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Detected Skills ({detected.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {detected.map((s) => <SkillBadge key={s} skill={s} type="detected" />)}
          </div>
        </div>
      )}
      {missing.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
            Missing / Recommended ({missing.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {missing.map((s) => <SkillBadge key={s} skill={s} type="missing" />)}
          </div>
        </div>
      )}
    </div>
  );
}
