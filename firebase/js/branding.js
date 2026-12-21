import {
  doc,
  getDoc,
  getDocs,
  setDoc,
  runTransaction,
  collection,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.0.0/firebase-firestore.js";

const registry = {
  classic: ["الكلاسيكي", "#b38f4f", "#fcfcfc", 22],
  coffee: ["Coffee House", "#875432", "#faf5ec", 14],
  luxury: ["Luxury", "#ab782c", "#f9f7f1", 2],
  dessert: ["Dessert", "#bc476a", "#fff1f4", 28],
  fast: ["Fast Food", "#be3612", "#fff4da", 10],
  minimal: ["Minimal", "#283b32", "#ffffff", 0],
  juice: ["Juice Bar", "#26824e", "#effaf2", 25],
};
const ref = (db, id, key) => doc(db, "tenants", id, "branding", key);
function defaults(templateId) {
  const [, primary, background, radius] = registry[templateId];
  return { templateId, version: 1, primary, background, radius };
}
function resolve(d) {
  if (!d || !Object.hasOwn(registry, d.templateId) || d.version !== 1)
    return null;
  const b = defaults(d.templateId);
  if (d.base) {
    b.base = d.base;
    b.baseVersion = d.baseVersion;
  }
  for (const k of ["primary", "background"])
    if (/^#[a-f0-9]{6}$/i.test(d[k])) b[k] = d[k];
  if (Number.isInteger(d.radius) && d.radius >= 0 && d.radius <= 36)
    b.radius = d.radius;
  return b;
}
export async function applyBrand(db, id) {
  try {
    let b = resolve((await getDoc(ref(db, id, "published"))).data());
    if (
      window.parent !== window &&
      new URLSearchParams(location.search).has("preview")
    ) {
      window.addEventListener("message", (e) => {
        if (
          e.origin === location.origin &&
          e.source === parent &&
          resolve(e.data)
        )
          paint(resolve(e.data));
      });
      parent.postMessage("ready", location.origin);
    }
    if (b) paint(b);
  } catch (e) {
    console.warn("Default menu", e);
  }
}
function paint(b) {
  let style =
    document.getElementById("identity") || document.createElement("style");
  style.id = "identity";
  document.head.append(style);
  style.textContent =
    `html:not([data-theme=dark]){--bg-soft:${b.background};--gold:${b.primary};--dark-gold:${b.primary}} .product-card{border-radius:${b.radius}px}` +
    {
      classic: "",
      coffee:
        ".product-img{border-radius:50%}.product-card{flex-direction:row-reverse}.category-title{border-bottom:1px solid var(--gold)}",
      luxury:
        ".category-title{text-align:center}.product-card{flex-direction:column;text-align:center;padding:0 0 20px;overflow:hidden}.product-img{width:100%;height:220px;margin:0 0 16px}",
      dessert:
        ".category-section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.category-title{grid-column:1/-1}.product-card{flex-direction:column;text-align:center}.product-img{width:100%;height:138px;margin:0}",
      fast: ".product-card{border-inline-start:6px solid var(--gold)}.product-img{width:36%;height:120px}",
      minimal:
        ".product-card{box-shadow:none;border-bottom:1px solid #8885}.product-img{width:54px;height:54px}",
      juice:
        ".product-card:nth-child(odd){flex-direction:row-reverse}.product-img{border-radius:50%;width:114px;height:114px}",
    }[b.templateId];
}
export async function mountBrand(container, db, id, owner) {
  const { getAuth } =
    await import("https://www.gstatic.com/firebasejs/10.0.0/firebase-auth.js");
  const root = document.createElement("details");
  root.className = "lc-section-block";
  container.prepend(root);
  root.innerHTML = `<summary style="cursor:pointer;font-weight:bold">تصميم المنيو ومعاينة الهوية</summary><section></section>`;
  if (owner) {
    const feature = document.createElement("label");
    feature.innerHTML =
      '<input type="checkbox" disabled> تفعيل الطلبات الإلكترونية';
    root.after(feature);
    const toggle = feature.firstChild,
      flags = doc(db, "tenants", id, "settings", "features");
    getDoc(flags)
      .then((f) => {
        toggle.checked = !f.exists() || f.data().onlineOrders;
        toggle.disabled = false;
      })
      .catch(() => feature.append(" — تعذر التحميل"));
    toggle.onchange = async () => {
      toggle.disabled = true;
      try {
        await setDoc(flags, { onlineOrders: toggle.checked });
      } catch {
        toggle.checked = !toggle.checked;
        alert("تعذر حفظ الميزة");
      } finally {
        toggle.disabled = false;
      }
    };
  }
  root.ontoggle = async () => {
    if (!root.open || root.dataset.loaded) return;
    const el = root.querySelector("section");
    el.textContent = "جاري التحميل...";
    try {
      const read = async (k) => resolve((await getDoc(ref(db, id, k))).data());
      const live = (await read("published")) || defaults("classic");
      let b = (await read("draft")) || live;
      if (
        !owner &&
        (b.templateId !== live.templateId ||
          b.base !== live.base ||
          b.baseVersion !== live.baseVersion)
      )
        b = live;
      el.innerHTML = `<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin:20px 0"><select aria-label="القالب" ${owner ? "" : "disabled"}>${Object.entries(
        registry,
      )
        .map(([id, [name]]) => `<option value="${id}">${name}</option>`)
        .join(
          "",
        )}</select><label>اللون <input type=color></label><label>الخلفية <input type=color></label><label>استدارة <input type=range min=0 max=36></label><button class="lc-btn">حفظ المسودة</button><button class="lc-btn">نشر</button>${owner ? '<button class="lc-btn">التراجع عن النشر</button>' : ""}<button class="reset">الإعدادات الافتراضية</button><select aria-label="عرض المعاينة"><option value="375">هاتف</option><option value="768">لوحي</option><option value="1200">كمبيوتر</option></select><output></output></div><iframe title="معاينة" sandbox="allow-scripts allow-same-origin" style="display:block;margin:auto;max-width:100%;height:540px;border:1px solid #ddd"></iframe>`;
      const [sel, size] = el.querySelectorAll("select"),
        [p, bg, r] = el.querySelectorAll("input"),
        frame = el.querySelector("iframe"),
        out = el.querySelector("output");
      const preview = () => {
        frame.width = size.value;
        frame.contentWindow.postMessage(b, location.origin);
      };
      function fill() {
        sel.value = b.templateId;
        p.value = b.primary;
        bg.value = b.background;
        r.value = b.radius;
        preview();
      }
      el.oninput = (e) => {
        if (
          e.target !== sel &&
          e.target !== p &&
          e.target !== bg &&
          e.target !== r &&
          e.target !== size
        )
          return;
        b =
          e.target === sel
            ? defaults(sel.value)
            : {
                ...b,
                primary: p.value,
                background: bg.value,
                radius: +r.value,
              };
        fill();
      };
      el.querySelector(".reset").onclick = () => {
        b = { ...b, ...defaults(sel.value) };
        fill();
      };
      if (owner)
        library(
          db,
          el,
          () => b,
          (value) => {
            b = value;
            fill();
          },
        );
      fill();
      frame.onload = preview;
      window.addEventListener("message", function ready(e) {
        if (!root.isConnected) {
          window.removeEventListener("message", ready);
          return;
        }
        if (
          e.origin === location.origin &&
          e.source === frame.contentWindow &&
          e.data === "ready"
        )
          preview();
      });
      frame.src = "/r/" + encodeURIComponent(id) + "?preview";
      root.dataset.loaded = "1";
      el.querySelectorAll(".lc-btn").forEach(
        (button, i) =>
          (button.onclick = async () => {
            button.disabled = true;
            try {
              const target = i === 2 ? await read("previous") : b;
              if (!target) throw Error();
              const key = i ? "published" : "draft";
              await runTransaction(db, async (tx) => {
                const dest = ref(db, id, key);
                const old = (await tx.get(dest)).data() || null;
                if (i && (owner || old))
                  tx.set(ref(db, id, "previous"), old || defaults("classic"));
                tx.set(dest, target);
                if (i) tx.delete(ref(db, id, "draft"));
                tx.set(doc(collection(db, "tenants", id, "designLog")), {
                  uid: getAuth().currentUser.uid,
                  at: serverTimestamp(),
                  key,
                  old,
                  target,
                });
              });
              b = target;
              fill();
              out.textContent = i ? "تم النشر" : "تم حفظ المسودة";
            } catch {
              out.textContent =
                "تعذر الحفظ، تحقق من الصلاحية أو الإصدار السابق";
            } finally {
              button.disabled = false;
            }
          }),
      );
    } catch {
      el.textContent = "تعذر تحميل التصميم";
    }
  };
}

async function library(db, el, current, apply) {
  const bar = document.createElement("div");
  bar.style = "display:flex;flex-wrap:wrap;gap:10px;padding:12px 0";
  bar.innerHTML = `<strong>مكتبة قوالب المنصة</strong><select aria-label="قوالب المنصة"></select><input placeholder="اسم القالب" maxlength="60"><button>تطبيق</button><button>حفظ كقالب جديد</button><button>إصدار جديد</button><button>إيقاف / تفعيل</button><output></output>`;
  el.prepend(bar);
  const select = bar.querySelector("select"),
    input = bar.querySelector("input"),
    out = bar.querySelector("output"),
    buttons = bar.querySelectorAll("button");
  const list = collection(db, "templates");
  let entries = [];
  async function load(key) {
    entries = (await getDocs(list)).docs.map((row) => ({
      id: row.id,
      ...row.data(),
    }));
    select.replaceChildren(
      ...entries.map(
        (x) =>
          new Option(
            `${x.name} · v${x.design.baseVersion}${x.active ? "" : " (متوقف)"}`,
            x.id,
          ),
      ),
    );
    if (key) select.value = key;
    select.onchange();
  }
  select.onchange = () => {
    const x = entries[select.selectedIndex];
    input.value = x?.name || "";
    buttons[0].disabled = !x?.active;
    buttons[2].disabled = buttons[3].disabled = !x;
  };
  buttons.forEach(
    (btn, i) =>
      (btn.onclick = async () => {
        const x = entries[select.selectedIndex];
        if (!i) {
          if (x?.active) apply({ ...x.design });
          return;
        }
        const name = input.value.trim();
        if (!name && i !== 3) {
          out.textContent = "أدخل اسم القالب";
          return;
        }
        const place = i === 1 ? doc(list) : doc(list, x.id);
        btn.disabled = true;
        try {
          await runTransaction(db, async (tx) => {
            const old = (await tx.get(place)).data();
            if (i === 3) {
              tx.update(place, {
                active: !old.active,
                updatedAt: serverTimestamp(),
              });
              return;
            }
            const baseVersion = (old?.design.baseVersion || 0) + 1;
            const version = {
              name,
              design: { ...current(), base: place.id, baseVersion },
              updatedAt: serverTimestamp(),
            };
            tx.set(doc(place, "versions", String(baseVersion)), version);
            tx.set(place, {
              ...version,
              active: old?.active ?? true,
              createdAt: old?.createdAt || serverTimestamp(),
            });
          });
          await load(place.id);
          out.textContent = "تم الحفظ دون تغيير التصاميم المنشورة";
        } catch {
          out.textContent = "تعذر الحفظ";
        } finally {
          btn.disabled = false;
          select.onchange();
        }
      }),
  );
  try {
    await load();
  } catch {
    bar.textContent = "تعذر تحميل مكتبة المنصة";
  }
}
