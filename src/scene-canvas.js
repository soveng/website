import { ScrollTrigger } from "gsap/ScrollTrigger";

export function prepareSceneCanvas({ canvas, context, section, draw, reducedMotion, hasProgress }) {
  let ready = false;
  let frame = 0;

  function render() {
    if (!ready) {
      if (hasProgress()) activate();
      return;
    }
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      draw();
    });
  }

  let previousSize;
  function sizeCanvas() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (previousSize && previousSize.width === width && previousSize.height === height && previousSize.ratio === ratio) return false;
    previousSize = { width, height, ratio };
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    return true;
  }

  function resize() {
    if (ready && sizeCanvas()) render();
  }

  function activate() {
    if (ready) return;
    ready = true;
    window.removeEventListener("beforeprint", activate);
    window.addEventListener("resize", resize);
    sizeCanvas();
    // A jump or print can expose the scene before the next animation frame.
    if (reducedMotion) render();
    else draw();
  }

  function start() {
    if (reducedMotion) activate();
    else {
      window.addEventListener("beforeprint", activate, { once: true });
      ScrollTrigger.create({ trigger: section, start: "top 300%", once: true, onEnter: activate });
    }
  }

  return { render, start, resize };
}
