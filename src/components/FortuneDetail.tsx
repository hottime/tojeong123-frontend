import React, { useState } from 'react';
import { UI_TEXTS } from '../utils/i18n';

export interface MonthlyFortuneItem {
  month: number;
  title: string;
  summary: string;
  detail?: string;
}

export interface FortuneDetailData {
  modernSummary: string;
  rawChongun: string;
  months: MonthlyFortuneItem[];
  disclaimer: string;
}

interface FortuneDetailProps {
  data: FortuneDetailData;
  includeModern: boolean;
  texts?: (typeof UI_TEXTS)['ko']['detail'];
  footerSlot?: React.ReactNode;
}

export const FortuneDetail: React.FC<FortuneDetailProps> = ({
  data,
  includeModern,
  texts = UI_TEXTS.ko.detail,
  footerSlot,
}) => {
  const [isOriginalCollapsed, setIsOriginalCollapsed] = useState<boolean>(false);

  return (
    <div className="fortune-detail-wrap">
      <div className="total-fortune-card">
        <div className="section-head total-fortune-head">
          <h2 id="summaryHeading" className="total-fortune-title">
            {texts.chongunHeading}
          </h2>
          <button
            type="button"
            id="toggleOriginalBtn"
            className="original-toggle-btn compact-toggle-btn"
            onClick={() => setIsOriginalCollapsed((prev) => !prev)}
          >
            {isOriginalCollapsed ? texts.expandOriginal : texts.collapseOriginal}
          </button>
        </div>

        {includeModern && data.modernSummary && (
          <p id="modernSummary" className="modern-text total-modern">
            {data.modernSummary}
          </p>
        )}

        {!isOriginalCollapsed && data.rawChongun && (
          <p id="rawChongun" className="raw-text total-classical">
            {data.rawChongun}
          </p>
        )}
      </div>

      <h2 id="monthlyHeading" className="monthly-section-title">
        {texts.monthlyHeading}
      </h2>

      <div id="monthsGrid" className="months-grid">
        {data.months.map((item) => (
          <article key={item.month} className="month-card">
            <div className="month-title">
              {item.title || `${item.month}${texts.monthSuffix}`}
            </div>
            {item.summary && (
              <p className="month-summary month-modern">{item.summary}</p>
            )}
            {item.detail && (
              <p className="month-detail month-classical">{item.detail}</p>
            )}
          </article>
        ))}
      </div>

      {footerSlot}

      {data.disclaimer && (
        <div id="disclaimerText" className="disclaimer detail-disclaimer">
          {data.disclaimer}
        </div>
      )}
    </div>
  );
};