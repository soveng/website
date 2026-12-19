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

  function sizeCanvas() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function resize() {
    sizeCanvas();
    render();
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

  return { render, start };
}
