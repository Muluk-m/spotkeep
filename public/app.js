import { load, save, validate } from "./store.js";
import { queryPlan, relevance } from "./search.js";
import { detect } from "./detector.js";
const $ = (id) => document.getElementById(id);
const make = (tag, text) => {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  return e;
};
let photos = [],
  rev = 0,
  draft = [],
  index = 0,
  busy = false,
  drawing = false,
  start,
  notice;
function message(text) {
  clearTimeout(notice);
  $("status").textContent = text;
  $("status").hidden = false;
  if (!busy) notice = setTimeout(() => ($("status").hidden = true), 4800);
}
function mark(el, [x, y, w, h]) {
  el.hidden = false;
  Object.assign(el.style, {
    left: x * 100 + "%",
    top: y * 100 + "%",
    width: w * 100 + "%",
    height: h * 100 + "%",
  });
}
function search() {
  const query = $("query").value.trim(),
    out = $("matches"),
    plan = queryPlan(query);
  out.replaceChildren();
  const pool = photos.flatMap((p) =>
    p.items.filter((i) => i.on).map((i) => ({ p, i })),
  );
  $("intro").hidden = !!query || pool.length > 0;
  if (!query) {
    for (const n of [...new Set(pool.map((r) => r.i.name))].slice(0, 7)) {
      const button = make("button", n);
      button.onclick = () => {
        $("query").value = n;
        search();
      };
      out.append(button);
    }
    return;
  }
  const results = pool
    .map((r) => ({
      ...r,
      score: Math.max(relevance(plan, r.i), r.p.place.includes(query) ? 30 : 0),
    }))
    .filter((r) => r.score)
    .sort((a, b) => b.score - a.score || b.p.time - a.p.time);
  if (!results.length)
    out.append(make("p", "没有匹配的记录，试试其他叫法或位置。"));
  let shown = 0;
  function more() {
    for (const { p, i } of results.slice(shown, shown + 6)) {
      const card = make("article"),
        frame = make("div"),
        layer = make("section"),
        img = make("img"),
        box = make("div");
      card.className = "result";
      box.className = "box";
      img.src = p.src;
      img.alt = i.name;
      img.loading = "lazy";
      mark(box, i.box);
      let zoom = false;
      frame.onclick = () => {
        zoom = !zoom;
        const [x, y, w, h] = i.box,
          k = zoom ? Math.max(1, Math.min(4, 0.88 / Math.max(w, h))) : 1;
        const offset = (v) => Math.max(1 - k, Math.min(0, 0.5 - v * k)) * 100;
        layer.style.transform =
          "translate(" +
          offset(x + w / 2) +
          "%," +
          offset(y + h / 2) +
          "%) scale(" +
          k +
          ")";
        box.style.borderWidth = 3 / k + "px";
        frame.style.cursor = zoom ? "zoom-out" : "zoom-in";
      };
      layer.append(img, box);
      frame.append(layer);
      card.append(
        make("b", i.name),
        make(
          "p",
          [
            p.place,
            p.demo ? "示例" : "录入于 " + new Date(p.time).toLocaleDateString(),
          ]
            .filter(Boolean)
            .join(" · "),
        ),
        frame,
      );
      out.append(card);
    }
    shown += 6;
    if (shown < results.length) {
      let b = make("button", "更多结果");
      b.onclick = () => {
        b.remove();
        more();
      };
      out.append(b);
    }
  }
  more();
}
let undo = [],
  unselected = false;
