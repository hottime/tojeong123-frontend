export type LangCode = 'ko' | 'en' | 'zh' | 'ja' | 'es';

export interface UiTranslations {
  header: {
    eyebrow: string;
    title: string;
    subtitle: string;
    langLabel: string;
  };
  form: {
    birthDateLabel: string;
    calendarLabel: string;
    solarOption: string;
    lunarOption: string;
    targetYearLabel: string;
    leapMonthLabel: string;
    includeModernLabel: string;
    submitButton: string;
    loadingText: string;
  };
  summary: {
    birthZodiacRole: string;
    gwaeZodiacRole: string;
    gwaeSuffix: string;
    sangPrefix: string;
    jungPrefix: string;
    haPrefix: string;
    calCardTitle: string;
    weatherCardTitle: string;
    eventCardTitle: string;
    prevEventBtn: string;
    nextEventBtn: string;
  };
  detail: {
    chongunHeading: string;
    monthlyHeading: string;
    collapseOriginal: string;
    expandOriginal: string;
    monthSuffix: string;
  };
}

export const UI_TEXTS: Record<LangCode, UiTranslations> = {
  ko: {
    header: {
      eyebrow: 'TOJEONG BIGYEOL · 123',
      title: '토정비결(土亭祕訣) 123',
      subtitle: '생년월일과 당년 기준으로 괘와 총운·월별운을 확인합니다.',
      langLabel: '언어 선택',
    },
    form: {
      birthDateLabel: '생년월일',
      calendarLabel: '양력 / 음력',
      solarOption: '양력',
      lunarOption: '음력',
      targetYearLabel: '운세 대상 연도',
      leapMonthLabel: '음력 윤달',
      includeModernLabel: '현대어 풀이 함께 보기',
      submitButton: '운세 보기',
      loadingText: '조회 중...',
    },
    summary: {
      birthZodiacRole: '내 띠',
      gwaeZodiacRole: '괘·연도',
      gwaeSuffix: '',
      sangPrefix: '상괘',
      jungPrefix: '중괘',
      haPrefix: '하괘',
      calCardTitle: '요일 · 몇째 주',
      weatherCardTitle: '그 날 날씨',
      eventCardTitle: '그 날 큰일',
      prevEventBtn: '이전 사건',
      nextEventBtn: '다음 사건',
    },
    detail: {
      chongunHeading: '총운(總運)',
      monthlyHeading: '월별운(1~12월)',
      collapseOriginal: '한국어 원문 접기',
      expandOriginal: '한국어 원문 보기',
      monthSuffix: '월',
    },
  },
  en: {
    header: {
      eyebrow: 'TOJEONG BIGYEOL · 123',
      title: 'Tojeong Bigyeol 123',
      subtitle: 'Check your annual trigram/hexagram, overall fortune, and monthly outlook.',
      langLabel: 'Language',
    },
    form: {
      birthDateLabel: 'Birth Date',
      calendarLabel: 'Calendar',
      solarOption: 'Solar',
      lunarOption: 'Lunar',
      targetYearLabel: 'Target Year',
      leapMonthLabel: 'Leap Month',
      includeModernLabel: 'Include Modern Reading',
      submitButton: 'View Fortune',
      loadingText: 'Loading...',
    },
    summary: {
      birthZodiacRole: 'My Zodiac',
      gwaeZodiacRole: 'Gwae · Year',
      gwaeSuffix: '',
      sangPrefix: 'Upper',
      jungPrefix: 'Middle',
      haPrefix: 'Lower',
      calCardTitle: 'Day · Week',
      weatherCardTitle: 'Birthday Weather',
      eventCardTitle: 'On This Day',
      prevEventBtn: 'Prev',
      nextEventBtn: 'Next',
    },
    detail: {
      chongunHeading: 'Overall Fortune',
      monthlyHeading: 'Monthly Fortune (Jan–Dec)',
      collapseOriginal: 'Hide Original',
      expandOriginal: 'Show Original',
      monthSuffix: '',
    },
  },
  zh: {
    header: {
      eyebrow: '土亭秘诀 · 123',
      title: '土亭秘诀 123',
      subtitle: '根据出生日期与流年查看卦象、总运与每月运势。',
      langLabel: '语言选择',
    },
    form: {
      birthDateLabel: '出生日期',
      calendarLabel: '公历 / 农历',
      solarOption: '公历',
      lunarOption: '农历',
      targetYearLabel: '运势年份',
      leapMonthLabel: '闰月',
      includeModernLabel: '同时显示现代解读',
      submitButton: '查看运势',
      loadingText: '查询中...',
    },
    summary: {
      birthZodiacRole: '本命生肖',
      gwaeZodiacRole: '卦象 · 年份',
      gwaeSuffix: '卦',
      sangPrefix: '上卦',
      jungPrefix: '中卦',
      haPrefix: '下卦',
      calCardTitle: '星期 · 第几周',
      weatherCardTitle: '当日天气',
      eventCardTitle: '历史上的今天',
      prevEventBtn: '上一条',
      nextEventBtn: '下一条',
    },
    detail: {
      chongunHeading: '总运',
      monthlyHeading: '每月运势 (1~12月)',
      collapseOriginal: '收起原文',
      expandOriginal: '展开原文',
      monthSuffix: '月',
    },
  },
  ja: {
    header: {
      eyebrow: '土亭秘訣 · 123',
      title: '土亭秘訣 123',
      subtitle: '生年月日と対象年から卦・総運・月別運勢を確認します。',
      langLabel: '言語選択',
    },
    form: {
      birthDateLabel: '生年月日',
      calendarLabel: '太陽暦 / 太陰暦',
      solarOption: '新暦',
      lunarOption: '旧暦',
      targetYearLabel: '対象年',
      leapMonthLabel: '閏月',
      includeModernLabel: '現代語訳も表示',
      submitButton: '運勢を見る',
      loadingText: '検索中...',
    },
    summary: {
      birthZodiacRole: '自分の干支',
      gwaeZodiacRole: '卦 · 年',
      gwaeSuffix: '卦',
      sangPrefix: '上卦',
      jungPrefix: '中卦',
      haPrefix: '下卦',
      calCardTitle: '曜日 · 第何週',
      weatherCardTitle: 'その日の天気',
      eventCardTitle: 'その日の出来事',
      prevEventBtn: '前へ',
      nextEventBtn: '次へ',
    },
    detail: {
      chongunHeading: '総運',
      monthlyHeading: '月別運勢 (1〜12月)',
      collapseOriginal: '原文を閉じる',
      expandOriginal: '原文を見る',
      monthSuffix: '月',
    },
  },
  es: {
    header: {
      eyebrow: 'TOJEONG BIGYEOL · 123',
      title: 'Tojeong Bigyeol 123',
      subtitle: 'Consulta tu fortuna anual general y mensual según tu fecha y el año objetivo.',
      langLabel: 'Idioma',
    },
    form: {
      birthDateLabel: 'Fecha de nacimiento',
      calendarLabel: 'Calendario',
      solarOption: 'Solar',
      lunarOption: 'Lunar',
      targetYearLabel: 'Año objetivo',
      leapMonthLabel: 'Mes bisiesto',
      includeModernLabel: 'Incluir lectura moderna',
      submitButton: 'Ver fortuna',
      loadingText: 'Consultando...',
    },
    summary: {
      birthZodiacRole: 'Mi signo',
      gwaeZodiacRole: 'Gwae · Año',
      gwaeSuffix: '',
      sangPrefix: 'Superior',
      jungPrefix: 'Medio',
      haPrefix: 'Inferior',
      calCardTitle: 'Día · Semana',
      weatherCardTitle: 'Clima del día',
      eventCardTitle: 'En este día',
      prevEventBtn: 'Anterior',
      nextEventBtn: 'Siguiente',
    },
    detail: {
      chongunHeading: 'Fortuna general',
      monthlyHeading: 'Fortuna mensual (1–12)',
      collapseOriginal: 'Ocultar original',
      expandOriginal: 'Ver original',
      monthSuffix: '',
    },
  },
};