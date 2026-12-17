// Two small flame buffers and a 10 x 6 sheet rendered with Blender.
(() => {
  const room = document.querySelector('#room');
  const sheet = new Image();
  const noise = new Float32Array(256 * 256);
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random();

  function sample(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    const a = x - ix, b = y - iy;
    const row = (iy & 255) << 8, next = ((iy + 1) & 255) << 8;
    const l = ix & 255, r = (ix + 1) & 255;
    return (noise[row + l] * (1-a) + noise[row + r] * a) * (1-b)
         + (noise[next + l] * (1-a) + noise[next + r] * a) * b;
  }

  function layer(kind, x, width, height) {
    const el = document.createElement('canvas');
    el.className = kind;
    el.style.left = x + '%';
    el.width = width;
    el.height = height;
    room.append(el);
    return el.getContext('2d');
  }

  // Coordinates follow the 1672 x 941 artwork, independent of display resolution.
  function region(kind, x, y, w, h) {
    const ctx = layer(kind, (x + w / 2) * 100 / 1672, w, h);
    ctx.canvas.style.width = w * 100 / 1672 + '%';
    ctx.canvas.style.top = y * 100 / 941 + '%';
    return ctx;
  }

  // Generate seamless cloud banks once. Move them at different depths.
  function bank(offset) {
    const tile = document.createElement('canvas');
    tile.width = 1024;
    tile.height = 160;
    const ctx = tile.getContext('2d');
    const data = ctx.createImageData(tile.width, tile.height);
    for (let x = 0; x < tile.width; x++) {
      const angle = x * Math.PI / 512;
      const u = 128 + 3 * Math.cos(angle);
      const v = offset + 3 * Math.sin(angle);
      for (let y = 0; y < tile.height; y++) {
        const height = y / 160;
        const density = sample(u, v + height * 3) * .56 +
          sample(u * 3, v * 3 + height * 8) * .28 +
          sample(u * 9, v * 9 + height * 19) * .16;
        const edge = density - .36 - Math.pow(height - .55, 2) * 1.8;
        const i = (y * 1024 + x) * 4;
        data.data[i] = 50;
        data.data[i+1] = 208 - height * 120;
        data.data[i+2] = 222 - height * 104;
        data.data[i+3] = 410 * edge;
      }
    }
    ctx.putImageData(data, 0, 0);
    return tile;
  }
  const sky = region('clouds', 416, 222, 850, 180);
  const clouds = [bank(15), bank(49)];
  function drift(t) {
    sky.clearRect(0, 0, 850, 180);
    clouds.forEach((tile, i) => {
      const x = t * (i ? 16 : 8) % tile.width;
      sky.drawImage(tile, x - tile.width, i * 31);
      sky.drawImage(tile, x, i * 31);
    });
  }

  const artwork = new Image();
  artwork.src = new URL('horde.png', document.currentScript.src).href;
  // Each horizontal strip hangs from the one above. Integrate the bend
  // down the fabric, keeping the top fixed and shortening the projected hem.
  function banner(x, y, w, h, phase) {
    const ctx = region('banner', x, y, w, h);
    return t => {
      const wind = t * 1.85 + phase + .34 * Math.sin(.73 * t + phase);
      let dx = 0, top = 0;
      ctx.clearRect(0, 0, w, h);
      for (let row = 0; row < h; row += 4) {
        const f = row / h;
        const wave = wind - 5 * f;
        const angle = f * (.28 * Math.sin(wave) + .13 * Math.sin(2.4 * wave));
        const depth = f * .38 * Math.cos(wave);
        const dy = 4 * Math.cos(angle) * Math.cos(depth);
        const width = w * (1 + depth * .054);
        ctx.drawImage(artwork, x, y + row, w, 4,
          dx + (w - width) / 2, top, width, dy + 1);
        dx += 4 * Math.sin(angle);
        top += dy;
      }
      const shadow = ctx.createLinearGradient(0, 0, w, h * .2);
      for (let i = 0; i <= 24; i++) {
        const alpha = .10 + .095 * Math.cos(i * .83 - wind);
        shadow.addColorStop(i / 24, 'rgba(25,2,6,' + alpha + ')');
      }
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = shadow;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    };
  }
  const flags = [banner(67, 110, 190, 388, 0), banner(687, 16, 286, 336, .7),
    banner(1415, 110, 190, 388, 1.6)];

  const fires = [12.6, 87.3].map(x => {
    const glow = document.createElement('div');
    glow.className = 'glow';
    glow.style.left = x + '%';
    room.append(glow);
    const ctx = layer('fire', x, 112, 144);
    return { ctx, frame: ctx.createImageData(112, 144) };
  });
  const lamps = [7, 93].map(x => layer('lantern', x, 144, 288));

  function flame({ctx, frame}, time) {
    const pixels = frame.data;
    let i = 0;
    for (let y = 0; y < 144; y++) {
      const h = 1 - y / 144;
      const v = y * .026 + time * 3.6;
      const sway = h * (sample(13, v * .6) - .5) * .8;
      for (let x = 0; x < 112; x++) {
        const u = x / 56 - 1 + sway;
        const warp = sample(u * 3, v) - .5;
        const detail = sample(u * 8 + warp * 2, v * 2.2) - .5;
        const heat = Math.max(0, .87 - h * 1.23 - u*u * 1.65 + warp * .88 + detail * .48);
        pixels[i++] = 255;
        pixels[i++] = 480 * heat;
        pixels[i++] = 490 * heat - 180;
        pixels[i++] = Math.min(1, (143-y)/9, Math.min(x,111-x)/8) * heat * 1150;
      }
    }
    ctx.putImageData(frame, 0, 0);
  }

  function effect(type, x, y, duration) {
    const node = document.createElement('i');
    node.className = type;
    Object.assign(node.style, {
      left: x + '%', top: y + '%', animationDuration: duration + 's',
      animationDelay: -Math.random() * duration + 's'
    });
    node.style.setProperty('--drift', (Math.random() - .5) * 5 + 'cqw');
    room.append(node);
  }

  for (const x of [12.6, 87.3]) {
    for (let i = 0; i < 18; i++) effect('spark', x - 3 + Math.random() * 6, 60, 1.5 + Math.random() * 2);
  }
  for (let i = 0; i < 28; i++) effect('dust', Math.random() * 100, Math.random() * 100, 12 + Math.random() * 10);

  let timer;
  function paint() {
    clearTimeout(timer);
    if (document.hidden) return;
    const t = performance.now() / 1000;
    drift(t);
    if (artwork.complete && artwork.naturalWidth) flags.forEach(draw => draw(t));
    fires.forEach((fire, i) => flame(fire, t + i * 19));
    if (sheet.naturalWidth) lamps.forEach((ctx, i) => {
      const n = Math.floor(t * (i ? 17 : 20) + i * 23) % 60;
      ctx.clearRect(0, 0, 144, 288);
      ctx.drawImage(sheet, n % 10 * 144, Math.floor(n / 10) * 288, 144, 288, 0, 0, 144, 288);
    });
    timer = setTimeout(paint, 1000 / 24);
  }
  sheet.onload = paint;
  sheet.src = new URL('lanterne.webp', document.currentScript.src).href;
  document.addEventListener('visibilitychange', paint);
  paint();
})();
