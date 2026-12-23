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

const OPERATOR_NAME = (import.meta.env.VITE_OPERATOR_NAME ?? '').trim();
const OPERATOR_ADDRESS = (import.meta.env.VITE_OPERATOR_ADDRESS ?? '').trim();
const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL ?? '').trim();
const OPERATOR_PHONE = (import.meta.env.VITE_OPERATOR_PHONE ?? '').trim();

const hasOperatorDetails = Boolean(OPERATOR_NAME && OPERATOR_ADDRESS && CONTACT_EMAIL);

export const LegalPagesView: React.FC<LegalPagesViewProps> = ({
  page,
  languageMode,
  onSwitchPage,
  onBack,
  onOpenConsent,
}) => {
  const isDe = languageMode === 'de_only';

  return (
    <div className="max-w-[680px] mx-auto px-1 sm:px-4 py-4 sm:py-8 space-y-6 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] text-xs font-medium text-[#6B655F] dark:text-[#C8BFB5] hover:text-[#292524] dark:hover:text-[#FFF8F0]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isDe ? 'Zurück' : 'Back'}</span>
        </button>

        <div className="inline-flex rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] p-0.5 bg-[#FFF8F0] dark:bg-[#292524]">
          <button
            type="button"
            onClick={() => onSwitchPage('impressum')}
            className={`min-h-[40px] px-3 rounded-[4px] text-xs font-medium ${
              page === 'impressum'
                ? 'bg-[#292524] dark:bg-[#FFF8F0] text-[#FFF8F0] dark:text-[#292524]'
                : 'text-[#6B655F] dark:text-[#C8BFB5]'
            }`}
          >
            Impressum (§ 5 DDG)
          </button>
          <button
            type="button"
            onClick={() => onSwitchPage('datenschutz')}
            className={`min-h-[40px] px-3 rounded-[4px] text-xs font-medium ${
              page === 'datenschutz'
                ? 'bg-[#292524] dark:bg-[#FFF8F0] text-[#FFF8F0] dark:text-[#292524]'
                : 'text-[#6B655F] dark:text-[#C8BFB5]'
            }`}
          >
            Datenschutz
          </button>
        </div>
      </div>

      {page === 'impressum' ? (
        <article className="rounded-[10px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D] p-5 sm:p-6 space-y-5">
          <header className="space-y-1 border-b border-[#EAE2D8] dark:border-[#443E3A] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5]">
              <FileText className="w-3.5 h-3.5" />
              <span>Angaben gemäß § 5 DDG</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              Impressum
            </h1>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#292524] dark:text-[#FFF8F0]">
            <h2 className="font-serif text-base font-semibold m-0">Verantwortlicher Anbieter</h2>
            {hasOperatorDetails ? (
              <div className="text-sm bg-[#FFF8F0] dark:bg-[#292524] border border-[#EAE2D8] dark:border-[#443E3A] rounded-[6px] p-3.5 leading-6">
                <div>{OPERATOR_NAME}</div>
                <div className="whitespace-pre-line">{OPERATOR_ADDRESS}</div>
                <div>
                  E-Mail:{' '}
                  <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                    {CONTACT_EMAIL}
                  </a>
                </div>
                {OPERATOR_PHONE && <div>Telefon: {OPERATOR_PHONE}</div>}
              </div>
            ) : (
              <p className="text-sm bg-[#FFF8F0] dark:bg-[#292524] border border-[#EAE2D8] dark:border-[#443E3A] rounded-[6px] p-3.5 leading-6 text-[#6B655F] dark:text-[#C8BFB5] m-0">
                {isDe
                  ? 'Betreiberangaben (§ 5 DDG) sind noch nicht konfiguriert. Setze VITE_OPERATOR_NAME, VITE_OPERATOR_ADDRESS und VITE_CONTACT_EMAIL in der Server-Umgebung, bevor die App öffentlich freigeschaltet wird.'
                  : 'Operator details (§ 5 DDG) are not configured yet. Set VITE_OPERATOR_NAME, VITE_OPERATOR_ADDRESS, and VITE_CONTACT_EMAIL in the server environment before a public launch.'}
              </p>
            )}
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV
            </h2>
            <p className="m-0">
              {OPERATOR_NAME
                ? `${OPERATOR_NAME}, Anschrift wie oben.`
                : isDe
                  ? 'Noch nicht konfiguriert (siehe Betreiberangaben oben).'
                  : 'Not configured yet (see operator notice above).'}
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              Haftungsausschluss &amp; Bildungshinweis
            </h2>
            <p className="m-0">
              Zeno ist ein privates Lern- und Übungswerkzeug für Schülerinnen und Schüler.
              Korrekturvorschläge, Probe-LEK-Bewertungen und Lernpläne ersetzen keine amtliche
              schulische Leistungsbewertung.
            </p>
          </section>
        </article>
      ) : (
        <article className="rounded-[10px] border border-[#EAE2D8] dark:border-[#443E3A] bg-[#FFFFFF] dark:bg-[#332F2D] p-5 sm:p-6 space-y-5">
          <header className="space-y-1 border-b border-[#EAE2D8] dark:border-[#443E3A] pb-4">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#6B655F] dark:text-[#C8BFB5]">
              <Shield className="w-3.5 h-3.5" />
              <span>DSGVO Art. 8, 13 &amp; 14</span>
            </div>
            <h1 className="font-serif text-2xl font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              Datenschutzerklärung
            </h1>
          </header>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              1. Verantwortlicher
            </h2>
            {hasOperatorDetails ? (
              <p className="text-sm bg-[#FFF8F0] dark:bg-[#292524] border border-[#EAE2D8] dark:border-[#443E3A] rounded-[6px] p-3.5 text-[#292524] dark:text-[#FFF8F0] m-0">
                {OPERATOR_NAME} · {OPERATOR_ADDRESS} ·{' '}
                <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
                  {CONTACT_EMAIL}
                </a>
                {OPERATOR_PHONE ? ` · ${OPERATOR_PHONE}` : ''}
              </p>
            ) : (
              <p className="text-sm bg-[#FFF8F0] dark:bg-[#292524] border border-[#EAE2D8] dark:border-[#443E3A] rounded-[6px] p-3.5 text-[#6B655F] dark:text-[#C8BFB5] m-0">
                {isDe
                  ? 'Betreiberangaben sind noch nicht konfiguriert. Setze VITE_OPERATOR_NAME, VITE_OPERATOR_ADDRESS und VITE_CONTACT_EMAIL vor einer öffentlichen Freischaltung.'
                  : 'Operator details are not configured yet. Set VITE_OPERATOR_NAME, VITE_OPERATOR_ADDRESS, and VITE_CONTACT_EMAIL before a public launch.'}
              </p>
            )}
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              2. Grundsatz: Lokaler Gast-Modus &amp; Datensparsamkeit
            </h2>
            <p className="m-0">
              Zeno startet standardmäßig im anonymen Gast-Modus. Alle Notizen, Stundenpläne,
              Lernpläne und hochgeladenen Dateivorschauen werden lokal im Browser (
              <code className="font-mono text-xs">localStorage</code> und{' '}
              <code className="font-mono text-xs">IndexedDB</code>) gespeichert. Es werden keine
              Tracking-Cookies, keine Werbenetzwerke und keine externen Schriftarten (Google Fonts
              werden lokal ausgeliefert) geladen.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              3. Jugendschutz &amp; Einwilligung nach Art. 8 DSGVO
            </h2>
            <p className="m-0">
              Für Jugendliche unter 16 Jahren in Deutschland ist für optionale Cloud-KI-Anfragen die
              Einwilligung der Erziehungsberechtigten erforderlich. Ohne diese Einwilligung werden
              keine Cloud-KI-Anfragen gesendet und der lokale Gast-Modus bleibt vollständig nutzbar.
            </p>
            <button
              type="button"
              onClick={onOpenConsent}
              className="mt-1 inline-flex items-center gap-2 min-h-[44px] px-3.5 rounded-[6px] border border-[#EAE2D8] dark:border-[#443E3A] text-xs font-medium text-[#292524] dark:text-[#FFF8F0] hover:bg-[#FFF8F0] dark:hover:bg-[#3D3835]"
            >
              {isDe ? 'Einwilligungseinstellungen öffnen' : 'Manage Art. 8 Consent Settings'}
            </button>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              4. Optionale Cloud-Funktionen &amp; KI-Verarbeitung
            </h2>
            <p className="m-0">
              Erst nach ausdrücklicher Alters- bzw. Elterneinwilligung werden fachliche Fragen an
              den KI-Endpunkt gesendet. Eine Anmeldung für geräteübergreifende Sicherung ist
              ebenfalls freiwillig. Bitte gib keine Klarnamen von Schülerinnen, Schülern,
              Lehrkräften oder Schulen ein.
            </p>
          </section>

          <section className="space-y-2 text-sm leading-relaxed text-[#6B655F] dark:text-[#C8BFB5]">
            <h2 className="font-serif text-base font-semibold text-[#292524] dark:text-[#FFF8F0] m-0">
              5. Ihre Rechte (Art. 15–21 DSGVO)
            </h2>
            <p className="m-0">
              Du hast jederzeit das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der
              Verarbeitung, Datenübertragbarkeit sowie Widerruf erteilter Einwilligungen. Lokale
              Daten können jederzeit direkt im Browser zurückgesetzt werden.
              {CONTACT_EMAIL ? ` Kontakt: ${CONTACT_EMAIL}.` : isDe ? ' Kontakt: ausstehend.' : ' Contact: pending.'}
            </p>
          </section>
        </article>
      )}
    </div>
  );
};
