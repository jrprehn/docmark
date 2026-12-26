import { useState } from "react";
import { Modal } from "./Dialogs";
import type { CompressPreset } from "./tools/compress";
import type { StampKind } from "./tools/stamps";

export function PasswordToolDialog({
  mode, onClose, onSubmit,
}: {
  mode: "protect" | "unlock" | "change";
  onClose: () => void;
  onSubmit: (current: string, next: string) => void;
}) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const title = mode === "protect" ? "Protect with password" : mode === "unlock" ? "Remove password" : "Change password";
  return (
    <Modal title={title} onClose={onClose}>
      <form className="tool-form" onSubmit={e => { e.preventDefault(); onSubmit(current, next); }}>
        {mode !== "protect" && (
          <label>Current password<input type="password" value={current} onChange={e => setCurrent(e.target.value)} autoFocus /></label>
        )}
        {mode !== "unlock" && (
          <label>{mode === "change" ? "New password" : "Password"}<input type="password" value={mode === "protect" ? current : next} onChange={e => mode === "protect" ? setCurrent(e.target.value) : setNext(e.target.value)} autoFocus={mode === "protect"} /></label>
        )}
        <p className="fine">DocMark uses AES-256. Removing a password needs the current password. Permission limits can be bypassed by some readers.</p>
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">Save copy</button>
        </div>
      </form>
    </Modal>
  );
}

export function CompressDialog({ onClose, onSubmit }: { onClose: () => void; onSubmit: (preset: CompressPreset) => void }) {
  const [preset, setPreset] = useState<CompressPreset>("balanced");
  return (
    <Modal title="Compress PDF" onClose={onClose}>
      <form className="tool-form" onSubmit={e => { e.preventDefault(); onSubmit(preset); }}>
        <label><input type="radio" checked={preset === "light"} onChange={() => setPreset("light")} /> Light — higher quality</label>
        <label><input type="radio" checked={preset === "balanced"} onChange={() => setPreset("balanced")} /> Balanced</label>
        <label><input type="radio" checked={preset === "smallest"} onChange={() => setPreset("smallest")} /> Smallest — stronger image compression</label>
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">Save copy</button>
        </div>
      </form>
    </Modal>
  );
}

export function RangeDialog({ title, pageCount, onClose, onSubmit }: {
  title: string; pageCount: number; onClose: () => void; onSubmit: (range: string) => void;
}) {
  const [range, setRange] = useState(`1-${pageCount}`);
  return (
    <Modal title={title} onClose={onClose}>
      <form className="tool-form" onSubmit={e => { e.preventDefault(); onSubmit(range); }}>
        <label>Pages<input value={range} onChange={e => setRange(e.target.value)} placeholder="1-3, 5" autoFocus /></label>
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">Save copy</button>
        </div>
      </form>
    </Modal>
  );
}

export function StampDialog({ onClose, onSubmit }: { onClose: () => void; onSubmit: (kind: StampKind, text: string) => void }) {
  const [kind, setKind] = useState<StampKind>("date");
  const [text, setText] = useState(new Date().toLocaleDateString());
  return (
    <Modal title="Add stamp" onClose={onClose}>
      <form className="tool-form" onSubmit={e => { e.preventDefault(); onSubmit(kind, text); }}>
        <label>Stamp
          <select value={kind} onChange={e => setKind(e.target.value as StampKind)}>
            <option value="date">Date</option>
            <option value="check">Check ✓</option>
            <option value="cross">Cross ✗</option>
            <option value="dot">Dot ●</option>
            <option value="approved">Approved</option>
            <option value="paid">Paid</option>
            <option value="copy">Copy</option>
            <option value="draft">Draft</option>
            <option value="text">Custom text</option>
          </select>
        </label>
        {(kind === "date" || kind === "text") && <label>Text<input value={text} onChange={e => setText(e.target.value)} /></label>}
        <div className="form-actions">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary">Save copy</button>
        </div>
      </form>
    </Modal>
  );
}
