// A mobile toolbar resize can leave the canvas and its pixel density unchanged.
export function sceneResizeHandler(canvas, context, render) {
  let previousSize;
  return function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (previousSize && previousSize.width === width && previousSize.height === height && previousSize.ratio === ratio) return;
    previousSize = { width, height, ratio };
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    render();
  };
}
