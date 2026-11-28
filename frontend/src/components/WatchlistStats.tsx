import type { ReactNode } from 'react';

export type WatchlistStat = {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  tone?: 'orange' | 'blue' | 'star' | 'comment';
};

type WatchlistStatsProps = {
  stats: WatchlistStat[];
  label?: string;
};

export function WatchlistStats({ stats, label = 'Ringkasan watchlist' }: WatchlistStatsProps) {
  return (
    <section className="cin-stats-row cin-stats-row--four cin-wl-stats" aria-label={label}>
      {stats.map((stat) => (
        <article className="cin-stat-card cin-wl-stat-card" key={stat.label}>
          <span className={`cin-stat-icon cin-stat-icon--${stat.tone ?? 'orange'}`} aria-hidden="true">
            {stat.icon}
          </span>
          <div className="cin-stat-body">
            <strong className="cin-stat-value">{stat.value}</strong>
            <span className="cin-stat-label">{stat.label}</span>
            {stat.hint ? <span className="cin-stat-hint">{stat.hint}</span> : null}
          </div>
        </article>
      ))}
    </section>
  );
}
