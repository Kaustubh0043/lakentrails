import type { CelebrationMoment } from "@/lib/celebrationMoments";

const TAU = Math.PI * 2;
const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const gold = "#ffcb71", pearl = "#fff4da", blue = "#78baff", red = "#ff6269", jade = "#51efb6";

// Times in seconds, coordinates relative to the viewport. The final three
// shells belong only to the midnight sequence.
const score = [
  [0, .23, .27, "bloom", gold],
  [.53, .77, .22, "bloom", pearl],
  [1.45, .47, .15, "ring", blue],
  [2.16, .15, .52, "willow", gold],
  [2.45, .86, .48, "willow", gold],
  [3.38, .32, .22, "bloom", red],
  [3.72, .68, .27, "ring", jade],
  [4.55, .48, .16, "willow", gold],
  [5.28, .14, .34, "bloom", blue],
  [5.45, .84, .29, "bloom", pearl],
  [5.91, .54, .23, "bloom", gold],
  [6.54, .28, .18, "willow", gold],
  [6.79, .72, .2, "willow", gold],
  [7.16, .5, .31, "bloom", pearl],
] as const;

// Draw real sixfold branches once, including the soft focus of the near layer.
function crystal(layer: number) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const pen = tile.getContext("2d")!;
  pen.translate(32, 32);
  pen.strokeStyle = "#f2faff";
  pen.lineWidth = layer === 0 ? 4 : 2.4;
  pen.lineCap = "round";
  if (layer === 2) {
    pen.shadowColor = "#fff";
    pen.shadowBlur = 5;
  }
  pen.beginPath();
  for (let i = 0; i < 6; i++) {
    pen.rotate(TAU / 6);
    pen.moveTo(0, 0);
    pen.lineTo(0, -27);
    for (const sign of [-1, 1]) {
      pen.moveTo(0, -15);
      pen.lineTo(sign * 7, -22);
      pen.moveTo(0, -8);
      pen.lineTo(sign * 5, -12);
    }
  }
  pen.stroke();
  return tile;
}

function snowField(ctx: CanvasRenderingContext2D, count: number) {
  const tiles = [crystal(0), crystal(1), crystal(2)];
  const flakes = Array.from({ length: count }, (_, i) => {
    const layer = i % 7 < 3 ? 0 : i % 7 < 6 ? 1 : 2;
    return {
      tile: tiles[layer], x: Math.random(), phase: random(0, TAU),
      size: [7, 13, 23][layer] * random(.7, 1.25),
      speed: [.135, .185, .245][layer] * random(.76, 1.22),
      spin: random(-.8, .8), delay: random(0, 4.4),
      alpha: [.45, .83, .65][layer] * random(.65, 1),
    };
  });
  return (t: number, w: number, h: number, quality: number) => {
    const wind = 20 * t + 24 * Math.sin(t * 1.2);
    for (let i = 0; i < count * quality; i++) {
      const f = flakes[i];
      if (t < f.delay) continue;
      const age = t - f.delay;
      const wave = f.phase + t * 1.55;
      const x = (f.x * (w + 60) + wind + 20 * Math.sin(wave)) % (w + 60) - 30;
      const y = (age * f.speed * (h + 60)) % (h + 60) - 30;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(f.phase + age * f.spin);
      ctx.scale(.8 + .2 * Math.cos(wave), 1);
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.tile, -f.size / 2, -f.size / 2, f.size, f.size);
      ctx.restore();
    }
  };
}

// Closed-form linear drag lets us sample a spark and its earlier positions
// without keeping per-frame history. Dropped frames never alter the timing.
function distance(t: number, drag: number) {
  return (1 - Math.exp(-drag * t)) / drag;
}

// Cache one light texture per colour rather than blurring each moving spark.
function halo(color: string) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 32;
  const pen = tile.getContext("2d")!;
  const glow = pen.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, pearl);
  glow.addColorStop(.16, color);
  glow.addColorStop(.45, color + "50");
  glow.addColorStop(1, color + "00");
  pen.fillStyle = glow;
  pen.fillRect(0, 0, 32, 32);
  return tile;
}

