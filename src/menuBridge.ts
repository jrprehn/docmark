/** Always dispatch to the latest handlers so native menus cannot keep a stale Save/Print closure. */
export function createMenuBridge() {
  let handlers: Record<string, () => void> = {};
  return {
    setHandlers(next: Record<string, () => void>) {
      handlers = next;
    },
    dispatch(command: string) {
      handlers[command]?.();
    },
  };
}

export type MenuBridge = ReturnType<typeof createMenuBridge>;
