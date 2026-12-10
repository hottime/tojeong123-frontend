src/
├── types/
│   └── fortune.ts          # 폼, API 응답, 요약/상세, 최근 기록 타입 정의
├── storage/
│   └── skyStorage.ts       # 4sky_prefs_v1, 4sky_history_v1 안전 저장/조회/삭제
├── hooks/
│   └── useTojeongApp.ts    # 언어, 조회 실행, URL 쿼리 자동 조회, 최근 기록, 공유 상태 관리
├── components/
│   ├── HeaderBar.tsx       # 브랜드 + 다국어 전환
│   ├── RecentBar.tsx       # 원탭 재조회 + 최근 기록 칩(최대 5개) + 지우기
│   ├── FortuneForm.tsx     # 생년월일·양/음력·윤달·연도 입력 폼 (외부 값 동기화)
│   ├── FortuneSummary.tsx  # 띠/괘 배너 + 달력/날씨/역사·신문 이벤트 카드
│   └── FortuneDetail.tsx   # 총운(현대/원문 토글) + 12개월 월운 + 공유/확장 슬롯
└── App.tsx                 # 화면 조립만 담당 (비즈니스 로직 없음)

깔끔한 레이어 분리: types/ → storage/ → hooks/ → components/ → App.tsx

로그인 없는 기록 & 재방문 흐름: 4sky_prefs_v1(입력값 자동 저장), 4sky_history_v1(최근 조회 기록 최대 12개, 중복 시 최상단 이동, 전체 지우기), 원탭 바로 보기, 최근 기록 칩

공유 링크 & 자동 조회: ?birth=...&cal=...&year=...&leap=1&lang=...로 들어올 때 자동 파싱 및 1회 조회, 결과 화면에서 네이티브 공유 + 클립보드 복사 지원

추후 확장 슬롯: 결과 하단과 메인 화면 흐름에 나중에 다른 운세·시즌 메뉴나 부가 기능을 얹기 쉬운 자리 확보

Ionic React + Capacitor 호환: 화면 외곽은 @ionic/react를 쓰고 내부는 순수 React + 시맨틱/클래스 기반 UI로 깔끔하게 유지