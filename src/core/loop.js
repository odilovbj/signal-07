// Fixed-step game loop. Rendering happens once per animation frame; gameplay
// updates use a stable 60 Hz step so movement and animations never depend on
// display refresh rate.

export function createLoop({ update, render, step = 1 / 60, maxFrame = 0.25 }) {
  let raf = 0;
  let last = 0;
  let acc = 0;
  let running = false;
  let frames = 0;
  let fpsTimer = 0;
  let fps = 60;

  function frame(now) {
    if (!running) return;
    if (!last) last = now;
    let dt = (now - last) / 1000;
    last = now;
    if (dt > maxFrame) dt = maxFrame;
    acc += dt;
    let steps = 0;
    while (acc >= step && steps < 8) {
      update(step);
      acc -= step;
      steps += 1;
    }
    render(dt);
    frames += 1;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      fps = Math.round(frames / fpsTimer);
      frames = 0;
      fpsTimer = 0;
    }
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = 0;
      acc = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(raf);
    },
    get fps() {
      return fps;
    },
    get running() {
      return running;
    },
  };
}