function snapshot() {
  undo.push({ index, states: draft[index].items.map((i) => [i, i.on]) });
  if (undo.length > 40) undo.shift();
}
$("undo").onclick = () => {
  const last = undo.pop();
  if (!last) return;
  last.states.forEach(([i, on]) => (i.on = on));
  index = last.index;
  render();
};
$("filter").onclick = () => {
  unselected = !unselected;
  list();
};
function review(records, at = 0) {
  undo = [];
  draft = records;
  index = at;
  $("review").showModal();
  render();
}
function focusItem(item) {
  mark($("rect"), item.box);
  $("tip").textContent = item.name + (item.score ? " · 模型建议，请核对" : "");
}
function thumb(item) {
  const c = make("canvas"),
    g = c.getContext("2d"),
    img = $("photo");
  c.width = c.height = 136;
  const [x, y, w, h] = item.box,
    [W, H] = [img.naturalWidth, img.naturalHeight];
  const side = Math.max(w * W, h * H) * 1.25,
    scale = 136 / side;
  const left = (x + w / 2) * W - side / 2,
    top = (y + h / 2) * H - side / 2;
  g.drawImage(img, left, top, side, side, 0, 0, 136, 136);
  g.strokeStyle = "#ff254b";
  g.lineWidth = 4;
  g.strokeRect(
    (x * W - left) * scale,
    (y * H - top) * scale,
    w * W * scale,
    h * H * scale,
  );
  return c;
}
function totals() {
  $("commit").textContent =
    "保存 " +
    draft.reduce((n, p) => n + p.items.filter((i) => i.on).length, 0) +
    " 项";
  const items = draft[index]?.items || [];
  $("all").disabled = !items.length;
  $("undo").disabled = !undo.length;
  $("count").textContent =
    "本图已选 " + items.filter((i) => i.on).length + " / " + items.length;
  $("all").textContent = items.every((i) => i.on) ? "取消全选" : "全选本图";
}
function list() {
  const p = draft[index],
    out = $("list");
  out.replaceChildren();
  $("filter").textContent = unselected ? "查看全部" : "仅看未选";
  p.items.forEach((item) => {
    if (unselected && item.on) return;
    const line = make("div"),
      check = make("input"),
      pic = make("button"),
      fields = make("div");
    line.className = "entry";
    check.type = "checkbox";
    check.checked = item.on;
    check.ariaLabel = "保留" + item.name;
    check.onchange = () => {
      snapshot();
      item.on = check.checked;
      if (unselected) list();
      totals();
    };
    pic.ariaLabel = "查看位置 " + item.name;
    pic.append(thumb(item));
    pic.onclick = () => {
      focusItem(item);
      $("stage").scrollIntoView({ block: "center" });
    };
    for (const key of ["name", "alias"]) {
      const f = make("input");
      f.value = item[key];
      f.maxLength = 100;
      f.placeholder =
        key === "name" ? "给物品起名" : "别名（可选，用逗号分开）";
      f.ariaLabel = f.placeholder;
      f.oninput = () => {
        if (key === "name" && item.score) {
          item.alias = "";
          fields.lastChild.value = "";
        }
        item[key] = f.value;
        if (!item.on) {
          item.on = true;
          check.checked = true;
          totals();
        }
        item.score = null;
        if (key === "name") check.ariaLabel = "保留" + f.value;
      };
      f.onfocus = () => focusItem(item);
      fields.append(f);
    }
    line.append(check, pic, fields);
    out.append(line);
  });
  totals();
}
function render() {
  unselected = false;
  const p = draft[index],
    img = $("photo");
  $("body").scrollTop = 0;
  $("page").textContent = p ? index + 1 + " / " + draft.length : "还没有照片";
  $("previous").disabled = index <= 0;
  $("next").disabled = index >= draft.length - 1;
  for (const id of ["stage", "place", "draw", "all", "remove", "controls"])
    $(id).hidden = !p;
  $("rect").hidden = true;
  drawing = false;
  start = null;
  $("stage").classList.remove("drawing");
  $("draw").textContent = "＋ 框选物品";
  $("list").replaceChildren();
  totals();
  if (!p) {
    $("tip").textContent = "可导入备份，或返回首页添加照片。";
    img.removeAttribute("src");
    return;
  }
  $("place").value = p.place;
  $("tip").textContent =
    p.message ||
    (p.items.some((i) => i.score && !i.on)
      ? "模型建议可能有误，请勾选要记住的物品。"
      : "") ||
    (p.items.length
      ? "点缩略图看位置，取消勾选即可从搜索中隐藏。"
      : "暂未识别到物品，请手动框选。");
  img.onload = () => {
    if (draft[index] === p) list();
  };
  img.src = p.src;
}
$("place").oninput = (e) => (draft[index].place = e.target.value);
$("all").onclick = () => {
  const items = draft[index].items,
    value = !items.every((i) => i.on);
  snapshot();
  items.forEach((i) => (i.on = value));
  unselected = false;
  list();
};
$("remove").onclick = () => {
  if (confirm("移除本张照片和标注？保存后生效。")) {
    undo = [];
    draft.splice(index, 1);
    index = Math.max(0, index - 1);
    render();
  }
};
$("previous").onclick = () => {
  index--;
  render();
};
$("next").onclick = () => {
  index++;
  render();
};
$("draw").onclick = () => {
  drawing = !drawing;
  $("draw").textContent = drawing ? "取消框选" : "＋ 框选物品";
  $("stage").classList.toggle("drawing", drawing);
  $("rect").hidden = true;
  $("tip").textContent = drawing
    ? "在图上拖动，框住一件物品。"
    : "点击缩略图核对位置。";
};
const stage = $("stage");
function point(e) {
  const b = stage.getBoundingClientRect(),
    clamp = (n) => Math.max(0, Math.min(1, n));
  return [
    clamp((e.clientX - b.left) / b.width),
    clamp((e.clientY - b.top) / b.height),
  ];
}
function selection(e) {
  const [x, y] = point(e);
  return [
    Math.min(x, start[0]),
    Math.min(y, start[1]),
    Math.abs(x - start[0]),
    Math.abs(y - start[1]),
  ];
}
stage.onpointerdown = (e) => {
  if (drawing && e.isPrimary) {
    stage.setPointerCapture(e.pointerId);
    start = point(e);
  }
};
stage.onpointermove = (e) => {
  if (start && e.isPrimary) mark($("rect"), selection(e));
};
stage.onpointercancel = () => {
  start = null;
};
stage.onpointerup = (e) => {
  if (!start || !e.isPrimary) return;
  const box = selection(e);
  start = null;
  if (Math.min(...box.slice(2)) < 0.012) {
    $("rect").hidden = true;
    return;
  }
  $("draw").click();
  unselected = false;
  draft[index].items.unshift({ box, name: "", alias: "", on: true });
  list();
  $("list").querySelector(".entry div input").focus();
};
$("commit").onclick = async () => {
  if (busy) return;
  for (const [j, p] of draft.entries()) {
    p.items = p.items.filter((i) => i.on || i.name.trim());
    if (p.items.some((i) => !i.name.trim())) {
      index = j;
      render();
      $("tip").textContent = "请为勾选的物品填入名称。";
      return;
    }
  }
  busy = true;
  $("commit").disabled = true;
  try {
    if (
      draft.some((p) => !p.items.length) &&
      !confirm("未标注的照片不会保存，继续吗？")
    )
      return;
    const next = draft.filter((p) => p.items.length);
    validate({ format: "spotkeep-1", photos: next });
    rev = await save(next, rev);
    photos = next;
    $("review").close();
    $("query").value = "";
    search();
  } catch (e) {
    alert("保存失败，原记录未更改。" + e.message);
  } finally {
    busy = false;
    $("commit").disabled = false;
  }
};
$("exit").onclick = () => {
  if (!busy && (!changed() || confirm("放弃未保存的修改？")))
    $("review").close();
};
function changed() {
  return (
    draft.length !== photos.length ||
    draft.some(
      (p, i) =>
        p.src !== photos[i].src ||
        p.place !== photos[i].place ||
        JSON.stringify(p.items) !== JSON.stringify(photos[i].items),
    )
  );
}
$("review").oncancel = (e) => {
  if (busy || (changed() && !confirm("放弃未保存的修改？"))) e.preventDefault();
};
$("library").onclick = () => {
  if (!busy) review(structuredClone(photos));
};
$("query").oninput = search;
$("add").onclick = $("start").onclick = () => {
  if (!busy) $("files").click();
};
$("files").onchange = async (e) => {
  const files = Array.from(e.target.files);
  e.target.value = "";
  if (!files.length) return;
  busy = true;
  const fresh = [];
  let skipped = 0;
  try {
    for (const file of files) {
      message(
        "本机识别中 · " + (fresh.length + skipped + 1) + " / " + files.length,
      );
      try {
        const bitmap = await createImageBitmap(file),
          c = make("canvas"),
          ratio = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height));
        c.width = Math.max(1, Math.round(bitmap.width * ratio));
        c.height = Math.max(1, Math.round(bitmap.height * ratio));
        c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
        bitmap.close();
        const p = {
          src: c.toDataURL("image/jpeg", 0.9),
          time: Date.now(),
          place: "",
          items: [],
        };
        if ([...photos, ...fresh].some((old) => old.src === p.src)) {
          skipped++;
          continue;
        }
        try {
          p.items = await detect(c);
        } catch (err) {
          console.warn("模型不可用", err);
          p.message = "本机识别未能启动，请手动框选。";
        }
        fresh.push(p);
      } catch {
        skipped++;
      }
    }
  } finally {
    busy = false;
    $("status").hidden = true;
  }
  if (skipped) alert("跳过 " + skipped + " 张重复或无法读取的照片。");
  if (fresh.length) review([...fresh, ...structuredClone(photos)]);
};
$("backup").onclick = () => {
  const a = make("a");
  a.download = "spotkeep.backup.json";
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ format: "spotkeep-1", photos })], {
      type: "application/json",
    }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$("restore").onclick = () => $("json").click();
