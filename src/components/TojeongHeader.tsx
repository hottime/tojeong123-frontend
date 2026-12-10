import React from 'react';
import { UI_TEXTS, type LangCode } from '../utils/i18n';

export type { LangCode };

interface TojeongHeaderProps {
  lang: LangCode;
  onLangChange: (nextLang: LangCode) => void;
  texts?: (typeof UI_TEXTS)['ko']['header'];
}

export const TojeongHeader: React.FC<TojeongHeaderProps> = ({
  lang,
  onLangChange,
  texts = UI_TEXTS.ko.header,
}) => {
  return (
    <header className="sky-header">
      <div className="header-main">
        <div className="eyebrow">{texts.eyebrow}</div>
        <h1>{texts.title}</h1>
        <p className="subtitle">{texts.subtitle}</p>
      </div>

      <div className="lang-box">
        <label htmlFor="langSelect">{texts.langLabel}</label>
        <select
          id="langSelect"
          value={lang}
          onChange={(e) => onLangChange(e.target.value as LangCode)}
        >
          <option value="ko">한국어 (KO)</option>
          <option value="en">English (EN)</option>
          <option value="zh">中文 (ZH)</option>
          <option value="ja">日本語 (JA)</option>
          <option value="es">Español (ES)</option>
        </select>
      </div>
    </header>
  );
};