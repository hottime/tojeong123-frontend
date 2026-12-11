import React from 'react';
import type { DailyFortuneResult } from '../utils/dailyFortuneApi';

interface DailyFortuneSectionProps {
  data: DailyFortuneResult | null;
  isLoading: boolean;
  errorMsg: string;
  onRefresh: () => void;
}

interface FortuneCardItem {
  key: string;
  title: string;
  text: string;
  primary?: boolean;
}

const FIELD_LABELS: Record<string, string> = {
  title: '오늘의 한마디',
  headline: '오늘의 한마디',
  summary: '오늘의 총평',
  overview: '오늘의 총평',
  reading: '상세 풀이',
  body: '상세 풀이',
  text: '상세 풀이',
  description: '상세 풀이',
  advice: '오늘의 행동 조언',
  tip: '오늘의 행동 조언',
  caution: '오늘의 주의점',
  warning: '오늘의 주의점',
  love: '대인·애정운',
  relationship: '대인·애정운',
  money: '재물·금전운',
  wealth: '재물·금전운',
  work: '학업·업무운',
  career: '학업·업무운',
  health: '건강운',
};

const EXTRA_CARD_KEYS = [
  'summary',
  'overview',
  'reading',
  'body',
  'text',
  'description',
  'advice',
  'tip',
  'caution',
  'warning',
  'love',
  'relationship',
  'money',
  'wealth',
  'work',
  'career',
  'health',
];

function getScoreComment(score?: number): { grade: string; comment: string } {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return {
      grade: '오늘의 평',
      comment: '일진과 십신 흐름을 살피며 차분하게 하루를 이어가 보세요.',
    };
  }
  if (score >= 85) {
    return {
      grade: '길운 · 순풍',
      comment:
        '기운이 매우 맑고 추진력이 좋은 날입니다. 중요한 일이나 미뤄둔 약속을 실행하기 좋습니다.',
    };
  }
  if (score >= 70) {
    return {
      grade: '평길 · 조율',
      comment:
        '무난한 흐름 속에 변수가 살짝 섞인 날입니다. 서두르기보다 호흡을 고르며 실속을 챙기세요.',
    };
  }
  if (score >= 55) {
    return {
      grade: '신중 · 관망',
      comment:
        '작은 오해나 컨디션 저하가 생기기 쉬운 날입니다. 말과 결정을 한 박자 늦추면 무사히 넘깁니다.',
    };
  }
  return {
    grade: '보수 · 수양',
    comment:
      '무리한 확장이나 다툼을 피하고 몸과 마음을 아껴야 하는 날입니다. 오늘은 지키는 데 집중하세요.',
  };
}

function buildFallbackCards(data: DailyFortuneResult): FortuneCardItem[] {
  const sipsinLabel = data.factors?.sipsin?.label || '십신';
  const unseongLabel = data.factors?.unseong?.label || '12운성';
  const todayGanji = data.ganji?.todayGanji || '오늘 일진';
  const birthGanji = data.ganji?.birthDayGanji || '내 일주';
  const luckyColor = data.luckyColorKey || 'navy';
  const luckyNum = typeof data.luckyNumber === 'number' ? `${data.luckyNumber}` : '7';
  const score = typeof data.score === 'number' ? data.score : 75;

  return [
    {
      key: 'fallback_summary',
      title: '오늘의 상세 풀이',
      primary: true,
      text: `일주(${birthGanji}) 기준 오늘 일진(${todayGanji})은 십신 '${sipsinLabel}'과 12운성 '${unseongLabel}'이 맞물려 ${score}점대의 흐름을 보입니다. 큰 변화를 벌이기보다 이미 진행 중인 일의 완성도를 높이고 페이스를 일정하게 유지하는 편이 유리합니다.`,
    },
    {
      key: 'fallback_advice',
      title: '오늘의 행동 조언',
      text: `중요한 결정이나 약속은 오전 시간대에 우선순위를 정해 차분히 처리해 보세요. ${luckyColor} 계열 소품이나 숫자 ${luckyNum}을(를) 떠올리며 마음을 다잡는 것도 좋은 포인트입니다.`,
    },
    {
      key: 'fallback_caution',
      title: '오늘의 주의점',
      text: `'${sipsinLabel}' 기운이 작용할 때는 주변과의 경쟁이나 감정적인 맞대응을 피해야 합니다. '${unseongLabel}' 흐름상 체력 소모가 빨라질 수 있으니 무리한 일정과 과로를 줄이세요.`,
    },
    {
      key: 'fallback_relations_money',
      title: '대인·재물 흐름',
      text: `인간관계에서는 한 걸음 물러서 듣는 태도가 갈등을 줄여주고, 금전은 지출을 늘리기보다 꼭 필요한 항목만 지키는 보수적 관리가 어울립니다.`,
    },
  ];
}

function formatLeafValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => formatLeafValue(item))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => {
        const formatted = formatLeafValue(v);
        if (!formatted) return '';
        const label = FIELD_LABELS[k] || k;
        return `${label}: ${formatted}`;
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

function buildFortuneCards(data: DailyFortuneResult): FortuneCardItem[] {
  const cards: FortuneCardItem[] = [];
  const seenTitles = new Set<string>();

  const pushCard = (key: string, rawVal: unknown, primary = false) => {
    const text = formatLeafValue(rawVal);
    if (!text) return;
    const title = FIELD_LABELS[key] || key;
    const dedupKey = `${title}::${text}`;
    if (seenTitles.has(dedupKey)) return;
    seenTitles.add(dedupKey);
    cards.push({ key, title, text, primary });
  };

  const content = data?.content;
  if (typeof content === 'string') {
    pushCard('content', content, true);
  } else if (Array.isArray(content)) {
    content.forEach((item, idx) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const obj = item as Record<string, unknown>;
        const title = String(obj.title || obj.label || obj.category || `항목 ${idx + 1}`);
        const text = formatLeafValue(
          obj.text ?? obj.summary ?? obj.description ?? obj.content ?? obj.value ?? obj
        );
        if (text) {
          cards.push({ key: `arr_${idx}`, title, text, primary: idx === 0 });
        }
      } else {
        pushCard(`item_${idx + 1}`, item, idx === 0);
      }
    });
  } else if (content && typeof content === 'object') {
    Object.entries(content as Record<string, unknown>).forEach(([key, val], idx) => {
      pushCard(key, val, idx === 0 || key === 'summary' || key === 'title');
    });
  }

  for (const fieldKey of EXTRA_CARD_KEYS) {
    if (fieldKey in data) {
      pushCard(fieldKey, data[fieldKey], cards.length === 0 && fieldKey === 'summary');
    }
  }

  if (cards.length === 0) {
    return buildFallbackCards(data);
  }

  return cards;
}

export const DailyFortuneSection: React.FC<DailyFortuneSectionProps> = ({
  data,
  isLoading,
  errorMsg,
  onRefresh,
}) => {
  const scoreComment = getScoreComment(data?.score);
  const cards = data ? buildFortuneCards(data) : [];

  return (
    <section className="panel daily-fortune-panel">
      <div className="daily-fortune-header">
        <div>
          <h3>오늘의 운세</h3>
          {data?.date && (
            <p className="daily-fortune-date">
              기준일: {data.date}
              {data.ganji?.todayGanji ? ` · 오늘 일진 ${data.ganji.todayGanji}` : ''}
              {data.ganji?.birthDayGanji ? ` · 일주 ${data.ganji.birthDayGanji}` : ''}
            </p>
          )}
        </div>
        <button
          type="button"
          className="share-btn"
          onClick={onRefresh}
          disabled={isLoading}
        >
          {isLoading ? '조회 중...' : '오늘의 운세 새로고침'}
        </button>
      </div>

      {isLoading && !data && (
        <div className="status-panel">오늘의 운세를 불러오는 중...</div>
      )}
      {errorMsg && <div className="status-panel error">{errorMsg}</div>}

      {data && (
        <div className="daily-fortune-body">
          {/* 오늘의 운세 평(점수·흐름 총평) */}
          <div className="daily-fortune-review">
            <div className="daily-fortune-review-top">
              <span className="daily-review-grade">오늘의 평 · {scoreComment.grade}</span>
              {typeof data.score === 'number' && (
                <span className="daily-review-score">{data.score}점</span>
              )}
            </div>
            <p className="daily-fortune-review-text">{scoreComment.comment}</p>
          </div>

          {/* 핵심 지표 배지 */}
          <div className="daily-fortune-badges">
            {data.factors?.sipsin?.label && (
              <span className="daily-badge">십신: {data.factors.sipsin.label}</span>
            )}
            {data.factors?.unseong?.label && (
              <span className="daily-badge">12운성: {data.factors.unseong.label}</span>
            )}
            {data.luckyColorKey && (
              <span className="daily-badge">행운 색: {data.luckyColorKey}</span>
            )}
            {typeof data.luckyNumber === 'number' && (
              <span className="daily-badge">행운 숫자: {data.luckyNumber}</span>
            )}
          </div>

          {/* 항목별 구분 카드 */}
          <div className="daily-fortune-grid">
            {cards.map((card) => (
              <div
                key={card.key}
                className={`daily-fortune-item-card${card.primary ? ' is-primary' : ''}`}
              >
                <div className="daily-fortune-item-title">{card.title}</div>
                <p className="daily-fortune-item-text">{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};