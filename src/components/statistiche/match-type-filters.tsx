import { useMemo } from 'react';
import { MATCH_FILTERS, type FilterType } from '@/lib/aggregators/filter';
import type { SeasonDataContext } from '@/lib/repositories/aggregation-repository';
import type { Match } from '@/lib/types';

interface Props {
  context: SeasonDataContext | undefined;
  loadingContext: boolean;
  filter: FilterType;
  onFilterChange: (filter: FilterType) => void;
}

export function MatchTypeFilters({ context, loadingContext, filter, onFilterChange }: Props) {
  const counts = useMemo(() => {
    const c: Record<FilterType, number> = { all: 0, Campionato: 0, Torneo: 0, Amichevole: 0 };
    if (!context) return c;
    for (const m of context.matches as Match[]) {
      c.all++;
      if (m.type === 'Campionato' || m.type === 'Torneo' || m.type === 'Amichevole') {
        c[m.type]++;
      }
    }
    return c;
  }, [context]);

  if (loadingContext) {
    return (
      <div className="grid w-full grid-cols-4 gap-1.5 h-10 bg-muted/40 dark:bg-black/30 border border-border dark:border-white/10 p-1 rounded-xl">
        {MATCH_FILTERS.map(t => (
          <div key={t} className="h-full rounded-lg bg-muted/30 dark:bg-white/5 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid w-full grid-cols-4 gap-1 h-10 bg-muted/60 dark:bg-black/40 border border-border dark:border-white/10 p-1 rounded-xl transition-colors">
      {MATCH_FILTERS.map(type => {
        const active = filter === type;
        return (
          <button
            key={type}
            type="button"
            onClick={() => onFilterChange(type)}
            className={`flex items-center justify-center gap-1 text-[9px] sm:text-[10px] font-black uppercase rounded-lg transition-all whitespace-nowrap px-1 ${
              active
                ? 'bg-primary text-white dark:bg-brand-green/20 dark:text-brand-green border border-primary/60 dark:border-brand-green/70 shadow-sm dark:shadow-theme'
                : 'text-muted-foreground hover:text-foreground hover:bg-primary/5 dark:hover:bg-white/5 border border-transparent'
            }`}
          >
            <span className="truncate">{type === 'all' ? 'Totale' : type}</span>
            <span className={`text-[9px] font-black tabular-nums ${active ? 'opacity-85' : 'opacity-50'}`}>({counts[type]})</span>
          </button>
        );
      })}
    </div>
  );
}
