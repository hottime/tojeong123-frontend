import React from 'react';
import type { SkyHistoryItem } from '../types/fortune';

interface RecentLookupBarProps {
  items: SkyHistoryItem[];
  isLoading: boolean;
  onReplay: (item: SkyHistoryItem) => void;
  onClear: () => void;
}

export const RecentLookupBar: React.FC<RecentLookupBarProps> = ({
  items,
  isLoading,
  onReplay,
  onClear,
}) => {
  if (items.length === 0) return null;

  const latest = items[0];
  const chipItems = items.slice(0, 5);

  return (
    <section className="panel recent-bar" aria-label="최근 조회 기록">
      <div className="quick-replay-row">
        <div className="quick-replay-meta">
          <span className="quick-replay-badge">최근 조건</span>
          <span className="quick-replay-title">{latest.summaryTitle}</span>
        </div>
        <button
          type="button"
          className="quick-replay-btn"
          disabled={isLoading}
          onClick={() => onReplay(latest)}
        >
          바로 보기
        </button>
      </div>

      <div className="recent-chips-row">
        {chipItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className="recent-chip"
            disabled={isLoading}
            onClick={() => onReplay(item)}
            title={item.headline}
          >
            {item.summaryTitle}
          </button>
        ))}

        <button
          type="button"
          className="recent-clear-btn"
          disabled={isLoading}
          onClick={onClear}
        >
          지우기
        </button>
      </div>
    </section>
  );
};