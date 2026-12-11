import React, { useEffect, useRef } from 'react';
import { IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react';
import { UI_TEXTS } from './utils/i18n';
import { TojeongHeader } from './components/TojeongHeader';
import { RecentLookupBar } from './components/RecentLookupBar';
import { FortuneForm } from './components/FortuneForm';
import { FortuneSummary } from './components/FortuneSummary';
import { FortuneDetail } from './components/FortuneDetail';
import { DailyFortuneSection } from './components/DailyFortuneSection';
import { useTojeongApp } from './hooks/useTojeongApp';

import './styles/Home.css';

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
    refreshDailyFortune,
    handleReplayHistory,
    handleClearHistory,
    handleShareResult,
    prevEvent,
    nextEvent,
  } = useTojeongApp();

  const t = UI_TEXTS[lang] || UI_TEXTS.ko;
  const isFirstRenderRef = useRef(true);
  const langSyncSeqRef = useRef(0);

  // 언어가 바뀔 때 이미 조회된 조건이 있으면 새 언어로 오늘의 운세 및 토정비결을 다시 불러옵니다.
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }

    if (!activeQuery) return;

    const seq = ++langSyncSeqRef.current;
    const controller = new AbortController();

    const syncByLang = async () => {
      try {
        await Promise.all([
          typeof refreshDailyFortune === 'function'
            ? refreshDailyFortune({ lang, signal: controller.signal })
            : Promise.resolve(),
          typeof handleSubmitForm === 'function' && activeQuery?.values
            ? handleSubmitForm(activeQuery.values, { lang, signal: controller.signal })
            : Promise.resolve(),
        ]);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        if (seq !== langSyncSeqRef.current) return;
      }
    };

    syncByLang();

    return () => {
      controller.abort();
    };
  }, [lang, activeQuery, handleSubmitForm, refreshDailyFortune]);

  const pageTitle = t?.appTitle || '4SKY · 토정비결';
  const loadingText = t?.common?.loading || '조회 중...';
  const sectionTitle = t?.result?.sectionTitle || '토정 비결';
  const shareButtonText = t?.result?.shareButton || '결과 공유';
  const includeModernFlag = activeQuery?.values?.includeModern ?? formValues.includeModern;

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>{pageTitle}</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="tojeong-content">
        <div className="sky-container">
          <TojeongHeader
            lang={lang}
            onLangChange={setLang}
            texts={t?.header}
          />

          <RecentLookupBar
            lang={lang}
            items={history}
            isLoading={isLoading}
            onReplay={handleReplayHistory}
            onClear={handleClearHistory}
            texts={t?.recent}
          />

          <FortuneForm
            lang={lang}
            initialValues={formValues}
            onSubmitForm={(values) => handleSubmitForm(values, { lang })}
            texts={t?.form}
            isLoading={isLoading}
          />

          <DailyFortuneSection
            lang={lang}
            data={dailyFortune}
            isLoading={dailyLoading}
            errorMsg={dailyError}
            monthlyFortunes={mapped?.detail?.months}
            onRefresh={() => refreshDailyFortune?.({ lang })}
            texts={t?.daily}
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
                  lang={lang}
                  data={summaryData}
                  eventIndex={eventIndex}
                  onPrevEvent={prevEvent}
                  onNextEvent={nextEvent}
                  texts={t?.summary}
                />

                <FortuneDetail
                  lang={lang}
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