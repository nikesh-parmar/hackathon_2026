import { Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';

interface SourceTooltipProps {
  explanation: string;
  label?: string;
}

export function SourceTooltip({
  explanation,
  label = 'Where this comes from'
}: SourceTooltipProps) {
  return (
    <TooltipProvider delayDuration={150}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="inline-flex h-5 w-5 items-center justify-center rounded-full text-br-muted transition-colors hover:bg-br-surface hover:text-br-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-br-ink focus-visible:ring-offset-2 print:hidden"
            aria-label={label}
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </TooltipTrigger>
        <TooltipContent side="top" align="start">
          <p className="font-semibold text-br-ink">{label}</p>
          <p className="mt-1 text-br-muted">{explanation}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
