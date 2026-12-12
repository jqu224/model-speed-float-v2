(() => {
  const byId = (id) => document.getElementById(id);
  const sites = ["员工专用", "限速", "进水", "超重", "定位"];
  const stops = [
    {
      title: "桌下的蓝兔",
      drawing: "书房 · 折纸轿厢",
      steps: [
        {
          text: "门上的读卡器没有反应。桌角露出一道虚线，试试从这里打开纸层。",
          choices: ["对折桌角", "合上舱门", "压平画框"],
          key: 0,
          ok: "桌面沿虚线打开，露出了蓝兔的纸脚印。",
          spots: [
            [32, 55],
            [60, 40],
            [28, 34],
          ],
        },
        {
          text: "蓝兔的耳朵藏着员工编号 07。顺着耳尖的折痕，把号码拓到门卡上。",
          choices: ["收起桌脚", "展开兔耳", "折回画角"],
          key: 1,
          ok: "07 已印上门卡。电梯朝东移动一格。",
          spots: [
            [35, 61],
            [50, 43],
            [29, 35],
          ],
        },
      ],
    },
    {
      title: "慢行折线",
      drawing: "测速带 · 山谷折线",
      steps: [
        {
          text: "测速带只放行速度 1 的乘客。蓝兔跑得太快，找找有低矮甲壳的折法。",
          choices: ["抬起兔耳", "折出鹤翼", "折成纸龟"],
          key: 2,
          ok: "龟壳压低了重心，速度从 3 降到 1。",
          spots: [
            [50, 42],
            [17, 17],
            [34, 55],
          ],
        },
        {
          text: "纸龟停在测速带前。沿地上的窄带压出一条缓坡，让它匀速穿过。",
          choices: ["折出缓坡", "弹开门板", "弹跳过线"],
          key: 0,
          ok: "纸龟安全通过。电梯先向北，再向上各移一格。",
          spots: [
            [48, 64],
            [60, 40],
            [43, 68],
          ],
        },
      ],
    },
    {
      title: "水面的纸鹤",
      drawing: "积水轿厢 · 漂浮纸页",
      steps: [
        {
          text: "水淹过了按钮。取下标着 9 的重力纸签，让浮在水上的纸鹤托起蓝兔。",
          choices: ["折住排水口", "吃掉重力 9", "压入水底"],
          key: 1,
          ok: "重力纸签消失，纸鹤浮了上来。",
          spots: [
            [65, 62],
            [40, 56],
            [51, 72],
          ],
        },
        {
          text: "纸鹤的翅尖朝上，旧按钮沉在水底。沿鹤翼的中轴翻折水面。",
          choices: ["收起鹤尾", "折下门卡", "翻折水面"],
          key: 2,
          ok: "轿厢倒转，顶面按钮露出水面。电梯向东、向北各移一格。",
          spots: [
            [35, 56],
            [71, 40],
            [48, 68],
          ],
        },
      ],
    },
    {
      title: "过重的纸箱",
      drawing: "称重台 · 折纸配重",
      steps: [
        {
          text: "纸箱的箱耳压着一张称重签。沿封口线展开箱盖，让蓝兔读到里面的数字。",
          choices: ["展开箱盖", "收拢兔耳", "折回门卡"],
          key: 0,
          ok: "箱中纸鹤衔着 40 kg 重量签。",
          spots: [
            [38, 49],
            [50, 42],
            [71, 40],
          ],
        },
        {
          text: "限重 20 kg，蓝兔和纸箱一起重 52 kg。吃掉哪张纸签才能放行？",
          choices: ["门卡 07", "速度 1", "重量 40"],
          key: 2,
          ok: "重量降到 12 kg。电梯向上移动一格。",
          spots: [
            [71, 40],
            [48, 66],
            [37, 45],
          ],
        },
      ],
    },
    {
      title: "归途的坐标",
      drawing: "导航纸页 · 路线复原",
      steps: [
        {
          text: "从 (0, 0, 0) 出发，折痕依次记着东、北上、东北、上。按东、北、上的顺序，选出终点坐标。",
          choices: ["(2, 1, 2)", "(2, 2, 2)", "(1, 2, 2)"],
          key: 1,
          ok: "三道坐标折痕完全重合。把最后一只纸鹤放回书房。",
          spots: [
            [37, 58],
            [52, 63],
            [65, 58],
          ],
        },
      ],
    },
  ];
  const wrong = [
    "这条折痕通向另一处，纸张已摊平，可以换个位置。",
    "折到一半就卡住了。看看面板上需要的数字和折痕。",
    "纸页没有扣合。沿线索再选一次。",
  ];
  const frame = document.querySelector(".frame");
  let station = 0,
    step = 0,
    solved = false,
    ending = false;
  const checkpoints = [
    "起点 (0, 0, 0)",
    "上一段行程：东",
    "上一段行程：北、上",
    "上一段行程：东、北",
    "上一段行程：上",
  ];
  function controls(labels, spots) {
    const actions = byId("actions");
    actions.replaceChildren();
    frame.querySelectorAll(".point").forEach((el) => el.remove());
    labels.forEach((label, i) => {
      const b = document.createElement("button");
      b.type = "button";
      const k = document.createElement("kbd");
      k.textContent = i + 1;
      k.setAttribute("aria-hidden", "true");
      const txt = document.createElement("span");
      txt.textContent = label;
      const arr = document.createElement("span");
      arr.className = "arrow";
      arr.textContent = "↗";
      arr.setAttribute("aria-hidden", "true");
      b.append(k, txt, arr);
      b.addEventListener("click", () => choose(i));
      actions.append(b);
      if (!spots) return;
      const point = document.createElement("button");
      point.type = "button";
      point.className = "point";
      point.textContent = i + 1;
      point.setAttribute("aria-label", label);
      point.title = label;
      point.style.left = spots[i][0] + "%";
      point.style.top = spots[i][1] + "%";
      point.addEventListener("click", () => choose(i));
      frame.append(point);
    });
  }
  function render(feedback = "", animate = false) {
    const s = stops[station],
      task = s.steps[step];
    byId("number").textContent = ending
      ? "行程完成"
      : "第 " + (station + 1) + " / 5 站";
    byId("fold-count").textContent = ending
      ? "5 / 5 站"
      : solved
        ? "折痕已合上"
        : "第 " + (step + 1) + " / " + s.steps.length + " 折";
    byId("title").textContent = ending ? "纸鹤回家了" : s.title;
    byId("puzzle").textContent = ending
      ? "蓝兔把五站的路线折进了纸鹤。展开它，可以从书房再走一遍。"
      : solved
        ? task.ok
        : task.text;
    byId("plate").textContent = ending ? "书房 · 纸鹤归巢" : s.drawing;
    byId("route").textContent = ending
      ? "终点 (2, 2, 2)"
      : checkpoints[station];
    byId("scene").setAttribute(
      "aria-label",
      ending
        ? "纸鹤飞回书房"
        : s.drawing + "。" + (solved ? task.ok : task.text),
    );
    byId("feedback").textContent = feedback;
    const list = byId("stops");
    list.replaceChildren();
    sites.forEach((name, i) => {
      const li = document.createElement("li");
      const marker = document.createElement("i");
      marker.setAttribute("aria-hidden", "true");
      li.append(marker, name);
      if (i === station && !ending) li.setAttribute("aria-current", "step");
      if (i < station || ending || (i === station && solved))
        li.className = "done";
      list.append(li);
    });
    if (ending) controls(["重新展开纸页"]);
    else if (solved) controls([station === 4 ? "送纸鹤回家" : "前往下一站"]);
    else controls(task.choices, task.spots);
    paperScene.draw(
      ending ? 5 : station,
      solved ? step + 1 : step,
      solved || ending,
      animate,
    );
  }
  function choose(i) {
    const hadFocus = document.activeElement?.tagName === "BUTTON";
    if (ending) {
      if (i !== 0) return;
      station = 0;
      step = 0;
      ending = false;
      solved = false;
      render();
    } else if (solved) {
      if (i !== 0) return;
      if (station === 4) ending = true;
      else {
        station++;
        step = 0;
      }
      solved = false;
      render("", true);
    } else {
      const s = stops[station],
        task = s.steps[step];
      if (i !== task.key) {
        byId("feedback").textContent = wrong[i];
        return;
      }
      if (step + 1 < s.steps.length) {
        step++;
        render(task.ok, true);
      } else {
        solved = true;
        render("", true);
      }
    }
    if (hadFocus)
      byId("actions").querySelector("button").focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (event) => {
    if (
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.repeat ||
      !["1", "2", "3"].includes(event.key)
    )
      return;
    const index = Number(event.key) - 1;
    if (index < byId("actions").children.length) {
      event.preventDefault();
      choose(index);
    }
  });
  render();
})();
