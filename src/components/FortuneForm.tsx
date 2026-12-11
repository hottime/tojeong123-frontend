import React, { useState } from 'react';

import { UI_TEXTS } from '../utils/i18n';

export interface FortuneFormValues {
  birthDate: string;
  calendar: 'solar' | 'lunar';
  targetYear: number;
  isLeapMonth: boolean;
  includeModern: boolean;
}

interface FortuneFormProps {
  initialValues?: FortuneFormValues;
  onSubmitForm: (values: FortuneFormValues) => void | Promise<void>;
  texts?: (typeof UI_TEXTS)['ko']['form'];
  isLoading?: boolean;
}

const FALLBACK_VALUES: FortuneFormValues = {
  birthDate: '1970-09-16',
  calendar: 'lunar',
  targetYear: 2027,
  isLeapMonth: false,
  includeModern: true,
};

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, idx) => idx + 1);

function normalizeLeapMonth(calendar: 'solar' | 'lunar', isLeapMonth: boolean): boolean {
  return calendar === 'solar' ? false : Boolean(isLeapMonth);
}

function parseBirthDate(dateStr: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dateStr || '').trim());
  if (!match) {
    return { year: 2006, month: 2, day: 14 };
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function formatBirthDate(year: number, month: number, day: number): string {
  const maxDay = getDaysInMonth(year, month);
  const safeDay = Math.min(Math.max(day, 1), maxDay);
  const yyyy = String(year).padStart(4, '0');
  const mm = String(month).padStart(2, '0');
  const dd = String(safeDay).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const FortuneForm: React.FC<FortuneFormProps> = ({
  initialValues = FALLBACK_VALUES,
  onSubmitForm,
  texts = UI_TEXTS.ko.form,
  isLoading = false,
}) => {
  const normalizedInitialLeap = normalizeLeapMonth(
    initialValues.calendar,
    initialValues.isLeapMonth
  );

  const [birthDate, setBirthDate] = useState<string>(initialValues.birthDate);
  const [calendar, setCalendar] = useState<'solar' | 'lunar'>(initialValues.calendar);
  const [targetYear, setTargetYear] = useState<number>(initialValues.targetYear);
  const [isLeapMonth, setIsLeapMonth] = useState<boolean>(normalizedInitialLeap);
  const [includeModern, setIncludeModern] = useState<boolean>(initialValues.includeModern);

  const [prevInitialValues, setPrevInitialValues] = useState<FortuneFormValues>({
    birthDate: initialValues.birthDate,
    calendar: initialValues.calendar,
    targetYear: initialValues.targetYear,
    isLeapMonth: normalizedInitialLeap,
    includeModern: initialValues.includeModern,
  });

  if (
    prevInitialValues.birthDate !== initialValues.birthDate ||
    prevInitialValues.calendar !== initialValues.calendar ||
    prevInitialValues.targetYear !== initialValues.targetYear ||
    prevInitialValues.isLeapMonth !== normalizedInitialLeap ||
    prevInitialValues.includeModern !== initialValues.includeModern
  ) {
    const nextSnapshot: FortuneFormValues = {
      birthDate: initialValues.birthDate,
      calendar: initialValues.calendar,
      targetYear: initialValues.targetYear,
      isLeapMonth: normalizedInitialLeap,
      includeModern: initialValues.includeModern,
    };
    setPrevInitialValues(nextSnapshot);
    setBirthDate(nextSnapshot.birthDate);
    setCalendar(nextSnapshot.calendar);
    setTargetYear(nextSnapshot.targetYear);
    setIsLeapMonth(nextSnapshot.isLeapMonth);
    setIncludeModern(nextSnapshot.includeModern);
  }

  const { year, month, day } = parseBirthDate(birthDate);

  const startYear = Math.max(2030, targetYear + 5, year);
  const endYear = Math.min(1920, year);
  const yearOptions: number[] = [];
  for (let y = startYear; y >= endYear; y -= 1) {
    yearOptions.push(y);
  }

  const daysInMonth = getDaysInMonth(year, month);
  const dayOptions = Array.from({ length: daysInMonth }, (_, idx) => idx + 1);

  const updateBirthPart = (nextYear: number, nextMonth: number, nextDay: number) => {
    setBirthDate(formatBirthDate(nextYear, nextMonth, nextDay));
  };

  const handleCalendarChange = (nextCalendar: 'solar' | 'lunar') => {
    setCalendar(nextCalendar);
    if (nextCalendar === 'solar') {
      setIsLeapMonth(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const safeYear =
      Number.isFinite(targetYear) && targetYear >= 1900 && targetYear <= 2100
        ? targetYear
        : FALLBACK_VALUES.targetYear;
    const normalizedBirth = formatBirthDate(year, month, day);

    onSubmitForm({
      birthDate: normalizedBirth,
      calendar,
      targetYear: safeYear,
      isLeapMonth: calendar === 'lunar' ? isLeapMonth : false,
      includeModern,
    });
  };

  return (
    <section className="panel">
      <form id="fortuneForm" onSubmit={handleSubmit}>
        <div className="form-layout">
          <div className="date-group">
            <div className="date-row">
              <div className="birth-field">
                <label htmlFor="birthYear">{texts.birthDateLabel}</label>
                <div className="birth-ymd-group">
                  <select
                    id="birthYear"
                    aria-label="생년"
                    value={year}
                    onChange={(e) => updateBirthPart(Number(e.target.value), month, day)}
                  >
                    {yearOptions.map((y) => (
                      <option key={y} value={y}>
                        {y}년
                      </option>
                    ))}
                  </select>

                  <select
                    id="birthMonth"
                    aria-label="생월"
                    value={month}
                    onChange={(e) => updateBirthPart(year, Number(e.target.value), day)}
                  >
                    {MONTH_OPTIONS.map((m) => (
                      <option key={m} value={m}>
                        {String(m).padStart(2, '0')}월
                      </option>
                    ))}
                  </select>

                  <select
                    id="birthDay"
                    aria-label="생일"
                    value={Math.min(day, daysInMonth)}
                    onChange={(e) => updateBirthPart(year, month, Number(e.target.value))}
                  >
                    {dayOptions.map((d) => (
                      <option key={d} value={d}>
                        {String(d).padStart(2, '0')}일
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="calendar-field">
                <label htmlFor="calendar">{texts.calendarLabel}</label>
                <select
                  id="calendar"
                  value={calendar}
                  onChange={(e) =>
                    handleCalendarChange(e.target.value as 'solar' | 'lunar')
                  }
                >
                  <option value="lunar">
                    {texts.lunarOption} (lunar)
                  </option>
                  <option value="solar">
                    {texts.solarOption} (solar)
                  </option>
                </select>
              </div>
            </div>

            <label
              htmlFor="isLeapMonth"
              className={`leap-label ${calendar === 'solar' ? 'is-disabled' : ''}`}
            >
              <input
                id="isLeapMonth"
                type="checkbox"
                checked={isLeapMonth}
                disabled={calendar === 'solar'}
                onChange={(e) => setIsLeapMonth(e.target.checked)}
              />
              <span>{texts.leapMonthLabel}</span>
            </label>
          </div>

          <div className="lookup-group">
            <div className="year-field">
              <label htmlFor="targetYear">{texts.targetYearLabel}</label>
              <input
                id="targetYear"
                type="number"
                min={1900}
                max={2100}
                value={targetYear}
                onChange={(e) => setTargetYear(Number(e.target.value))}
                required
              />
            </div>

            <button
              type="submit"
              id="submitBtn"
              className="primary lookup-btn"
              disabled={isLoading}
            >
              {isLoading ? texts.loadingText : texts.submitButton}
            </button>
          </div>
        </div>

        <div className="form-options">
          <label htmlFor="includeModern" className="inline-check">
            <input
              id="includeModern"
              type="checkbox"
              checked={includeModern}
              onChange={(e) => setIncludeModern(e.target.checked)}
            />
            <span>{texts.includeModernLabel}</span>
          </label>
        </div>
      </form>
    </section>
  );
};