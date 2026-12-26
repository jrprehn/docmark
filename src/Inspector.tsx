import { Icon } from "./icons";

export function Inspector({
  name, pages, page, size, encrypted, tool, onClose,
}: {
  name: string;
  pages: number;
  page: number;
  size: number;
  encrypted: boolean;
  tool: string;
  onClose: () => void;
}) {
  return (
    <aside className="inspector-panel" aria-label="Inspector">
      <header>
        <h2>Inspector</h2>
        <button className="icon-btn" aria-label="Close inspector" onClick={onClose}><Icon name="close" /></button>
      </header>
      <dl>
        <div><dt>File</dt><dd>{name}</dd></div>
        <div><dt>Page</dt><dd>{page} of {pages}</dd></div>
        <div><dt>Size</dt><dd>{size < 1024 ** 2 ? `${(size / 1024).toFixed(0)} KB` : `${(size / 1024 ** 2).toFixed(1)} MB`}</dd></div>
        <div><dt>Protection</dt><dd>{encrypted ? "Password required" : "None"}</dd></div>
        <div><dt>Tool</dt><dd>{tool}</dd></div>
      </dl>
      <p>Font, colour, and object controls land here as later editing tools are added.</p>
    </aside>
  );
}
