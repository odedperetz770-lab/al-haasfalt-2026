/**
 * Enter sends, Shift+Enter keeps the newline. Used by the free-text assistant
 * boxes (not by long case descriptions, where Enter must stay a newline).
 * Ignores Enter while an IME composition is active (keyCode 229).
 */
type EnterLike = Pick<KeyboardEvent, "key" | "shiftKey" | "ctrlKey" | "altKey" | "metaKey"> & {
  isComposing?: boolean;
  keyCode?: number;
};

export function isSendEnter(e: EnterLike): boolean {
  return (
    e.key === "Enter" &&
    !e.shiftKey &&
    !e.isComposing &&
    e.keyCode !== 229 &&
    !e.ctrlKey &&
    !e.altKey &&
    !e.metaKey
  );
}

export function bindEnterToSend(el: HTMLTextAreaElement | HTMLInputElement, send: () => void): void {
  el.addEventListener("keydown", (ev: Event) => {
    const e = ev as KeyboardEvent;
    if (!isSendEnter(e)) return;
    e.preventDefault();
    send();
  });
}