$("json").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const incoming = validate(JSON.parse(await file.text()));
    const fresh = incoming.filter(
      (p) => !draft.some((old) => old.src === p.src),
    );
    if (!fresh.length) {
      alert("备份中没有新照片");
      return;
    }
    undo = [];
    draft.unshift(...fresh);
    index = 0;
    render();
  } catch {
    alert("无法读取备份，请选择 Spotkeep 导出的 JSON 文件。");
  }
};
$("try").onclick = () => {
  if (busy) return;
  const c = make("canvas"),
    g = c.getContext("2d");
  c.width = 800;
  c.height = 530;
  g.fillStyle = "#e9d9c2";
  g.fillRect(0, 0, 800, 530);
  g.fillStyle = "#b88c67";
  g.fillRect(45, 90, 710, 365);
  g.fillStyle = "#fff3dc";
  g.fillRect(61, 106, 678, 333);
  g.fillStyle = "#7892de";
  g.beginPath();
  g.roundRect(140, 190, 150, 160, 22);
  g.fill();
  g.fillStyle = "#24314a";
  g.beginPath();
  g.arc(215, 255, 34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f28b80";
  g.fillRect(447, 242, 176, 90);
  g.fillStyle = "#f6f6f6";
  g.fillRect(447, 242, 65, 90);
  const p = {
    demo: true,
    src: c.toDataURL("image/jpeg"),
    time: Date.now(),
    place: "书桌 · 第一层",
    items: [
      { name: "蓝色转笔刀", alias: "", on: true, box: [0.17, 0.35, 0.2, 0.32] },
      { name: "橡皮擦", alias: "", on: true, box: [0.55, 0.44, 0.24, 0.2] },
    ],
  };
  const j = photos.findIndex((a) => a.demo);
  review(
    j < 0 ? [p, ...structuredClone(photos)] : structuredClone(photos),
    Math.max(j, 0),
  );
};
try {
  ({ photos, rev } = await load());
  search();
} catch {
  message("无法访问本地存储，请检查浏览器设置。");
}
