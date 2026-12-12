"use strict";

const stops = [
  {
    name: "员工专用",
    shape: "rabbit",
    hint: "舱门只认员工编号。扫描书桌下的蓝兔，寻找与门禁 07 相同的数字。",
    bands: [18, 42, 86],
    signals: ["桌角 · 04", "蓝兔 · 07", "门轴 · 12"],
    answer: 1,
    action: "复制员工编号",
    success: "门禁 07 已匹配，蓝兔形态接管轿厢。",
    form: "蓝兔",
    vector: "东行 2 格",
  },
  {
    name: "限速通道",
    shape: "turtle",
    hint: "测速门会切断快于 3 m/s 的信号。找到能稳稳穿过闸门的形态。",
    bands: [12, 31, 58],
    signals: ["乌龟 · 2 m/s", "蓝兔 · 8 m/s", "飞轮 · 12 m/s"],
    answer: 0,
    action: "切换形态过闸",
    success: "乌龟以 2 m/s 通过测速门，供电稳定。",
    form: "乌龟",
    vector: "下行 1 格",
  },
  {
    name: "进水轿厢",
    shape: "water",
    hint: "水面淹没了地板开关。找出负重力信号，让轿厢翻转。",
    bands: [24, 47, 72],
    signals: ["水泵 · +2 g", "地板 · +1 g", "顶板 · −1 g"],
    answer: 2,
    action: "吸收重力数字",
    success: "蓝兔吞下 −1 g，水面退开，顶板开关露出。",
    form: "蓝兔",
    vector: "西行 1 格",
  },
  {
    name: "超重报警",
    shape: "weight",
    hint: "轿厢超载 40 kg。用蓝兔吃掉等重配重的数字，让载重表归零。",
    bands: [32, 64, 96],
    signals: ["小箱 · 10 kg", "配重 · 40 kg", "转轴 · 60 kg"],
    answer: 1,
    action: "吞下重量数字",
    success: "配重读数归零，升降机重新启动。",
    form: "蓝兔",
    vector: "上行 3 格",
  },
  {
    name: "坐标失联",
    shape: "route",
    hint: "从 (0, 0) 出发，向东和向上为正。根据井道航迹，锁定轿厢的最终坐标。",
    bands: [20, 50, 80],
    signals: ["坐标 · (2, 1)", "坐标 · (1, −2)", "坐标 · (1, 2)"],
    answer: 2,
    action: "发送回程坐标",
    success: "坐标 (1, 2) 已确认，书房的回波正在靠近。",
    form: "蓝兔",
    vector: "回到书房",
  },
];
const $ = (id) => document.getElementById(id);
const dom = {
  name: $("station-name"),
  num: $("station-num"),
  brief: $("brief"),
  channels: $("channels"),
  response: $("response"),
  act: $("act"),
  sound: $("sound"),
};
let index = 0,
  mode = "idle",
  selected = 0,
  form = "人类",
  soundOn = false,
  audio;
function tone(frequency, duration = 0.16) {
  if (!soundOn || !audio) return;
  const oscillator = audio.createOscillator(),
    gain = audio.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.055, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}
dom.sound.addEventListener("click", async () => {
  try {
    if (!soundOn) {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
    }
    soundOn = !soundOn;
    dom.sound.textContent = soundOn ? "关闭声音" : "开启声音";
    dom.sound.setAttribute("aria-pressed", String(soundOn));
    tone(550);
  } catch {
    dom.sound.textContent = "声音不可用";
    dom.sound.disabled = true;
  }
});
function route() {
  $("route").replaceChildren(
    ...stops.map((s, i) => {
      const li = document.createElement("li"),
        num = document.createElement("small");
      num.textContent = String(i + 1).padStart(2, "0");
      li.append(num, s.name);
      li.className =
        i < index || (i === index && ["cleared", "end"].includes(mode))
          ? "done"
          : i === index
            ? "current"
            : "";
      if (i === index && mode !== "end")
        li.setAttribute("aria-current", "step");
      return li;
    }),
  );
  const count = index + (["cleared", "end"].includes(mode) ? 1 : 0);
  $("record").textContent =
    "航迹记录 · " +
    (count
      ? stops
          .slice(0, count)
          .map((s) => s.vector)
          .join(" → ")
      : "起点 (0, 0)");
}
function paint(message) {
  const stop = stops[index];
  const end = mode === "end";
  dom.name.textContent = end ? "重返书房" : stop.name;
  dom.num.textContent = String(index + 1).padStart(2, "0");
  dom.brief.textContent = end
    ? "五次停靠全部完成。接收机重新捕捉到书桌下那只蓝兔的心跳。"
    : stop.hint;
  $("screen-id").textContent = "CH " + dom.num.textContent;
  $("resolution").textContent = stop.bands[0] + "–" + stop.bands[2] + " Hz";
  $("subject").textContent = end
    ? "回程信标 · 已锁定"
    : mode === "idle"
      ? "目标回波 · 待译码"
      : "锁定回波 · " + stop.signals[selected];
  $("form").textContent = "当前形态 · " + form;
  $("band-status").textContent = {
    idle: "待扫描",
    tune: "可调频",
    cleared: "已解锁",
    end: "已归航",
  }[mode];
  dom.channels.replaceChildren(
    ...stop.bands.map((hz, i) => {
      const btn = document.createElement("button");
      btn.className = "channel";
      btn.textContent = hz + " Hz";
      btn.disabled = mode !== "tune";
      btn.setAttribute(
        "aria-pressed",
        String(i === selected && mode !== "idle"),
      );
      btn.addEventListener("click", () => select(i));
      return btn;
    }),
  );
  dom.response.textContent =
    message ||
    {
      idle: "等待发射。扫描可分离本站的三组回波。",
      tune: stop.signals[selected],
      cleared: stop.success,
      end: "五组信号已归档，回程坐标 (1, 2)",
    }[mode];
  dom.act.textContent = {
    idle: "发射声呐",
    tune: stop.action,
    cleared: index === 4 ? "返回书房" : "驶往下一站",
    end: "重新入井",
  }[mode];
  route();
  window.paintScope?.(end ? "rabbit" : stop.shape, mode, selected, stop.bands);
}
function select(i, focus = true) {
  if (mode !== "tune") return;
  selected = i;
  tone(160 + stops[index].bands[i] * 3);
  paint();
  if (focus) dom.channels.children[i].focus({ preventScroll: true });
}
function act() {
  const stop = stops[index];
  if (mode === "idle") {
    mode = "tune";
    selected = 0;
    tone(820, 0.28);
    paint();
    return;
  }
  if (mode === "tune") {
    if (selected !== stop.answer) {
      tone(100, 0.22);
      paint(stop.signals[selected] + "，与本站条件不符。请切换频段。");
      return;
    }
    mode = "cleared";
    form = stop.form;
    tone(660, 0.3);
  } else if (mode === "cleared" && index < 4) {
    index++;
    selected = 0;
    mode = "idle";
  } else if (mode === "cleared") {
    mode = "end";
  } else {
    index = 0;
    mode = "idle";
    selected = 0;
    form = "人类";
  }
  paint();
}
dom.act.addEventListener("click", act);
document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
  if (["ArrowLeft", "ArrowRight"].includes(event.key) && mode === "tune") {
    event.preventDefault();
    select((selected + (event.key === "ArrowRight" ? 1 : 2)) % 3);
    return;
  }
  if (
    event.key === "Enter" &&
    (document.activeElement === document.body ||
      document.activeElement?.classList.contains("channel"))
  ) {
    event.preventDefault();
    act();
    dom.act.focus({ preventScroll: true });
  }
});
paint();
