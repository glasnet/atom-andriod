/* Ordered-dither field with a short-lived pointer wake. */
(() => {
  const canvas = document.querySelector('#dither');
  const hero = canvas.closest('.hero');
  const ctx = canvas.getContext('2d', { alpha: false });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  let width = 0, height = 0, image, frame = 0, last = 0, time = 0;
  let pointer = null, ripple = null;

  function resize() {
    const rect = hero.getBoundingClientRect();
    width = Math.max(1, Math.min(720, Math.round(rect.width / 2)));
    height = Math.max(1, Math.round(width * rect.height / rect.width));
    canvas.width = width;
    canvas.height = height;
    image = ctx.createImageData(width, height);
    draw();
  }

  function draw() {
    if (!image) return;
    const pixels = image.data;
    const aspect = width / height;
    const age = ripple ? time - ripple.time : 10;
    for (let y = 0; y < height; y++) {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const wave = .48 + .20 * Math.sin(u * 8 + v * 3 + time * .48)
          + .12 * Math.sin(u * 17 - v * 6 - time * .32)
          + .08 * Math.cos(v * 13 + u * 5 + time * .2);
        const band = Math.max(0, 1 - Math.abs(v - wave) * 3.7);
        let light = band * (.34 + .18 * Math.sin(u * 36 + v * 17 + time * .35));
        if (pointer) {
          const distance = Math.hypot((u - pointer.x) * aspect, v - pointer.y);
          light *= Math.min(1, distance / .18);
        }
        if (ripple && age < 1.5) {
          const distance = Math.hypot((u - ripple.x) * aspect, v - ripple.y);
          light += Math.max(0, 1 - Math.abs(distance - age * .3) / .025) * (1 - age / 1.5) * .35;
        }
        const threshold = (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16;
        const level = Math.min(3, Math.max(0, Math.floor(light * 4 + threshold)));
        const shade = [11, 48, 89, 140][level];
        const i = (y * width + x) * 4;
        pixels[i] = shade; pixels[i + 1] = shade; pixels[i + 2] = shade + 1; pixels[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
  }

  function tick(now) {
    frame = 0;
    if (document.hidden || motion.matches) return;
    if (!last || now - last >= 40) {
      if (last) time += Math.min((now - last) / 1000, .1);
      last = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; last = 0;
    pointer = null; ripple = null;
    if (!document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
    else draw();
  }

  function point(event) {
    const rect = hero.getBoundingClientRect();
    return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height };
  }
  hero.addEventListener('pointermove', event => { if (!motion.matches) pointer = point(event); });
  hero.addEventListener('pointerleave', () => { pointer = null; });
  hero.addEventListener('pointerdown', event => { if (!motion.matches) ripple = { ...point(event), time }; });
  document.addEventListener('visibilitychange', syncMotion);
  motion.addEventListener('change', syncMotion);
  new ResizeObserver(resize).observe(hero);
  resize();
  syncMotion();
})();

(() => {
  const examples = [
    ['Объясни, что такое нейросеть', 'Нейросеть — это модель, которая учится находить закономерности в данных.', 'Например, она может распознавать объекты на фото или продолжать текст.'],
    ['Помоги составить план чтения', 'Начни с цели: какую тему хочется изучить и сколько времени есть на чтение?', 'Можно выделить по 20 минут в день и записывать главную мысль после каждой главы.'],
    ['Как улучшить моё письмо?', 'Пришли текст письма и расскажи, кому оно адресовано.', 'Я помогу сделать формулировки яснее и подобрать подходящий тон.']
  ];
  let index = 0;
  function next() {
    index = (index + 1) % examples.length;
    const [question, answer, detail] = examples[index];
    document.querySelector('#demo-question').textContent = question;
    document.querySelector('#demo-answer').textContent = answer;
    document.querySelector('#demo-detail').textContent = detail;
  }
  document.querySelector('#demo-next').addEventListener('click', next);
  document.querySelector('#demo-caption').addEventListener('click', next);
})();
