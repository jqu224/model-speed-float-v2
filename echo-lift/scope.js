"use strict";
(() => {
  const canvas = document.getElementById("radar"),
    ctx = canvas.getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const variants = {
    rabbit: ["box", "rabbit", "spindle"],
    turtle: ["turtle", "rabbit", "wheel"],
    water: ["pump", "floor", "water"],
    weight: ["box", "weight", "spindle"],
    route: ["coordA", "coordB", "route"],
  };
  const labels = {
    rabbit: "蓝兔",
    turtle: "乌龟",
    water: "重力场",
    weight: "配重",
    route: "回程图",
    box: "储物箱",
    spindle: "转轴",
    wheel: "飞轮",
    pump: "水泵",
    floor: "地板",
    coordA: "坐标 A",
    coordB: "坐标 B",
  };
  let station = "rabbit",
    mode = "idle",
    band = 0,
    bands = [18, 42, 86],
    last = "",
    start = 0,
    raf = 0;
  const tau = Math.PI * 2;
  function render(now = performance.now()) {
    cancelAnimationFrame(raf);
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    if (
      canvas.width !== Math.round(w * scale) ||
      canvas.height !== Math.round(h * scale)
    ) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    const sx = Math.min(w / 760, h / 480);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = "#0a1515";
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.scale(sx, sx);
    const W = w / sx,
      H = h / sx,
      age = reduced.matches ? 1 : Math.min(1, (now - start) / 840);
    const model =
      mode === "idle" || mode === "end" ? station : variants[station][band];
    const clear = mode === "cleared" || mode === "end",
      hue = clear ? "#cbf596" : "#79b7ff";
    function line(points, color, width = 1, closed = false) {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (closed) ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function ellipse(x, y, rx, ry, color, width = 1, a = 0, b = tau) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, a, b);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function text(str, x, y, color = "#90aa99", size = 13) {
      ctx.fillStyle = color;
      ctx.font = size + "px ui-monospace, monospace";
      ctx.fillText(str, x, y);
    }
    // Receiver graticule and polar calibration.
    for (let x = -Math.ceil(W / 64) * 32; x < W / 2; x += 32)
      line(
        [
          [x, -H / 2],
          [x, H / 2],
        ],
        "#152829",
        0.7,
      );
    for (let y = -Math.ceil(H / 64) * 32; y < H / 2; y += 32)
      line(
        [
          [-W / 2, y],
          [W / 2, y],
        ],
        "#152829",
        0.7,
      );
    const field = ctx.createRadialGradient(0, 10, 8, 0, 10, 222);
    field.addColorStop(0, "#153a4848");
    field.addColorStop(1, "#132e3100");
    ctx.fillStyle = field;
    ctx.fillRect(-230, -220, 460, 450);
    for (let i = 0; i < 120; i++) {
      const a = (i * tau) / 120,
        inner = i % 5 === 0 ? 189 : 194,
        outer = 198;
      line(
        [
          [Math.cos(a) * inner, Math.sin(a) * inner],
          [Math.cos(a) * outer, Math.sin(a) * outer],
        ],
        i % 5 === 0 ? "#5b7d72" : "#314a43",
        i % 5 === 0 ? 1.5 : 1,
      );
    }
    ellipse(0, 0, 183, 183, "#46635b", 1.1);
    ellipse(0, 0, 175, 175, "#324c45", 0.8);
    for (const a of [0.18, 0.68, 1.23, 1.72])
      ellipse(0, 0, 204, 204, "#7c9d79", 2, a * Math.PI, (a + 0.13) * Math.PI);
    ctx.setLineDash([3, 9]);
    ellipse(0, 0, 130, 130, "#39564d");
    line(
      [
        [-210, 0],
        [210, 0],
      ],
      "#426055",
    );
    line(
      [
        [0, -210],
        [0, 210],
      ],
      "#426055",
    );
    ctx.setLineDash([]);
    for (let t = 1; t <= 4; t++) ellipse(1, 107, t * 33, t * 6, "#284647", 1);
    if (age < 1) {
      const radius = 23 + age * 175;
      ellipse(
        0,
        0,
        radius,
        radius,
        "rgba(200,244,139," + 0.75 * (1 - age) + ")",
        2,
      );
    }
    const project = ([x, y, z]) => [
      x * 0.94 + z * 0.36,
      108 - y * 0.96 + z * 0.24 - x * 0.065,
    ];
    function point(p, alpha, radius) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = hue;
      ctx.beginPath();
      ctx.arc(p[0], p[1], radius, 0, tau);
      ctx.fill();
    }
    function mesh(fn, rows = 18, cols = 40) {
      for (let j = 0; j <= rows; j++) {
        const strip = [];
        for (let k = 0; k < cols; k++) {
          const v = j / rows,
            u = k / cols,
            p = fn(u, v),
            q = project(p);
          if (j % 4 === 0) strip.push(q);
          const alpha = 0.36 + 0.55 * ((Math.cos(u * tau - 0.4) + 1) / 2);
          point(q, alpha, p[2] > 0 ? 1.4 : 1.05);
        }
        ctx.globalAlpha = 1;
        if (strip.length)
          line(strip, clear ? "#9bca731f" : "#60a5ed28", 0.7, true);
      }
    }
    function oval(x, y, z, rx, ry, rz, tilt = 0) {
      mesh(
        (u, v) => {
          const a = tau * u,
            b = Math.PI * (v - 0.5),
            dx = rx * Math.cos(b) * Math.cos(a),
            dy = ry * Math.sin(b);
          return [
            x + dx * Math.cos(tilt) - dy * Math.sin(tilt),
            y + dx * Math.sin(tilt) + dy * Math.cos(tilt),
            z + rz * Math.cos(b) * Math.sin(a),
          ];
        },
        17,
        40,
      );
    }
    function box(cx, cy, cz, rx, ry, rz) {
      for (let i = 0; i <= 13; i++)
        for (let j = 0; j <= 16; j++) {
          const u = (i / 13) * 2 - 1,
            v = (j / 16) * 2 - 1;
          [
            [rx, u * ry, v * rz],
            [u * rx, ry, v * rz],
            [u * rx, v * ry, rz],
            [u * rx, v * ry, -rz],
          ].forEach(([x, y, z]) => {
            point(project([cx + x, cy + y, cz + z]), 0.7, 1.4);
          });
        }
      ctx.globalAlpha = 1;
    }
    if (model === "rabbit") {
      oval(-35, 80, 0, 65, 72, 43, -0.27);
      oval(13, 97, 0, 46, 60, 39, -0.34);
      oval(42, 150, 0, 43, 36, 32, 0.04);
      oval(72, 142, 7, 20, 17, 21, -0.1);
      oval(30, 204, -11, 13, 57, 12, 0.3);
      oval(49, 209, 11, 14, 63, 11, 0.09);
      oval(-41, 46, 25, 39, 45, 27, -0.32);
      oval(-26, 15, 27, 51, 13, 20);
      oval(32, 44, 18, 13, 37, 15, 0.08);
      oval(42, 13, 18, 26, 10, 15);
      oval(-97, 84, -5, 22, 22, 19);
      const eye = project([59, 160, 25]);
      point(eye, 1, 4.3);
      ctx.globalAlpha = 1;
    } else if (model === "turtle") {
      oval(-10, 68, 0, 97, 65, 59);
      oval(92, 74, 5, 37, 24, 25, 0.13);
      for (const x of [-60, 48])
        for (const z of [-33, 32]) oval(x, 21, z, 22, 17, 17);
      const eye = project([112, 84, 19]);
      point(eye, 1, 4);
      ctx.globalAlpha = 1;
    } else if (["route", "coordA", "coordB"].includes(model)) {
      const points =
        model === "route"
          ? [
              [0, 0],
              [2, 0],
              [2, -1],
              [1, -1],
              [1, 2],
            ]
          : model === "coordA"
            ? [
                [0, 0],
                [2, 0],
                [2, 1],
              ]
            : [
                [0, 0],
                [1, 0],
                [1, -2],
              ];
      const plot = ([x, y]) => [x * 49 - 49, 25 - y * 48];
      for (let n = -2; n <= 3; n++) {
        line([plot([n, -2]), plot([n, 3])], "#385c53");
        line([plot([-2, n]), plot([3, n])], "#385c53");
      }
      line(points.map(plot), hue, 3);
      for (const p of points) ellipse(...plot(p), 5, 5, hue, 2);
    } else if (model === "water" || model === "floor") {
      mesh(
        (u, v) => {
          const x = (u - 0.5) * 235,
            z = (v - 0.5) * 170;
          return [
            x,
            model === "water" ? 91 + 19 * Math.cos(x / 21 + z / 19) : 55,
            z,
          ];
        },
        32,
        48,
      );
      if (model === "water")
        for (const x of [-65, 0, 65]) {
          line(
            [
              [x, -110],
              [x, -50],
              [x - 8, -60],
            ],
            hue,
            2,
          );
          line(
            [
              [x, -50],
              [x + 8, -60],
            ],
            hue,
            2,
          );
        }
    } else if (model === "spindle" || model === "wheel" || model === "pump") {
      mesh(
        (u, v) => {
          const a = tau * u,
            r = tau * v,
            outer = model === "wheel" ? 72 : 57;
          return [
            (outer + 23 * Math.cos(r)) * Math.cos(a),
            103 + (outer + 23 * Math.cos(r)) * Math.sin(a),
            29 * Math.sin(r),
          ];
        },
        25,
        70,
      );
      if (model === "pump") box(-78, 58, 0, 26, 50, 32);
    } else {
      box(-5, 61, 0, model === "weight" ? 86 : 72, 61, 49);
      if (model === "weight")
        mesh(
          (u, v) => {
            const a = tau * u,
              r = tau * v;
            return [
              -6 + (36 + 8 * Math.cos(r)) * Math.cos(a),
              138 + (36 + 8 * Math.cos(r)) * Math.sin(a),
              9 * Math.sin(r),
            ];
          },
          12,
          40,
        );
    }
    // Side traces are measured from the selected frequency.
    const side = W / 2 - 21;
    if (side > 265) {
      const frequency = bands[band];
      for (let i = 0; i < 48; i++) {
        const y = -81 + i * 3.4;
        const amp =
          3 +
          Math.pow(
            Math.abs(Math.sin(i * 0.26 + frequency) * Math.cos(i * 0.81)),
            2,
          ) *
            48;
        line(
          [
            [-side, y],
            [-side + amp, y],
          ],
          i % 3 ? "#5c8a72" : "#a1c994",
          1.4,
        );
      }
      text("RX", -side, -96);
      text("dB", -side, 106);
      for (let i = 0; i <= 20; i++) {
        const y = -88 + i * 8;
        line(
          [
            [side - 8 - (i % 5 === 0 ? 12 : 0), y],
            [side, y],
          ],
          "#648172",
        );
      }
      text("Hz", side - 19, 103);
    }
    const tagX = 117,
      tagY = -127;
    line(
      [
        [68, -96],
        [94, tagY],
        [tagX + 32, tagY],
      ],
      "#879e76",
      1,
    );
    text(
      mode === "idle" ? "ECHO" : "F" + bands[band],
      tagX - 10,
      tagY - 6,
      "#c5e790",
      14,
    );
    canvas.setAttribute("aria-label", labels[model] + "的声呐回波图");
    if (age < 1) raf = requestAnimationFrame(render);
  }
  window.paintScope = (s, m, b, frequencies) => {
    station = s;
    mode = m;
    band = b;
    bands = frequencies;
    const key = [s, m, b].join("/");
    if (key !== last) {
      last = key;
      start = performance.now();
    }
    render();
  };
  new ResizeObserver(() => render()).observe(canvas);
})();
