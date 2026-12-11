import React from 'react';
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

  const t = UI_TEXTS[lang];

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>4SKY · 토정비결</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="tojeong-content">
        <div className="sky-container">
          <TojeongHeader lang={lang} onLangChange={setLang} texts={t.header} />

          <RecentLookupBar
            items={history}
            isLoading={isLoading}
            onReplay={handleReplayHistory}
            onClear={handleClearHistory}
          />

          <FortuneForm
            initialValues={formValues}
            onSubmitForm={handleSubmitForm}
            texts={t.form}
            isLoading={isLoading}
          />

          <DailyFortuneSection
            data={dailyFortune}
            isLoading={dailyLoading}
            errorMsg={dailyError}
            onRefresh={refreshDailyFortune}
            monthlyFortunes={mapped?.detail?.months}
          />

          {isLoading && <div className="panel status-panel">조회 중...</div>}
          {errorMsg && <div className="panel status-panel error">{errorMsg}</div>}

          {summaryData && mapped && !isLoading && (
            <section className="panel result">
              <div className="daily-fortune-header">
                <div>
                  <h3>토정 비결</h3>
                </div>
              </div>

              <div className="daily-fortune-body">
                <FortuneSummary
                  data={summaryData}
                  eventIndex={eventIndex}
                  onPrevEvent={prevEvent}
                  onNextEvent={nextEvent}
                  texts={t.summary}
                />

                <FortuneDetail
                  data={mapped.detail}
                  includeModern={activeQuery?.values.includeModern ?? formValues.includeModern}
                  texts={t.detail}
                  footerSlot={
                    <div className="result-footer-bar">
                      <div className="result-actions">
                        <button
                          type="button"
                          className="share-btn"
                          onClick={handleShareResult}
                        >
                          결과 공유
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