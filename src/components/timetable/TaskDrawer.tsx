import type { ClassTask } from '../../types/timetable';
import { subjectByCode } from '../../data/subjects';

export function TaskDrawer({
  tasks,
  expanded,
  onToggle,
  onAdd,
  onToggleTask,
}: {
  tasks: ClassTask[];
  expanded: boolean;
  onToggle: () => void;
  onAdd: () => void;
  onToggleTask: (id: string) => void;
}) {
  const open = tasks.filter((task) => !task.done);
  return (
    <section className="no-print rounded-t-[12px] border" style={{ background: 'var(--card)', borderColor: 'var(--hairline)' }}>
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <p className="text-sm font-semibold">{open.length === 0 ? 'No open tasks' : `${open.length} open tasks`}</p>
        <button type="button" className="min-h-11 rounded-full border px-3 text-xs" style={{ borderColor: 'var(--hairline)' }} onClick={onToggle}>
          {expanded ? 'See less' : 'See all'}
        </button>
      </div>
      {expanded && (
        <ul className="max-h-48 space-y-2 overflow-auto px-3 pb-2">
          {tasks.map((task) => (
            <li key={task.id}>
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" checked={task.done} onChange={() => onToggleTask(task.id)} />
                <span>
                  {task.title} · {subjectByCode(task.subject).short} · {task.dueDate}
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <div className="px-3 pb-3">
        <button type="button" className="min-h-11 w-full rounded border text-sm" style={{ borderColor: 'var(--ink)' }} onClick={onAdd}>
          + Add task
        </button>
      </div>
    </section>
  );
}
