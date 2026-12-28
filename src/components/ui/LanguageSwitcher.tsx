import { Globe } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { language, setLanguage } = useApp();

  return (
    <div
      role="group"
      aria-label="Language selection"
      className="inline-flex items-center rounded-lg border border-beige-deep/85 bg-cream-light p-0.5 shrink-0"
    >
      {!compact && (
        <Globe className="h-3.5 w-3.5 text-coffee ml-2 mr-1 shrink-0" aria-hidden="true" />
      )}
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          language === 'en'
            ? 'bg-coffee text-cream-light'
            : 'text-espresso-muted hover:text-espresso'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('hi')}
        aria-pressed={language === 'hi'}
        className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          language === 'hi'
            ? 'bg-coffee text-cream-light'
            : 'text-espresso-muted hover:text-espresso'
        }`}
      >
        हिंदी
      </button>
    </div>
  );
}
