import React from 'react';
import { ArrowLeft, Shield, FileText } from 'lucide-react';
import type { LanguageMode } from '../types/study';

interface LegalPagesViewProps {
  page: 'impressum' | 'datenschutz';
  languageMode: LanguageMode;
  onSwitchPage: (page: 'impressum' | 'datenschutz') => void;
  onBack: () => void;
  onOpenConsent: () => void;
}

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  page,
  languageMode,
  onSwitchPage,
  onBack,
  onOpenConsent,
}) => {
  const isDe = languageMode === 'de_only';

  return (
    <div className="max-w-[680px] mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#57534C] dark:text-[#A39E93] hover:text-[#1C1B19] dark:hover:text-[#F0EDE6]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isDe ? 'Zurück zum Lernheft' : 'Back to Lernheft'}</span>
        </button>

        <div className="inline-flex rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] p-0.5 bg-[#F7F6F2] dark:bg-[#161513]">
          <button
            type="button"
            onClick={() => onSwitchPage('impressum')}
            className={`min-h-[36px] px-3 rounded-[4px] text-xs font-medium ${
              page === 'impressum'
                ? 'bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
                : 'text-[#57534C] dark:text-[#A39E93]'
            }`}
          >
            Impressum (§ 5 DDG)
          </button>
          <button
            type="button"
            onClick={() => onSwitchPage('datenschutz')}
            className={`min-h-[36px] px-3 rounded-[4px] text-xs font-medium ${
              page === 'datenschutz'
                ? 'bg-[#1C1B19] dark:bg-[#F0EDE6] text-[#F7F6F2] dark:text-[#161513]'
                : 'text-[#57534C] dark:text-[#A39E93]'
            }`}
          >
            Datenschutzerklärung
          </button>
        </div>
      </div>

      {page === 'impressum' ? (
        <article className="rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-6 space-y-5">
          <header className="space-y-1 border-b border-[#E6E3DC] dark:border-[#33302A] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
              <FileText className="w-3.5 h-3.5" />
              <span>Angaben gemäß § 5 DDG</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Impressum
            </h1>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#1C1B19] dark:text-[#F0EDE6]">
            <h2 className="font-serif text-base font-semibold">Verantwortlicher Anbieter</h2>
            <p className="font-mono text-xs bg-[#F7F6F2] dark:bg-[#161513] border border-[#E6E3DC] dark:border-[#33302A] rounded-[6px] p-3 leading-6">
              [OPERATOR_FULL_NAME]
              <br />
              [STREET_ADDRESS_DE]
              <br />
              E-Mail: [CONTACT_EMAIL]
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
            </h2>
            <p>[OPERATOR_FULL_NAME], Anschrift wie oben.</p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Haftungsausschluss & Bildungshinweis
            </h2>
            <p>
              Lernheft ist ein privates Lern- und Übungswerkzeug für Schülerinnen und Schüler.
              Korrekturvorschläge, Probe-LEK-Bewertungen und Lernpläne ersetzen keine amtliche
              schulische Leistungsbewertung.
            </p>
          </section>
        </article>
      ) : (
        <article className="rounded-[10px] border border-[#E6E3DC] dark:border-[#33302A] bg-[#FFFFFF] dark:bg-[#1F1E1B] p-6 space-y-5">
          <header className="space-y-1 border-b border-[#E6E3DC] dark:border-[#33302A] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#57534C] dark:text-[#A39E93]">
              <Shield className="w-3.5 h-3.5" />
              <span>DSGVO Art. 8, 13 & 14</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              Datenschutzerklärung
            </h1>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              1. Verantwortlicher
            </h2>
            <p className="font-mono text-xs bg-[#F7F6F2] dark:bg-[#161513] border border-[#E6E3DC] dark:border-[#33302A] rounded-[6px] p-3 text-[#1C1B19] dark:text-[#F0EDE6]">
              [OPERATOR_FULL_NAME] · [STREET_ADDRESS_DE] · [CONTACT_EMAIL]
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              2. Grundsatz: Lokaler Gast-Modus & Datensparsamkeit
            </h2>
            <p>
              Lernheft startet standardmäßig im anonymen Gast-Modus. Alle Notizen, Stundenpläne,
              Lernpläne und hochgeladenen Dateivorschauen werden ausschließlich lokal im Browser
              (<code className="font-mono text-xs">localStorage</code> und{' '}
              <code className="font-mono text-xs">IndexedDB</code>) gespeichert. Es werden keine
              Tracking-Cookies, keine Werbenetzwerke und keine externen Schriftarten (Google Fonts
              werden vollständig lokal ausgeliefert) geladen.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              3. Jugendschutz & Einwilligung nach Art. 8 DSGVO
            </h2>
            <p>
              Für Jugendliche unter 16 Jahren in Deutschland ist für optionale Cloud-KI-Anfragen die
              Einwilligung der Erziehungsberechtigten erforderlich. Ohne diese Einwilligung steht
              der vollständige lokale Gast-Modus dauerhaft ohne Einschränkung zur Verfügung.
            </p>
            <button
              type="button"
              onClick={onOpenConsent}
              className="mt-1 inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-[6px] border border-[#E6E3DC] dark:border-[#33302A] text-xs font-medium text-[#1C1B19] dark:text-[#F0EDE6] hover:bg-[#F7F6F2] dark:hover:bg-[#262420]"
            >
              {isDe ? 'Einwilligungseinstellungen öffnen' : 'Manage Art. 8 Consent Settings'}
            </button>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              4. Optionale KI-Verarbeitung (/api/gemini/*)
            </h2>
            <p>
              Nur wenn Sie aktiv eine KI-Tutor- oder Bewertungsanfrage auslösen und dem zugestimmt
              haben, wird der fachliche Aufgabentext über unseren Proxy-Endpunkt verarbeitet. Bitte
              geben Sie keine Klarnamen von Schülerinnen, Schülern, Lehrkräften oder Schulen ein.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#57534C] dark:text-[#A39E93]">
            <h2 className="font-serif text-base font-semibold text-[#1C1B19] dark:text-[#F0EDE6]">
              5. Ihre Rechte (Art. 15–21 DSGVO)
            </h2>
            <p>
              Sie haben jederzeit das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der
              Verarbeitung, Datenübertragbarkeit sowie Widerruf erteilter Einwilligungen. Lokale
              Daten können jederzeit direkt im Browser gelöscht werden. Kontakt: [CONTACT_EMAIL].
            </p>
          </section>
        </article>
      )}
    </div>
  );
};
