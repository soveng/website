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

  function resize() {
    if (!ready) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    render();
  }

  function activate() {
    if (ready) return;
    ready = true;
    resize();
  }

  function print() {
    activate();
    cancelAnimationFrame(frame);
    frame = 0;
    draw();
  }

  function start() {
    if (reducedMotion) activate();
    else {
      window.addEventListener("beforeprint", print, { once: true });
      ScrollTrigger.create({ trigger: section, start: "top 300%", once: true, onEnter: activate });
    }
    window.addEventListener("resize", resize);
  }

  return { render, start };
}
