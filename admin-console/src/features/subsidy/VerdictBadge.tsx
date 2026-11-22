import { Badge } from '../../components/ui/Badge';
import { VERDICT_LABELS, modeLabel, verdictTone } from '../../lib/subsidy';

export function VerdictBadge({ verdict }: { verdict: string }) {
  const label = VERDICT_LABELS[verdict as keyof typeof VERDICT_LABELS] ?? verdict;
  return <Badge tone={verdictTone(verdict)}>{label}</Badge>;
}

export function ModeBadge({ mode }: { mode: string }) {
  return <Badge>{modeLabel(mode)}</Badge>;
}
