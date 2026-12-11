import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import React from 'react';

import { DailyFortuneSection } from './components/DailyFortuneSection';
import { FortuneDetail } from './components/FortuneDetail';
import { FortuneForm } from './components/FortuneForm';
import { FortuneSummary } from './components/FortuneSummary';
import { RecentLookupBar } from './components/RecentLookupBar';
import { TojeongHeader } from './components/TojeongHeader';
import { useTojeongApp } from './hooks/useTojeongApp';
import { UI_TEXTS, type LangCode } from './utils/i18n';

import './styles/Home.css';

const PAGE_TITLES: Record<LangCode, string> = {
  ko: '4SKY · 토정비결',
  en: '4SKY · Tojeong Bigyeol',
  zh: '4SKY · 土亭秘诀',
  ja: '4SKY · 土亭秘訣',
  es: '4SKY · Tojeong Bigyeol',
};

const LOADING_LABELS: Record<LangCode, string> = {
  ko: '조회 중...',
  en: 'Loading...',
  zh: '正在查询...',
  ja: '読み込み中...',
  es: 'Consultando...',
};

const SECTION_TITLES: Record<LangCode, string> = {
  ko: '토정 비결',
  en: 'Tojeong Bigyeol',
  zh: '土亭秘诀',
  ja: '土亭秘訣',
  es: 'Tojeong Bigyeol',
};

const SHARE_LABELS: Record<LangCode, string> = {
  ko: '결과 공유',
  en: 'Share Result',
  zh: '分享结果',
  ja: '結果を共有',
  es: 'Compartir Resultado',
};

const App: React.FC = () => {
  const {
    lang,
    setLang,
    formValues,
    activeQuery,
    mapped,
    summaryData,
    isLoading,
    errorMsg,
    eventIndex,
    dailyFortune,
    dailyLoading,
    dailyError,
    history,
    shareStatus,
    handleSubmitForm,
    handleReplayHistory,
    handleClearHistory,
    handleShareResult,
    prevEvent,
    nextEvent,
  } = useTojeongApp();

  const activeLang = (UI_TEXTS[lang] ? lang : 'ko') as LangCode;
  const t = UI_TEXTS[activeLang] || UI_TEXTS.ko;

  const pageTitle = PAGE_TITLES[activeLang] || PAGE_TITLES.ko;
  const loadingText = t?.form?.loadingText || LOADING_LABELS[activeLang] || LOADING_LABELS.ko;
  const sectionTitle = SECTION_TITLES[activeLang] || SECTION_TITLES.ko;
  const shareButtonText = SHARE_LABELS[activeLang] || SHARE_LABELS.ko;
  const includeModernFlag = Boolean(
    activeQuery?.values?.includeModern ?? formValues.includeModern
  );

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{pageTitle}</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="tojeong-content">
        <div className="sky-container">
          <TojeongHeader lang={activeLang} onLangChange={setLang} />

          <RecentLookupBar
            items={history}
            isLoading={isLoading}
            onReplay={handleReplayHistory}
            onClear={handleClearHistory}
          />

          <FortuneForm
            initialValues={formValues}
            onSubmitForm={(values) => handleSubmitForm(values, { lang: activeLang })}
            texts={t?.form}
            isLoading={isLoading}
          />

          <DailyFortuneSection
            lang={activeLang}
            data={dailyFortune}
            isLoading={dailyLoading}
            errorMsg={dailyError}
            monthlyFortunes={mapped?.detail?.months}
          />

          {isLoading && <div className="panel status-panel">{loadingText}</div>}
          {errorMsg && <div className="panel status-panel error">{errorMsg}</div>}

          {summaryData && mapped && !isLoading && (
            <section className="panel result">
              <div className="daily-fortune-header">
                <div>
                  <h3>{sectionTitle}</h3>
                </div>
              </div>

              <div className="daily-fortune-body">
                <FortuneSummary
                  data={summaryData}
                  eventIndex={eventIndex}
                  onPrevEvent={prevEvent}
                  onNextEvent={nextEvent}
                  texts={t?.summary}
                />

                <FortuneDetail
                  data={mapped.detail}
                  includeModern={includeModernFlag}
                  texts={t?.detail}
                  footerSlot={
                    <div className="result-footer-bar">
                      <div className="result-actions">
                        <button
                          type="button"
                          className="share-btn"
                          onClick={handleShareResult}
                        >
                          {shareButtonText}
                        </button>
                        {shareStatus && <span className="share-status">{shareStatus}</span>}
                      </div>

                      {/* 추후 다른 운세·시즌 메뉴나 부가 기능을 얹을 확장 슬롯 */}
                      <div className="extension-slot" data-slot="post-result" />
                    </div>
                  }
                />
              </div>
            </section>
          )}
        </div>
      </IonContent>
    </IonPage>
  );
};

export default App;