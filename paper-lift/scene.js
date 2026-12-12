/* Each face is drawn in paper coordinates, from the rear sheets to the foreground. */
const paperScene = (() => {
  const canvas = document.getElementById("scene");
  const ctx = canvas.getContext("2d");
  function face(color, points) {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) ctx.moveTo(points[i], points[i + 1]);
      else ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function crease(points, color = "#f3f0d7", dashed = false, width = 1.3) {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dashed ? [6, 5] : []);
    for (let i = 0; i < points.length; i += 2) {
      if (i === 0) ctx.moveTo(points[i], points[i + 1]);
      else ctx.lineTo(points[i], points[i + 1]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }
  function figure(x, y, scale, draw) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    draw();
    ctx.restore();
  }
  function disc(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function ridge(x, y, w, h, lit, dark) {
    face(lit, [x, y, x + w * 0.43, y - h, x + w, y]);
    face(dark, [x + w * 0.43, y - h, x + w * 0.58, y, x + w, y]);
  }
  function pine(x, y, s) {
    figure(x, y, s, () => {
      face("#726d53", [-3, -30, 4, -29, 4, 0, -3, 1]);
      face("#426856", [-20, -16, 1, -73, 19, -16]);
      face("#769375", [1, -73, 3, -20, -20, -16]);
      face("#507861", [-15, -39, 1, -84, 15, -38]);
      face("#8ca087", [1, -84, 0, -41, -15, -39]);
    });
  }
  function crane(x, y, s) {
    figure(x, y, s, () => {
      face(
        "#e4a45d",
        [
          -80, -43, -3, -13, 50, -61, 28, -10, 68, -31, 86, -23, 69, -21, 46, 8,
          0, 20, -25, 37, -16, 13,
        ],
      );
      face("#be603c", [-80, -43, -16, 13, -1, -11]);
      face("#eecd86", [-80, -43, -1, -11, 1, -4]);
      face("#c67e4a", [-1, -11, 50, -61, 12, 0]);
      face("#9f5035", [-16, 13, 12, 0, 46, 8, 0, 20, -25, 37]);
      face("#f5d58b", [12, 0, 68, -31, 46, 8]);
    });
  }
  function rabbit(x, y, s) {
    figure(x, y, s, () => {
      face("#23637e", [18, -70, 12, -141, 34, -115, 37, -64]);
      face("#4fa0b5", [12, -141, 26, -92, 34, -115]);
      face("#337d9c", [31, -67, 45, -156, 58, -120, 49, -68]);
      face("#80c7cd", [45, -156, 47, -90, 58, -120]);
      face("#468aa3", [-76, -39, -94, -53, -85, -22, -65, -17]);
      face("#4490a6", [-80, -30, -51, -68, -10, -64, 27, -27, 23, -7, -64, 1]);
      face("#75b8c4", [-80, -30, -51, -68, -43, -28]);
      face("#2a738f", [-51, -68, -10, -64, -43, -28]);
      face("#58a6b6", [-10, -64, 27, -27, -43, -28]);
      face("#226782", [-43, -28, 27, -27, 23, -7, -64, 1]);
      face("#5fa7bc", [-10, -62, 13, -91, 46, -85, 68, -56, 45, -40, 12, -38]);
      face("#8cc8d0", [13, -91, 46, -85, 32, -57, -10, -62]);
      face("#56a2b9", [46, -85, 68, -56, 32, -57]);
      face("#347f99", [32, -57, 68, -56, 45, -40, 12, -38]);
      face("#7dc1cc", [-64, 1, -36, -14, -10, 1, -55, 6]);
      face("#347692", [8, -23, 22, -9, 46, 1, 9, 1]);
      disc(47, -68, 2.8, "#143e4c");
    });
  }
  function turtle(x, y, s) {
    figure(x, y, s, () => {
      face(
        "#577459",
        [
          -65, -12, -34, -55, 5, -67, 42, -40, 52, -15, 72, -35, 88, -29, 82,
          -12, 57, -4, 40, 1, 35, 12, 19, 9, 17, 0, -29, 0, -48, 13, -56, 8,
        ],
      );
      face("#9bac76", [-65, -12, -34, -55, -12, -26]);
      face("#c2c68d", [-34, -55, 5, -67, -12, -26]);
      face("#7f9d70", [5, -67, 42, -40, -12, -26]);
      face("#6a8a64", [-12, -26, 42, -40, 52, -15, -24, -9]);
      disc(79, -25, 2.4, "#263d37");
    });
  }
  function desk(x, y, s, opened, fold = 1) {
    figure(x, y, s, () => {
      if (opened) {
        const lift = Math.sin(fold * Math.PI) * 52;
        face("#c9925d", [-75, 0, -5, -43 - lift, 80, -13, 5, 23]);
        face("#e3ba81", [-75, 0, -5, -43 - lift, 80, -13]);
        crease([-75, 0, 80, -13], "#805238", true);
        return;
      }
      face("#945f43", [-68, -33, -54, -28, -56, 13, -68, 7]);
      face("#b07b52", [48, -42, 61, -45, 59, -5, 48, 0]);
      face("#996345", [5, -10, 17, -16, 17, 27, 5, 32]);
      face("#bf895e", [-81, -41, -5, -77, 77, -47, 0, -9]);
      face("#d9ac73", [-81, -41, -5, -77, -13, -40]);
      face("#d1a06e", [-13, -40, -5, -77, 77, -47]);
      face("#9f6a48", [-81, -41, 0, -9, 0, 0, -81, -32]);
      face("#825841", [0, -9, 77, -47, 76, -37, 0, 0]);
      crease([-68, -40, -7, -68, 58, -47], "#f7d093", true, 2);
    });
  }
  function box(x, y, s, open) {
    figure(x, y, s, () => {
      face("#ddad73", [-54, -40, -1, -65, 55, -42, 0, -16]);
      face("#b77c52", [-54, -40, 0, -16, 0, 30, -54, 4]);
      face("#946041", [0, -16, 55, -42, 55, 4, 0, 30]);
      crease([-27, -52, 28, -28], "#8d664e", true);
      if (open) crane(2, -64, 0.78);
    });
  }
  function paperTag(x, y, text) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.12);
    face("#f7e7b9", [-29, -16, 20, -16, 31, -4, 26, 11, -29, 11]);
    crease([-23, -12, -23, 8], "#986f4d", true);
    ctx.fillStyle = "#583e2c";
    ctx.font = "bold 17px Georgia,serif";
    ctx.textAlign = "center";
    ctx.fillText(text, 2, 4);
    ctx.restore();
  }
  function wallpaper(level) {
    const skies = [
      "#e8e5c8",
      "#e1e8d3",
      "#d3e2db",
      "#efe2bf",
      "#e2dccc",
      "#f0e3be",
    ];
    ctx.fillStyle = skies[level];
    ctx.fillRect(0, 0, 900, 600);
    disc(740, 95, 48, "#e99a6a");
    face(
      "#e6e8d2",
      [
        0, 213, 125, 100, 232, 174, 370, 49, 502, 171, 651, 93, 764, 171, 900,
        85, 900, 330, 0, 330,
      ],
    );
    ridge(-95, 302, 360, 151, "#becab0", "#a7bba1");
    ridge(90, 277, 280, 124, "#c4cfb6", "#b0c2ae");
    ridge(606, 301, 332, 175, "#b3c6af", "#9ab4a0");
    face(
      "#a3baa0",
      [
        0, 226, 99, 179, 196, 233, 321, 199, 440, 235, 570, 186, 676, 240, 790,
        209, 900, 164, 900, 358, 0, 358,
      ],
    );
    face(
      "#90aa93",
      [
        0, 253, 117, 204, 226, 285, 358, 233, 470, 261, 701, 232, 801, 251, 900,
        175, 900, 345, 0, 345,
      ],
    );
    face(
      "#b1c4a7",
      [
        0, 295, 161, 267, 399, 296, 619, 261, 754, 277, 900, 228, 900, 600, 0,
        600,
      ],
    );
    face(
      "#c7cba7",
      [
        0, 401, 158, 296, 328, 329, 532, 308, 732, 266, 900, 367, 900, 600, 0,
        600,
      ],
    );
    face("#a3b7a0", [0, 401, 158, 296, 97, 438]);
    face("#a4b897", [732, 266, 780, 396, 900, 367]);
    for (const tree of [
      [56, 310, 0.51],
      [90, 320, 0.77],
      [114, 299, 0.44],
      [738, 292, 0.51],
      [766, 316, 0.8],
      [796, 305, 0.54],
      [829, 282, 0.4],
      [811, 321, 0.66],
    ])
      pine(...tree);
    face(
      "#ded9b7",
      [
        0, 449, 132, 352, 253, 380, 466, 339, 624, 370, 789, 338, 900, 400, 900,
        600, 0, 600,
      ],
    );
    face("#b8c29c", [0, 449, 132, 352, 117, 465]);
    face("#cdd1ae", [624, 370, 789, 338, 722, 469]);
    face(
      "#c6c7a3",
      [0, 600, 98, 477, 319, 510, 520, 437, 692, 477, 900, 423, 900, 600],
    );
    face("#d4d1ab", [0, 600, 98, 477, 319, 510, 225, 600]);
    face("#b9bf9c", [692, 477, 900, 423, 900, 555]);
    crane(151, 105, 0.35);
    crane(97, 138, 0.19);
  }
  function room(n, p, done, progress) {
    /* Open the book around its rear vertical hinge. */
    const sh = "#77856d";
    face(sh, [174, 382, 425, 269, 790, 418, 516, 555, 260, 464]);
    face("#e8d4a8", [156, 380, 411, 260, 746, 395, 487, 522]);
    face("#c1a075", [156, 380, 487, 522, 487, 535, 157, 393]);
    face("#9b8061", [487, 522, 746, 395, 743, 408, 487, 535]);
    face("#f1dfb8", [179, 377, 424, 265, 715, 389, 483, 499]);
    face("#f7e7c5", [179, 377, 424, 265, 483, 499]);
    face("#dcccaa", [483, 499, 424, 265, 715, 389]);
    face("#e9c6a0", [179, 377, 179, 177, 421, 72, 421, 265]);
    face("#f6dbb5", [179, 177, 421, 72, 291, 250]);
    face("#edcca7", [179, 177, 291, 250, 179, 377]);
    face("#e6bf98", [291, 250, 421, 72, 421, 265]);
    face("#d4a383", [421, 72, 721, 195, 721, 391, 421, 265]);
    face("#e2b696", [421, 72, 721, 195, 544, 213]);
    face("#d8ab8d", [421, 72, 544, 213, 421, 265]);
    face("#c89c82", [544, 213, 721, 195, 721, 391]);
    face("#f4dfbc", [166, 173, 416, 62, 428, 69, 178, 183]);
    face("#c99c75", [166, 173, 178, 183, 178, 382, 166, 376]);
    face("#f4d7ae", [416, 62, 734, 191, 721, 199, 416, 74]);
    face("#aa7e65", [721, 199, 734, 191, 734, 385, 721, 392]);
    /* Shaded lift doors and their cut-paper surround. */
    face("#9c715b", [473, 118, 615, 176, 615, 348, 473, 290]);
    face("#f0d4ac", [479, 127, 609, 180, 609, 339, 479, 285]);
    face("#6c7e6b", [488, 147, 598, 192, 598, 330, 488, 284]);
    const gap = done ? 0.26 : 0;
    face("#b0b4a0", [
      488,
      147,
      543 - gap * 110,
      170 - gap * 46,
      543 - gap * 110,
      308 - gap * 46,
      488,
      284,
    ]);
    face("#9caa96", [
      543 + gap * 110,
      170 + gap * 46,
      598,
      192,
      598,
      330,
      543 + gap * 110,
      308 + gap * 46,
    ]);
    if (!done) crease([543, 170, 543, 308], "#708474", false, 2);
    face("#34544b", [514, 128, 571, 151, 571, 163, 514, 140]);
    for (let i = 0; i < 5; i++)
      disc(523 + i * 9, 136 + i * 3.7, 2.2, i <= n ? "#f6c287" : "#7e9681");
    face("#e9d1a6", [629, 224, 650, 232, 650, 271, 629, 263]);
    disc(639, 242, 3.2, done ? "#719477" : "#bc7751");
    disc(639, 253, 2.5, "#8d9c83");
    /* Framed mountain print and deck seam. */
    face("#bf9e79", [212, 194, 307, 152, 307, 227, 212, 269]);
    face("#f3dfb4", [218, 197, 301, 161, 301, 223, 218, 260]);
    face(
      "#9cae90",
      [218, 247, 241, 208, 255, 217, 273, 182, 301, 205, 301, 224, 218, 260],
    );
    face("#7c977f", [241, 208, 247, 236, 218, 247]);
    face("#809b86", [273, 182, 279, 216, 301, 205]);
    disc(284, 180, 5, "#d99769");
    crease([180, 363, 421, 249, 718, 375], "#af8e70", false, 2);
    if (n === 2) {
      face(
        p > 0 ? "#8dbfba" : "#69a9af",
        [179, 377, 421, 265, 719, 390, 482, 502],
      );
      for (let j = 0; j < 5; j++)
        crease(
          [
            257 + j * 45,
            368 + j * 9,
            280 + j * 45,
            358 + j * 9,
            306 + j * 45,
            369 + j * 9,
          ],
          "#c7dcd1",
        );
    }
    if (n === 1) {
      for (let j = 0; j < 4; j++)
        face(j % 2 ? "#ebc38e" : "#9c9674", [
          382 + j * 18,
          397 + j * 7,
          475 + j * 18,
          355 + j * 7,
          482 + j * 18,
          358 + j * 7,
          389 + j * 18,
          401 + j * 7,
        ]);
    }
    if (n === 0) desk(322, 349, 0.92, p > 0, p === 1 && !done ? progress : 1);
    if (n === 1 && p === 0) turtle(320, 354, 0.68);
    if (n === 3) {
      box(343, 335, 0.9, p > 0);
      if (p > 0) paperTag(367, 261, done ? "12 kg" : "40 kg");
    }
    if (n === 2 && p === 0) paperTag(341, 326, "9");
    if (n === 2 && p > 0) crane(335, 348, 0.87);
    if (n === 2 && done)
      crease([255, 367, 422, 301, 652, 386], "#e7efcb", true, 3);
    if (n === 4 || n === 5) crane(337, 318, 1.0);
    const bx = 410 + (done ? 46 : 0);
    face("#9fa48b", [bx - 83, 401, bx - 44, 382, bx + 67, 390, bx + 15, 411]);
    if (n === 1 && p > 0) turtle(bx, 395, 1.11);
    else rabbit(bx, 394 - 9 * Math.sin(progress * Math.PI), 1.04);
    if (n === 5) {
      crane(588, 127, 0.65);
      crane(520, 78, 0.43);
    }
    pine(120, 484, 0.97);
    pine(90, 493, 0.57);
    pine(794, 461, 0.74);
    crease([130, 496, 171, 483, 220, 505], "#8c9b82", true);
    crease([690, 485, 740, 464, 787, 479], "#8c9b82", true);
  }
  let frame = 0,
    previous = null;
  function draw(n, p, done = false, animate = false) {
    previous = [n, p, done];
    cancelAnimationFrame(frame);
    const w = canvas.clientWidth || 900,
      factor = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * factor);
    canvas.height = Math.round((w * factor * 2) / 3);
    const start = performance.now();
    function render(time) {
      const t =
        animate && !matchMedia("(prefers-reduced-motion: reduce)").matches
          ? Math.min(1, (time - start) / 280)
          : 1;
      ctx.setTransform(canvas.width / 900, 0, 0, canvas.height / 600, 0, 0);
      wallpaper(n);
      room(n, p, done, t);
      if (t < 1) frame = requestAnimationFrame(render);
    }
    render(start);
  }
  window.addEventListener("resize", () => {
    if (previous) draw(...previous);
  });
  return { draw };
})();
