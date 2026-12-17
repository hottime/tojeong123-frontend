import type { FortuneDetailData } from '../components/FortuneDetail';
import type { FortuneFormValues } from '../components/FortuneForm';
import type { FortuneSummaryData } from '../components/FortuneSummary';
import type { LangCode } from '../components/TojeongHeader';

export interface TojeongResultPayload {
  summary: FortuneSummaryData;
  detail: FortuneDetailData;
}

export async function fetchTojeongFortune(
  values: FortuneFormValues,
  lang: LangCode
): Promise<TojeongResultPayload> {
  // 1) 기존 birthday.js / app.js에 있던 괘 계산 및 API 요청 로직을 여기에 옮깁니다.
  // 예시:
  // const res = await fetch('/api/tojeong', {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ ...values, lang }),
  // });
  // if (!res.ok) throw new Error('운세 조회 실패');
  // const raw = await res.json();

  // 아래는 기존 JS 계산/응답 값을 컴포넌트 타입에 맞게 매핑하는 자리입니다.
  return {
    summary: {
      gwaeParts: '상괘 · 중괘 · 하괘',
      gwaeCode: '123',
      cacheBadge: `${values.targetYear}년 · ${lang.toUpperCase()}`,
      birthZodiac: { visible: false, label: '', img: '' },
      gwaeZodiac: { visible: false, label: '', img: '' },
      calendarInfo: {
        main: `${values.birthDate} (${values.calendar})`,
        sub: values.isLeapMonth ? '음력 윤달 적용' : '평달 기준',
      },
      weatherInfo: {
        main: '맑음',
        sub: '기존 birthday.js 날씨 데이터 연결 자리',
      },
      events: [
        {
          main: '기존 birthday.js 사건 데이터 연결 자리',
          sub: '이전/다음 사건 버튼으로 순환 가능',
        },
      ],
    },
    detail: {
      modernSummary: '기존 app.js에서 받아온 현대어 총운을 넣습니다.',
      rawChongun: '기존 app.js에서 받아온 한국어 원문 총운을 넣습니다.',
      months: Array.from({ length: 12 }, (_, idx) => ({
        month: idx + 1,
        title: `${idx + 1}월`,
        summary: `${idx + 1}월 운세 요약 데이터`,
      })),
      disclaimer: '기존 app.js 안내 문구 연결 자리',
    },
  };
}