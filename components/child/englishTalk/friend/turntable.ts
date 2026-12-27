import { dragAxis, settleTurn, turnFromDrag } from "./rig";

type Drag = { pointer: number; x: number; y: number; width: number; turn: number; rotating: boolean };

/** 同じボタンをタッチで会話、横へ引いて回転。縦方向のスクロールはブラウザに任せる。 */
export function installTurntable(slot: HTMLElement, reduced: MediaQueryList) {
  const button = slot.parentElement!;
  const events = new AbortController();
  const { signal } = events;
  let drag: Drag | undefined;
  let orientation = 0;
  let releasedAt = 0;
  let blockTapUntil = 0;
  const angle = (now: number) => {
    if (drag?.rotating || now < releasedAt) return orientation;
    return reduced.matches ? 0 : settleTurn(orientation, (now - releasedAt) / 1000);
  };

  function start(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || drag) return;
    const box = slot.getBoundingClientRect();
    drag = { pointer: e.pointerId, x: e.clientX, y: e.clientY, width: box.width, turn: angle(performance.now()), rotating: false };
    blockTapUntil = 0;
    if (e.isTrusted) button.setPointerCapture(e.pointerId);
  }

  function move(e: PointerEvent) {
    if (e.pointerId !== drag?.pointer) return;
    const dx = e.clientX - drag.x;
    if (!drag.rotating) {
      const axis = dragAxis(dx, e.clientY - drag.y);
      if (axis === "pending") return;
      if (axis === "scroll") {
        drag = undefined;
        blockTapUntil = performance.now() + 600;
        return;
      }
      drag.rotating = true;
      button.dataset.turning = "true";
    }
    orientation = Math.min(Math.PI, Math.max(-Math.PI, drag.turn + turnFromDrag(dx, drag.width)));
  }

  function stop(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.pointer) return;
    if (drag.rotating) {
      releasedAt = performance.now();
      blockTapUntil = releasedAt + 600;
    }
    drag = undefined;
    delete button.dataset.turning;
  }

  button.addEventListener("pointerdown", start, { signal });
  button.addEventListener("pointermove", move, { signal });
  button.addEventListener("pointerup", stop, { signal });
  button.addEventListener("pointercancel", stop, { signal });
  button.addEventListener("lostpointercapture", stop, { signal });
  button.addEventListener("click", (e) => {
    if (e.detail === 0 || performance.now() >= blockTapUntil) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    blockTapUntil = 0;
  }, { signal, capture: true });
  button.addEventListener("keydown", (e) => {
    if (drag || e.altKey || e.metaKey || e.ctrlKey || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
    e.preventDefault();
    const now = performance.now();
    const turn = angle(now) + (e.key === "ArrowLeft" ? -1 : 1) * Math.PI / 4;
    orientation = Math.max(-Math.PI, Math.min(Math.PI, turn));
    releasedAt = now + 680;
  }, { signal });
  button.dataset.view = "3d";
  button.setAttribute("aria-keyshortcuts", "ArrowLeft ArrowRight");
  return {
    angle,
    dispose() {
      events.abort();
      delete button.dataset.turning;
      delete button.dataset.view;
      button.removeAttribute("aria-keyshortcuts");
    },
  };
}
