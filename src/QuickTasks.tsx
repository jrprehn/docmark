import { Icon } from "./icons";
import { keys } from "./platform";

export interface QuickTask {
  id: string;
  group: string;
  label: string;
  hint?: string;
  run: () => void;
}

export function QuickTasks({ tasks, onClose }: { tasks: QuickTask[]; onClose: () => void }) {
  const groups = [...new Set(tasks.map(t => t.group))];
  return (
    <aside className="quick-panel" aria-label="Quick tasks">
      <header>
        <div>
          <h2>Quick tasks</h2>
          <p>Each job saves a copy. The original file stays unchanged.</p>
        </div>
        <button className="icon-btn" aria-label="Close quick tasks" onClick={onClose}><Icon name="close" /></button>
      </header>
      <div className="quick-body">
        {groups.map(group => (
          <section key={group}>
            <h3>{group}</h3>
            {tasks.filter(t => t.group === group).map(task => (
              <button key={task.id} type="button" className="quick-card" onClick={task.run}>
                <strong>{task.label}</strong>
                {task.hint && <span>{task.hint}</span>}
              </button>
            ))}
          </section>
        ))}
      </div>
      <footer>{keys("Ctrl K")} opens the command palette. This panel lists the same jobs.</footer>
    </aside>
  );
}
