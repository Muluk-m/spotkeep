const db = new Promise((resolve, reject) => {
  const req = indexedDB.open("spotkeep", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("library");
  req.onerror = () => reject(req.error);
  req.onsuccess = () => resolve(req.result);
});
export async function load() {
  const base = await db;
  return new Promise((resolve, reject) => {
    const req = base
      .transaction("library")
      .objectStore("library")
      .get("current");
    req.onsuccess = () => resolve(req.result || { rev: 0, photos: [] });
    req.onerror = () => reject(req.error);
  });
}
export async function save(photos, rev) {
  const base = await db;
  return new Promise((resolve, reject) => {
    const tx = base.transaction("library", "readwrite"),
      store = tx.objectStore("library"),
      read = store.get("current");
    tx.onabort = () =>
      reject(tx.error || Error("另一窗口已更新，请刷新后重试"));
    tx.oncomplete = () => resolve(rev + 1);
    read.onsuccess = () => {
      if ((read.result?.rev || 0) !== rev) {
        tx.abort();
        return;
      }
      store.put({ photos, rev: rev + 1 }, "current");
    };
  });
}
export function validate(value) {
  if (value?.format !== "spotkeep-1" || !Array.isArray(value.photos))
    throw Error("备份格式不正确");
  for (const p of value.photos) {
    if (
      !/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(p.src) ||
      !Array.isArray(p.items) ||
      !Number.isFinite(p.time) ||
      typeof p.place !== "string"
    )
      throw Error("照片数据无效");
    for (const r of p.items) {
      if (
        typeof r.name !== "string" ||
        !r.name.trim() ||
        typeof r.alias !== "string" ||
        typeof r.on !== "boolean" ||
        !Array.isArray(r.box) ||
        r.box.length !== 4 ||
        !r.box.every((x) => Number.isFinite(x) && x >= 0 && x <= 1)
      )
        throw Error("标注数据无效");
      const [x, y, w, h] = r.box;
      if (!w || !h || x + w > 1.00001 || y + h > 1.00001)
        throw Error("标注越界");
    }
  }
  return value.photos;
}
