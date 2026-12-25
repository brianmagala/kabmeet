import { useEffect, useRef, useState } from 'react';

const WAIT_MS = 400;
const EDGE = 8;

/**
 * The small texts on buttons. One layer for the whole site: any element with data-tip gets one, and data-keys adds its shortcut.
 * They come after a short wait under the mouse and at once with the keyboard, never by touch.
 * The element needs its own aria-label: this layer is only for the eyes.
 */
export function Tips() {
  const ref = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<{ text: string; keys: string[]; of: HTMLElement } | null>(null);

  useEffect(() => {
    let timer = 0;
    let current: HTMLElement | null = null;
    const hide = () => {
      window.clearTimeout(timer);
      current = null;
      setTip(null);
    };
    const show = (el: HTMLElement, wait: number) => {
      hide();
      current = el;
      timer = window.setTimeout(() => {
        if (el.isConnected && el.dataset.tip) setTip({ text: el.dataset.tip, keys: el.dataset.keys?.split('+') ?? [], of: el });
      }, wait);
    };
    const find = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLElement>('[data-tip]') : null);
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = find(e.target);
      if (el === current) return;
      if (el) show(el, WAIT_MS);
      else hide();
    };
    const onFocus = (e: FocusEvent) => {
      const el = find(e.target);
      if (el?.matches(':focus-visible')) show(el, 0);
    };
    const options = { capture: true, passive: true } as const;
    document.addEventListener('pointerover', onOver, options);
    document.addEventListener('focusin', onFocus);
    for (const name of ['pointerdown', 'keydown', 'focusout', 'scroll'] as const) document.addEventListener(name, hide, options);
    return () => {
      hide();
      document.removeEventListener('pointerover', onOver, options);
      document.removeEventListener('focusin', onFocus);
      for (const name of ['pointerdown', 'keydown', 'focusout', 'scroll'] as const) document.removeEventListener(name, hide, options);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !tip) return;
    el.showPopover?.(); // over every window; old browsers do without tips
    const at = tip.of.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const above = at.top - box.height - EDGE;
    el.style.top = `${above > EDGE ? above : at.bottom + EDGE}px`;
    el.style.left = `${Math.min(window.innerWidth - box.width - EDGE, Math.max(EDGE, at.left + at.width / 2 - box.width / 2))}px`;
  }, [tip]);

  if (!tip) return null;
  return (
    <div ref={ref} popover="manual" aria-hidden="true" className="kab-tip">
      {tip.text}
      {tip.keys.length > 0 && (
        <span className="flex gap-1">
          {tip.keys.map((k) => (
            <kbd key={k} className="kab-kbd">
              {k}
            </kbd>
          ))}
        </span>
      )}
    </div>
  );
}
