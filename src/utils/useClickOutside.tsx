import { useEffect, type RefObject } from 'react';

type Event = MouseEvent | TouchEvent | globalThis.Event;

export function useClickOutside<T extends HTMLElement = HTMLElement>(
  ref: RefObject<T | null>,
  triggerRef: RefObject<HTMLDivElement | SVGSVGElement | null>,
  isOpen: boolean,
  handler: (event: Event) => void,
  closeHandler: (event: Event) => void
) {
  useEffect(() => {
    const clickOrTouchListener = (event: Event) => {
        const target = event.target as Node;
      const el = ref.current;
      const triggerEl = triggerRef?.current;

      // Do nothing if clicking ref's element or descendent elements
      if ((el && el.contains(target)) || (triggerEl && triggerEl.contains(target))) {
        return;
      }
      closeHandler(event);
    };

    const scrollListener = (event: globalThis.Event) => {
      const el = ref.current;
      // Optional: Keep it open if the user is scrolling *inside* the container itself
      if (el && el.contains(event.target as Node)) {
        return;
      }
      if(isOpen){
        closeHandler(event);
      }
      
    };

    document.addEventListener('mousedown', clickOrTouchListener);
    document.addEventListener('touchstart', clickOrTouchListener);
    window.addEventListener('scroll', scrollListener, true);

    return () => {
      document.removeEventListener('mousedown', clickOrTouchListener);
      document.removeEventListener('touchstart', clickOrTouchListener);
       window.addEventListener('scroll', scrollListener, true);

    };
  }, [ref, handler, triggerRef, closeHandler, isOpen]);
}
