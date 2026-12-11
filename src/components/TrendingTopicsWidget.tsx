import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import { categoryForDomainValue, compactNumber } from '@sinc/shared';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface TrendingTopicsWidgetProps {
  selectedCategory?: string;
  onSelectCategory?: (categoryId: string) => void;
}

interface TopicStat {
  id: string;
  name: string;
  thisWeek: number;
  lastWeek: number;
}

const DAY = 86_400_000;

/**
 * Real activity by topic: posts per category in the last 7 days versus the 7 days before.
 * Reads only `domain` and `created_at`, which every signed-in member can already see.
 */
async function fetchTopicStats(): Promise<TopicStat[]> {
  const since = new Date(Date.now() - 14 * DAY).toISOString();
  const { data, error } = await supabase
    .from('posts')
    .select('domain, created_at')
    .gte('created_at', since)
    .not('domain', 'is', null)
    .order('created_at', { ascending: false })
    .limit(2000);
  if (error) throw error;

  const weekAgo = Date.now() - 7 * DAY;
  const stats = new Map<string, TopicStat>();
  for (const row of data ?? []) {
    const cat = categoryForDomainValue(row.domain as string | null);
    if (!cat) continue;
    const s = stats.get(cat.id) ?? { id: cat.id, name: cat.name, thisWeek: 0, lastWeek: 0 };
    if (new Date(row.created_at as string).getTime() >= weekAgo) s.thisWeek += 1;
    else s.lastWeek += 1;
    stats.set(cat.id, s);
  }
  return [...stats.values()]
    .filter((s) => s.thisWeek > 0)
    .sort((a, b) => b.thisWeek - a.thisWeek || b.lastWeek - a.lastWeek)
    .slice(0, 5);
}

function growthLabel(s: TopicStat): string | null {
  if (s.lastWeek === 0) return s.thisWeek > 0 ? 'New this week' : null;
  const pct = Math.round(((s.thisWeek - s.lastWeek) / s.lastWeek) * 100);
  if (pct === 0) return 'Steady';
  return `${pct > 0 ? '+' : ''}${pct}% vs last week`;
}

export default function TrendingTopicsWidget({ selectedCategory, onSelectCategory }: TrendingTopicsWidgetProps) {
  const { data, isPending, isError } = useQuery({
    queryKey: ['trending-topics'],
    queryFn: fetchTopicStats,
    enabled: isSupabaseConfigured,
    staleTime: 5 * 60_000,
  });

  return (
    <section className="right-widget-card trending-topics-widget" aria-labelledby="trending-topics-heading">
      <div className="widget-header">
        <div className="widget-header-title">
          <TrendingUp size={17} className="widget-icon text-blue" aria-hidden="true" />
          <h3 id="trending-topics-heading">Trending topics</h3>
        </div>
        <span className="widget-badge widget-badge-subtle">7 days</span>
      </div>

      {isPending && isSupabaseConfigured ? (
        <div className="trending-list" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="trending-item trending-item-skeleton" aria-hidden="true">
              <span className="sinc-skeleton" style={{ width: '40%' }} />
              <span className="sinc-skeleton" style={{ width: '65%' }} />
            </div>
          ))}
        </div>
      ) : isError || !data || data.length === 0 ? (
        <p className="widget-empty-text">
          {isError ? 'Trending topics are unavailable right now.' : 'No topic activity this week yet. Tag your posts with a topic to get things started.'}
        </p>
      ) : (
        <ul className="trending-list" role="list">
          {data.map((item) => {
            const isSelected = selectedCategory === item.id;
            const growth = growthLabel(item);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`trending-item ${isSelected ? 'active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectCategory?.(item.id)}
                >
                  <span className="trending-item-content">
                    <span className="trending-tag-name">{item.name}</span>
                    <span className="trending-item-meta">
                      <span className="trending-post-count">
                        {compactNumber(item.thisWeek)} {item.thisWeek === 1 ? 'post' : 'posts'}
                      </span>
                      {growth && <span className="trending-growth">{growth}</span>}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
