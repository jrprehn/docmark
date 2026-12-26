import { useEffect, useMemo, useRef, useState } from "react";
import { keys } from "./platform";

export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  run: () => void;
}

export function CommandPalette({ commands, onClose }: { commands: PaletteCommand[]; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return commands.filter(c => !q || c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => { input.current?.focus(); }, []);
  useEffect(() => { setActive(0); }, [query]);

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div className="command-palette" role="dialog" aria-modal="true" aria-label="Quick tasks">
        <input
          ref={input}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search tasks"
          aria-label="Search tasks"
          onKeyDown={e => {
            if (e.key === "Escape") { e.preventDefault(); onClose(); }
            if (e.key === "ArrowDown") { e.preventDefault(); setActive(i => Math.min(filtered.length - 1, i + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive(i => Math.max(0, i - 1)); }
            if (e.key === "Enter" && filtered[active]) { e.preventDefault(); filtered[active].run(); onClose(); }
          }}
        />
        <ul>
          {filtered.map((command, i) => (
            <li key={command.id}>
              <button type="button" className={i === active ? "on" : ""} onClick={() => { command.run(); onClose(); }}>
                <span>
                  <small>{command.group}</small>
                  {command.label}
                </span>
                {command.shortcut && <kbd>{keys(command.shortcut)}</kbd>}
              </button>
            </li>
          ))}
          {!filtered.length && <li className="empty">No matching tasks.</li>}
        </ul>
      </div>
    </div>
  );
}