function fireworks(ctx: CanvasRenderingContext2D, midnight: boolean, count: number) {
  const core = halo(gold);
  const lights = new Map([gold, pearl, blue, red, jade].map(color => [color, halo(color)]));
  const shells = score.slice(0, midnight ? score.length : 11).map(([start, x, y, shape, color]) => {
    const ring = shape === "ring", willow = shape === "willow";
    const flight = .85 + (1 - y) * .45;
    const size = random(.29, .4);
    const sparks = Array.from({ length: ring ? Math.floor(count * .58) : count }, (_, i) => {
      // Golden-angle sampling keeps the shell round even at reduced density.
      const angle = i * 2.399963;
      const speed = size * (ring ? random(.97, 1.03) : Math.sqrt(random(.08, 1.15)));
      return {
        vx: speed * Math.cos(angle), vy: speed * Math.sin(angle),
        life: willow ? random(1.9, 2.65) : random(1.15, 1.95),
        color: i % 6 === 0 ? pearl : color,
        width: random(.85, 1.85),
      };
    });
    return { start, x, y, flight, willow, color, sparks, light: lights.get(color)! };
  });
  ctx.lineCap = "round";
  return (t: number, w: number, h: number, quality: number) => {
    const scale = Math.min(w * 1.25, h);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const shell of shells) {
      const time = t - shell.start;
      const age = time - shell.flight;
      if (time < 0 || age > 2.7) continue;
      const x = shell.x * w, y = shell.y * h;
      if (age < 0) {
        const drift = (.5 - shell.x) * w * .34;
        const progress = -age / shell.flight;
        ctx.globalAlpha = .95;
        ctx.drawImage(core, x + drift * progress - 12, y + (h - y) * progress ** 1.5 - 12, 24, 24);
        for (let i = 11; i >= 0; i--) {
          const u = 1 - Math.max(0, time - i * .021) / shell.flight;
          const v = Math.min(1, u + .022 / shell.flight);
          ctx.globalAlpha = (1 - i / 12) ** 2;
          ctx.strokeStyle = i < 3 ? pearl : gold;
          ctx.lineWidth = i === 0 ? 3.2 : 1.5;
          ctx.beginPath();
          ctx.moveTo(x + drift * u, y + (h - y) * u ** 1.5);
          ctx.lineTo(x + drift * v, y + (h - y) * v ** 1.5);
          ctx.stroke();
        }
        continue;
      }
      if (age < .35) {
        const radius = scale * (.045 + .2 * age);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, pearl);
        glow.addColorStop(.3, shell.color);
        glow.addColorStop(1, "transparent");
        ctx.globalAlpha = .5 * (1 - age / .35);
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      const drag = shell.willow ? 1.28 : 1.72;
      const gravity = (shell.willow ? .21 : .105) * scale;
      const head = distance(age, drag);
      const fall = gravity * (age - head) / drag;
      const tailAge = Math.max(0, age - (shell.willow ? .43 : .24));
      const tail = distance(tailAge, drag);
      const tailFall = gravity * (tailAge - tail) / drag;
      for (let i = 0; i < shell.sparks.length * quality; i++) {
        const s = shell.sparks[i];
        if (age >= s.life) continue;
        const vx = s.vx * scale, vy = s.vy * scale;
        const hx = x + vx * head, hy = y + vy * head + fall;
        const tx = x + vx * tail, ty = y + vy * tail + tailFall;
        const light = Math.min(1, (s.life - age) * 1.35);
        ctx.globalAlpha = light * .78;
        ctx.lineWidth = s.width;
        ctx.strokeStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo((tx + hx) / 2, (ty + hy) / 2 - (age - tailAge) ** 2 * gravity / 8, hx, hy);
        ctx.stroke();
        ctx.globalAlpha = light;
        if (quality > .6 && age > .1) {
          const radius = s.width * 4;
          ctx.drawImage(shell.light, hx - radius, hy - radius, radius * 2, radius * 2);
        } else {
          ctx.fillStyle = s.color;
          ctx.fillRect(hx - 1, hy - 1, 2, 2);
        }
        if (i % 3 === 0 && age > .24 && quality > .6) {
          ctx.globalAlpha = light * .55;
          ctx.fillStyle = gold;
          ctx.fillRect(tx + (tx - hx) * .4, ty + (ty - hy) * .4 + 4, 1.4, 1.4);
        }
      }
    }
  };
}

export function runScene(canvas: HTMLCanvasElement, moment: CelebrationMoment, start: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  let w = 0, h = 0;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(2_400_000 / Math.max(1, w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();
  const small = w < 700 || navigator.hardwareConcurrency <= 4;
  const render = moment.id === "christmas-2026"
    ? snowField(ctx, small ? 92 : 196)
    : fireworks(ctx, moment.id === "new-year-midnight", small ? 64 : 122);
  let frame = 0, last = 0, slow = 0, quality = 1;
  const draw = (now: number) => {
    const elapsed = now - start;
    if (elapsed >= moment.durationMs || document.hidden) return;
    slow = last && now - last > 38 ? slow + 1 : Math.max(0, slow - 1);
    if (slow >= 6) {
      quality = Math.max(.48, quality * .8);
      slow = 0;
    }
    last = now;
    ctx.clearRect(0, 0, w, h);
    render(elapsed / 1000, w, h, quality);
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  window.addEventListener("resize", resize);
  window.visualViewport?.addEventListener("resize", resize);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("resize", resize);
    window.visualViewport?.removeEventListener("resize", resize);
    canvas.width = canvas.height = 0;
  };
}
