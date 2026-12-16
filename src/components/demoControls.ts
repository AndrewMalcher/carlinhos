// Keep previews independent of booking links, including on touch screens.
export function demoControls(
  stage: HTMLElement,
  change: (id: string, floating: "top" | "bottom" | null) => void,
) {
  const catalog = document.getElementById("servicos");
  const strip = document.querySelector<HTMLElement>(".strip-track");
  const events = new AbortController();
  const options = { signal: events.signal };
  let source: HTMLElement | null = null;
  let toggle: HTMLElement | null = null;
  let confirmed = false;

  function target(node: EventTarget | null) {
    return node instanceof Element
      ? node.closest<HTMLElement>("[data-preview]")
      : null;
  }
  // Passing over a gap between controls must not interrupt the alarm.
  function release() {
    if (source?.dataset.preview !== "alarm") show(null);
  }
  function show(el: HTMLElement | null, id = el?.dataset.preview ?? "") {
    if (source !== el) confirmed = false;
    toggle?.setAttribute("aria-pressed", "false");
    source = el;
    toggle = el?.querySelector<HTMLElement>("[data-toggle-demo]") ?? null;
    toggle?.setAttribute("aria-pressed", "true");
    strip?.toggleAttribute("data-previewing", !!el && strip.contains(el));
    const rect = el && !stage.contains(el) ? el.getBoundingClientRect() : null;
    const floating = rect
      ? rect.top + rect.bottom > innerHeight
        ? "top"
        : "bottom"
      : null;
    change(id, floating);
  }
  for (const root of [stage, catalog, strip]) {
    if (!root) continue;
    root.addEventListener(
      "pointerover",
      (e) => {
        const el = target(e.target);
        if (e.pointerType === "mouse" && el && el !== target(e.relatedTarget))
          show(el);
      },
      options,
    );
    root.addEventListener(
      "pointerout",
      (e) => {
        const el = target(e.target);
        if (
          e.pointerType === "mouse" &&
          el &&
          source === el &&
          el !== target(e.relatedTarget)
        )
          release();
      },
      options,
    );
    root.addEventListener(
      "click",
      (e) => {
        if (!(e.target instanceof Element)) return;
        if (root !== strip && !e.target.closest("[data-toggle-demo]")) return;
        const el = target(e.target);
        if (el?.dataset.preview === "alarm" && (!confirmed || source !== el)) {
          if (source !== el) show(el);
          confirmed = true;
          return;
        }
        show(source === el ? null : el);
      },
      options,
    );
    root.addEventListener(
      "focusin",
      (e) => {
        const el = target(e.target);
        if (
          el &&
          e.target instanceof Element &&
          e.target.matches("a:focus-visible")
        )
          show(el);
      },
      options,
    );
    root.addEventListener(
      "focusout",
      (e) => {
        if (
          source &&
          target(e.target) === source &&
          target(e.relatedTarget) !== source
        )
          release();
      },
      options,
    );
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (source && target(e.target) !== source) show(null);
    },
    options,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") show(null);
    },
    options,
  );
  window.addEventListener(
    "scroll",
    () => {
      if (source && !stage.contains(source)) show(null);
    },
    { ...options, passive: true },
  );
  window.addEventListener("blur", () => show(null), options);
  return {
    release,
    play(id = "") {
      show(null, id);
    },
    dispose() {
      events.abort();
      strip?.removeAttribute("data-previewing");
    },
  };
}
