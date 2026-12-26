import { useEffect, useRef, useState } from "react";
import { keys } from "./platform";

export interface MenuAction {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onSelect: () => void;
}

export interface MenuGroup {
  label: string;
  items: (MenuAction | "divider")[];
}

export function MenuBar({ menus }: { menus: MenuGroup[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", key, true);
    return () => {
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);

  return (
    <nav className="menubar" ref={ref} aria-label="Main menu">
      {menus.map(menu => (
        <div key={menu.label} className="menubar-item">
          <button
            type="button"
            className={open === menu.label ? "on" : ""}
            aria-haspopup="menu"
            aria-expanded={open === menu.label}
            onClick={() => setOpen(current => current === menu.label ? null : menu.label)}
            onMouseEnter={() => open && setOpen(menu.label)}
          >
            {menu.label}
          </button>
          {open === menu.label && (
            <div className="menubar-menu" role="menu">
              {menu.items.map((item, i) => item === "divider"
                ? <div key={i} className="menu-divider" />
                : (
                  <button
                    key={item.label}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={() => { setOpen(null); item.onSelect(); }}
                  >
                    <span>{item.label}</span>
                    {item.shortcut && <kbd>{keys(item.shortcut)}</kbd>}
                  </button>
                ))}
            </div>
          )}
        </div>
      ))}
    </nav>
  );
}
