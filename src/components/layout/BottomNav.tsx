import { BookOpen, CalendarDays, MessageCircle, Search, Target } from 'lucide-react';

export type ShellNavId = 'tutor' | 'timetable' | 'practice' | 'search' | 'library';

const ITEMS: { id: ShellNavId; label: string; icon: typeof MessageCircle }[] = [
  { id: 'tutor', label: 'Tutor', icon: MessageCircle },
  { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  { id: 'practice', label: 'Practice', icon: Target },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Library', icon: BookOpen },
];

export function BottomNav({
  active,
  onChange,
  rail,
}: {
  active: ShellNavId;
  onChange: (id: ShellNavId) => void;
  rail?: boolean;
}) {
  return (
    <nav
      className={`no-print ${rail ? 'flex h-full w-[220px] flex-col gap-1 border-r p-3' : 'fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)]'}`}
      style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}
      aria-label="Primary"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon;
        const selected = active === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`flex min-h-11 items-center justify-center gap-2 px-2 text-xs ${rail ? 'justify-start px-3 text-sm' : 'flex-col py-1'}`}
            style={{ fontWeight: selected ? 700 : 500 }}
            aria-current={selected ? 'page' : undefined}
            onClick={() => onChange(item.id)}
          >
            <Icon size={18} />
            {item.label}
            {selected && !rail && <span className="h-1 w-1 rounded-full" style={{ background: 'var(--red-pen)' }} />}
          </button>
        );
      })}
    </nav>
  );
}
