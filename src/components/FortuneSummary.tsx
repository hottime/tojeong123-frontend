import React from 'react';
import { UI_TEXTS } from '../utils/i18n';
import type { BirthdayCardItem } from '../utils/birthdayService';

export interface ZodiacDisplay {
  visible: boolean;
  label: string;
  img: string;
}

export interface FortuneSummaryData {
  gwaeParts: string;
  gwaeCode: string;
  cacheBadge: string;
  birthZodiac: ZodiacDisplay;
  gwaeZodiac: ZodiacDisplay;
  calendarInfo: BirthdayCardItem;
  weatherInfo: BirthdayCardItem;
  events: BirthdayCardItem[];
}

interface FortuneSummaryProps {
  data: FortuneSummaryData;
  eventIndex: number;
  onPrevEvent: () => void;
  onNextEvent: () => void;
  texts?: (typeof UI_TEXTS)['ko']['summary'];
}

interface ZodiacBoxProps {
  boxId: string;
  roleId: string;
  imgId: string;
  labelId: string;
  roleLabel: string;
  zodiac: ZodiacDisplay;
}

function splitCalendarSubLines(sub: string): string[] {
  if (!sub) return [];
  return sub
    .split(/\r?\n|·|\s+(?=Lunar\b)/i)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitTwoSubLines(sub: string): { line1: string; line2: string } {
  const normalized = (sub || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return { line1: '', line2: '' };
  }

  if (normalized.includes('\n')) {
    const parts = normalized
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      line1: parts[0] || '',
      line2: parts.slice(1).join(' · '),
    };
  }

  const lastSepIdx = normalized.lastIndexOf(' · ');
  if (lastSepIdx === -1) {
    return { line1: '', line2: normalized };
  }

  return {
    line1: normalized.slice(0, lastSepIdx).trim(),
    line2: normalized.slice(lastSepIdx + 3).trim(),
  };
}

const ZodiacBox: React.FC<ZodiacBoxProps> = ({
  boxId,
  roleId,
  imgId,
  labelId,
  roleLabel,
  zodiac,
}) => {
  if (!zodiac.visible) return null;

  return (
    <div id={boxId} className="zodiac-box">
      <span id={roleId} className="zodiac-role">
        {roleLabel}
      </span>
      {zodiac.img && (
        <img
          id={imgId}
          src={zodiac.img}
          alt={zodiac.label}
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      )}
      <span id={labelId} className="zodiac-label">
        {zodiac.label}
      </span>
    </div>
  );
};

