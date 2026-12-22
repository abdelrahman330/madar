// Deep space: Milky Way, twinkling stars, fireballs and tumbling 3D asteroids
(() => {
  const sky = document.querySelector("#sky"), ctx = sky.getContext("2d");
  const rockCanvas = document.querySelector("#rocks"), gl = rockCanvas.getContext("webgl");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => Math.random() + Math.random() + Math.random() - 1.5;
  const pick = a => a[Math.random() * a.length | 0];
  let W, H, back, bright, meteors = [], sparks = [], wait = .5, last = 0, mx = 0, my = 0, tx = 0, ty = 0;

  function glow(g, x, y, r, rgb, a) {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${rgb},${a})`); f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function resize() {
    W = sky.width = rockCanvas.width = innerWidth; H = sky.height = rockCanvas.height = innerHeight;
    back = document.createElement("canvas"); back.width = W + 60; back.height = H + 60;
    const g = back.getContext("2d");
    const band = spread => { const t = Math.random(); return [t * back.width, back.height * (.9 - .8 * t) + gauss() * spread]; };
    for (let i = 0; i < 260; i++) glow(g, ...band(H * .14), rnd(30, 150), pick(["80,105,190", "150,95,160", "190,145,120", "50,120,160"]), .035);
    for (let i = 0; i < 130; i++) glow(g, ...band(H * .07), rnd(12, 55), "0,0,0", .18);
    for (let i = 0, n = W * H / 230; i < n; i++) {
      const [x, y] = i % 2 ? band(H * .16) : [rnd(0, back.width), rnd(0, back.height)];
      g.fillStyle = `rgba(${pick(["255,255,255", "170,200,255", "255,222,180", "255,185,150"])},${rnd(.25, .95)})`;
      g.beginPath(); g.arc(x, y, Math.random() ** 5 * 1.3 + .25, 0, 7); g.fill();
    }
    // a few bright, many faint, like a real night sky
    bright = Array.from({ length: 90 }, () => ({ x: rnd(0, W), y: rnd(0, H), r: .5 + Math.random() ** 4 * 1.1, t: rnd(0, 7), f: rnd(2, 5),
      c: pick(["255,255,255", "255,255,255", "202,218,255", "255,240,218", "255,214,180"]) }));
  }

  function launch(big = Math.random() < .12) {
    const speed = rnd(700, 1400), a = rnd(2.45, 2.75);
    meteors.push({ x: rnd(W * .25, W * 1.3), y: rnd(-80, H * .35), vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      size: big ? rnd(4, 6) : rnd(1.2, 2.4), age: 0, life: rnd(.7, 1.5) });
  }

  function drawMeteors(dt) {
    ctx.globalCompositeOperation = "lighter";
    for (const m of meteors) {
      m.age += dt; m.x += m.vx * dt; m.y += m.vy * dt;
      const fade = Math.max(0, Math.sin(Math.PI * m.age / m.life));
      const ex = m.x - m.vx * .22, ey = m.y - m.vy * .22, len = Math.hypot(m.vx, m.vy);
      const nx = -m.vy / len * m.size, ny = m.vx / len * m.size;
      const f = ctx.createLinearGradient(m.x, m.y, ex, ey);
      f.addColorStop(0, `rgba(255,250,235,${fade})`); f.addColorStop(.25, `rgba(255,165,80,${fade * .7})`); f.addColorStop(1, "rgba(120,60,255,0)");
      ctx.fillStyle = f; ctx.beginPath(); ctx.moveTo(m.x + nx, m.y + ny); ctx.lineTo(ex, ey); ctx.lineTo(m.x - nx, m.y - ny); ctx.fill();
      glow(ctx, m.x, m.y, m.size * 9, "255,190,110", fade * .7);
      glow(ctx, m.x, m.y, m.size * 2.5, "255,255,255", fade);
      if (Math.random() < m.size * .2) sparks.push({ x: m.x, y: m.y, vx: m.vx * .25 + rnd(-90, 90), vy: m.vy * .25 + rnd(-90, 90), life: 1 });
    }
    for (const s of sparks) {
      s.life -= dt * 1.5; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 60 * dt;
      ctx.fillStyle = `rgba(255,${140 + 100 * s.life | 0},80,${Math.max(0, s.life)})`;
      ctx.fillRect(s.x, s.y, 1.8, 1.8);
    }
    ctx.globalCompositeOperation = "source-over";
    meteors = meteors.filter(m => m.age < m.life); sparks = sparks.filter(s => s.life > 0);
  }

  // ---------- 3D asteroids ----------
  const hash = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
  const lerp = (a, b, t) => a + (b - a) * t;
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const [u, v, w] = [x - i, y - j, z - k].map(t => t * t * (3 - 2 * t));
    const face = c => lerp(lerp(hash(i, j, c), hash(i + 1, j, c), u), lerp(hash(i, j + 1, c), hash(i + 1, j + 1, c), u), v);
    return lerp(face(k), face(k + 1), w);
  }
  const unit = v => { const l = Math.hypot(...v); return v.map(c => c / l); };

  function makeRock(seed) {
    const t = 1.618;
    let verts = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(unit);
    let faces = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
    for (let level = 0; level < 5; level++) {
      const seen = new Map();
      const mid = (a, b) => {
        const key = a < b ? a * 1e5 + b : b * 1e5 + a;
        if (!seen.has(key)) seen.set(key, verts.push(unit(verts[a].map((c, i) => c + verts[b][i]))) - 1);
        return seen.get(key);
      };
      faces = faces.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a,d,f],[b,e,d],[c,f,e],[d,e,f]]; });
    }
    const craters = Array.from({ length: 22 }, () => ({ dir: unit([gauss(), gauss(), gauss()]), size: rnd(.1, .5) }));
    const stretch = [rnd(1, 1.3), rnd(.7, .95), rnd(.8, 1.05)];
    const pos = verts.map(p => {
      const [x, y, z] = p.map(c => c * 1.5 + seed);
      let r = 1 + (noise(x, y, z) - .5) * .7 + (noise(x * 3, y * 3, z * 3) - .5) * .22 + (noise(x * 9, y * 9, z * 9) - .5) * .06;
      for (const c of craters) {
        const d = Math.hypot(p[0] - c.dir[0], p[1] - c.dir[1], p[2] - c.dir[2]) / c.size;
        if (d < 1.4) r += c.size * ((d < 1 ? (d * d - 1) * .22 : 0) + .06 * Math.exp(-(((d - 1) / .18) ** 2)));
      }
      return p.map((c, i) => c * r * stretch[i]);
    });
    const nor = pos.map(() => [0, 0, 0]);
    for (const [a, b, c] of faces) {
      const u = pos[b].map((v, i) => v - pos[a][i]), w = pos[c].map((v, i) => v - pos[a][i]);
      const n = [u[1]*w[2] - u[2]*w[1], u[2]*w[0] - u[0]*w[2], u[0]*w[1] - u[1]*w[0]];
      for (const k of [a, b, c]) for (let i = 0; i < 3; i++) nor[k][i] += n[i];
    }
    const buffer = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b; };
    return { pos: buffer(gl.ARRAY_BUFFER, new Float32Array(pos.flat())), nor: buffer(gl.ARRAY_BUFFER, new Float32Array(nor.map(unit).flat())),
      index: buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces.flat())), count: faces.length * 3 };
  }

  let drawRocks = () => {};
  if (gl) {
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, "precision highp float; uniform mat3 rot; varying vec3 vN, vP;" + src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, `
      attribute vec3 pos, nor; uniform vec3 place; uniform vec2 res;
      void main() {
        vec3 w = rot * pos; vN = rot * nor; vP = pos;
        gl_Position = vec4((place.xy + w.xy * place.z) / res * 2.0 - 1.0, -w.z * 0.4, 1.0);
      }`));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
      uniform float dim;
      float h(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float noise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float grain(vec3 p) { return noise(p) * 0.5 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.2; }
      void main() {
        vec3 p = vP * 6.0; float g = grain(p);
        vec3 bump = vec3(grain(p + vec3(0.08,0,0)), grain(p + vec3(0,0.08,0)), grain(p + vec3(0,0,0.08))) - g;
        vec3 n = normalize(vN - rot * bump * 7.0);
        float sun = max(dot(n, normalize(vec3(-0.7, 0.5, 0.45))), 0.0);
        vec3 col = mix(vec3(0.17, 0.15, 0.14), vec3(0.5, 0.45, 0.39), grain(vP * 2.2)) * (0.6 + 0.8 * noise(vP * 30.0));
        col *= sun * vec3(1.7, 1.55, 1.4) + 0.045;
        col += vec3(0.18, 0.32, 0.7) * pow(1.0 - clamp(vN.z, 0.0, 1.0), 3.0) * 0.4;
        gl_FragColor = vec4(col * dim, 1.0);
      }`));
    gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.DEPTH_TEST);
    const u = name => gl.getUniformLocation(prog, name);
    const attr = (name, buf) => { const at = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 3, gl.FLOAT, false, 0, 0); };
    const shapes = [1.7, 8.3, 15.1, 23.9].map(makeRock);
    // all rocks stay in the distance: small, dim and slow
    const rocks = Array.from({ length: 18 }, (_, i) => {
      const mid = i >= 13;
      return { shape: shapes[i % 4], x: Math.random(), y: Math.random(),
        size: mid ? rnd(14, 22) : rnd(4, 11), dim: mid ? .6 : .38,
        speed: mid ? rnd(3, 6) : rnd(1, 3), spin: rnd(.06, .22), axis: unit([gauss(), gauss(), gauss()]), phase: rnd(0, 6) };
    });
    drawRocks = time => {
      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u("res"), W, H);
      const scale = Math.min(1, W / 900 + .25);
      for (const r of rocks) {
        const [x, y, z] = r.axis, a = r.phase + time * r.spin, c = Math.cos(a), s = Math.sin(a), k = 1 - c;
        gl.uniformMatrix3fv(u("rot"), false, [x*x*k+c, x*y*k+z*s, x*z*k-y*s, x*y*k-z*s, y*y*k+c, y*z*k+x*s, x*z*k+y*s, y*z*k-x*s, z*z*k+c]);
        const span = W + 240, px = ((r.x * span + time * r.speed) % span) - 120 + mx * r.size * .5;
        const py = r.y * H + Math.sin(time * .25 + r.phase) * 18 + my * r.size * .5;
        gl.uniform3f(u("place"), px, py, r.size * scale);
        gl.uniform1f(u("dim"), r.dim);
        attr("pos", r.shape.pos); attr("nor", r.shape.nor);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, r.shape.index);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.drawElements(gl.TRIANGLES, r.shape.count, gl.UNSIGNED_SHORT, 0);
      }
    };
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000), time = now / 1000; last = now;
    mx += (tx - mx) * .04; my += (ty - my) * .04;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(back, -30 + mx * 20 + Math.sin(time * .03) * 8, -30 - my * 20);
    for (const s of bright) {
      // faint, irregular shimmer instead of blinking
      const a = .82 + .1 * Math.sin(time * s.f + s.t) + .08 * Math.sin(time * s.f * 2.7 + s.t * 3);
      const x = s.x + mx * s.r * 14, y = s.y - my * s.r * 14;
      if (s.r > .9) glow(ctx, x, y, s.r * 5, s.c, a * .22);
      ctx.fillStyle = `rgba(${s.c},${a})`;
      ctx.beginPath(); ctx.arc(x, y, s.r * .8, 0, 7); ctx.fill();
    }
    if (!calm && (wait -= dt) < 0) { launch(); wait = rnd(.25, 1.3); }
    drawMeteors(dt);
    drawRocks(calm ? 20 : time);
    if (!calm) requestAnimationFrame(frame);
  }

  addEventListener("pointermove", e => { tx = e.clientX / W - .5; ty = .5 - e.clientY / H; });
  // Meteor shower on Get Started
  document.addEventListener("click", e => {
    if (!calm && e.target.closest("#start")) for (let i = 0; i < 24; i++) setTimeout(launch, i * 60);
  });
  // The 90 day page asks for more fireballs when there is something to celebrate
  document.addEventListener("madar:shower", e => {
    if (!calm) for (let i = 0; i < e.detail; i++) setTimeout(launch, i * 60);
  });
  addEventListener("resize", () => { resize(); if (calm) requestAnimationFrame(frame); });
  resize();
  requestAnimationFrame(frame);
})();