export const FortuneSummary: React.FC<FortuneSummaryProps> = ({
  data,
  eventIndex,
  onPrevEvent,
  onNextEvent,
  texts = UI_TEXTS.ko.summary,
}) => {
  const safeEvents = Array.isArray(data.events) ? data.events : [];
  const currentEvent: BirthdayCardItem & { category?: string } =
    safeEvents.length > 0
      ? safeEvents[eventIndex % safeEvents.length]
      : { main: '-', sub: '' };

  const hasMultipleEvents = safeEvents.length > 1;
  const isNewspaperEvent = currentEvent.category === 'newspaper';
  const calendarLines = splitCalendarSubLines(data.calendarInfo?.sub || '');
  const cleanGwaeCode = (data.gwaeCode || '').trim();
  const shouldAppendSuffix =
    Boolean(texts.gwaeSuffix) &&
    cleanGwaeCode.length > 0 &&
    !cleanGwaeCode.endsWith(texts.gwaeSuffix);

  const weatherLines = splitTwoSubLines(data.weatherInfo?.sub || '');
  const eventSubLines = currentEvent.sub ? splitTwoSubLines(currentEvent.sub) : null;

  return (
    <>
      <div className="gwae-banner">
        <div className="gwae-main">
          <div className="zodiac-pair">
            <ZodiacBox
              boxId="birthZodiacBox"
              roleId="birthZodiacRole"
              imgId="birthZodiacImg"
              labelId="birthZodiacLabel"
              roleLabel={texts.birthZodiacRole}
              zodiac={data.birthZodiac}
            />

            <ZodiacBox
              boxId="gwaeZodiacBox"
              roleId="gwaeZodiacRole"
              imgId="gwaeZodiacImg"
              labelId="gwaeZodiacLabel"
              roleLabel={texts.gwaeZodiacRole}
              zodiac={data.gwaeZodiac}
            />

            <div className="gwae-card">
              <span className="zodiac-role">괘</span>
              <div id="gwaeCode" className="gwae-code">
                {cleanGwaeCode}
                {shouldAppendSuffix ? texts.gwaeSuffix : ''}
              </div>
              {data.gwaeParts && (
                <div id="gwaeParts" className="gwae-sub">
                  {data.gwaeParts}
                </div>
              )}
            </div>
          </div>

          {data.cacheBadge && (
            <div className="gwae-side-meta">
              <span id="cacheBadge" className="pill quiet-badge">
                {data.cacheBadge}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="birthday-grid">
        <div className="birthday-card">
          <div className="birthday-card-title">{texts.calCardTitle}</div>
          <div id="bdayCalendarMain" className="birthday-card-main">
            {data.calendarInfo?.main || '-'}
          </div>
          {calendarLines.length > 0 ? (
            <div id="bdayCalendarSub" className="birthday-card-sub">
              {calendarLines.map((line, idx) => (
                <div key={`${line}-${idx}`} className="calendar-date-line">
                  {line}
                </div>
              ))}
            </div>
          ) : (
            data.calendarInfo?.sub && (
              <div id="bdayCalendarSub" className="birthday-card-sub">
                {data.calendarInfo.sub}
              </div>
            )
          )}
        </div>

        <div className="birthday-card">
          <div className="birthday-card-title">{texts.weatherCardTitle}</div>
          <div id="bdayWeatherMain" className="birthday-card-main">
            {data.weatherInfo?.main || '-'}
          </div>
          {(weatherLines.line1 || weatherLines.line2) && (
            <div id="bdayWeatherSub" className="birthday-card-sub">
              {weatherLines.line1 && (
                <div className="weather-sub-line">{weatherLines.line1}</div>
              )}
              {weatherLines.line2 && (
                <div className="weather-source-line">{weatherLines.line2}</div>
              )}
            </div>
          )}
        </div>

        <div className={`birthday-card ${isNewspaperEvent ? 'is-newspaper' : ''}`}>
          <div className="birthday-card-title">
            {isNewspaperEvent ? `${texts.eventCardTitle} · 종이신문` : texts.eventCardTitle}
          </div>

          <div className="event-stage">
            {hasMultipleEvents && (
              <button
                type="button"
                id="prevEventBtn"
                className="event-side-btn"
                onClick={onPrevEvent}
                aria-label={texts.prevEventBtn}
                title={texts.prevEventBtn}
              >
                ‹
              </button>
            )}

            <div className="event-body">
              <div id="bdayEventMain" className="birthday-card-main">
                {currentEvent.main}
              </div>

              {eventSubLines && (eventSubLines.line1 || eventSubLines.line2) && (
                <div id="bdayEventSub" className="birthday-card-sub">
                  {eventSubLines.line1 && (
                    <div className="event-meta-line">{eventSubLines.line1}</div>
                  )}
                  {eventSubLines.line2 && (
                    <div className="event-source-line">
                      {currentEvent.url ? (
                        <a
                          href={currentEvent.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`event-source-link ${isNewspaperEvent ? 'newspaper-link' : ''}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isNewspaperEvent
                            ? `${eventSubLines.line2} · 지면 열기 ↗`
                            : eventSubLines.line2}
                        </a>
                      ) : (
                        eventSubLines.line2
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {hasMultipleEvents && (
              <button
                type="button"
                id="nextEventBtn"
                className="event-side-btn"
                onClick={onNextEvent}
                aria-label={texts.nextEventBtn}
                title={texts.nextEventBtn}
              >
                ›
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
};