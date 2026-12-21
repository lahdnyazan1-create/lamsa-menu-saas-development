"use client";
import { useEffect, useRef, useState } from "react";
import {
  House,
  Store,
  LayoutTemplate,
  Blocks,
  Users,
  History,
  Settings,
  LifeBuoy,
  ChevronDown,
  ChevronLeft,
  PanelRight,
  Bell,
  Plus,
  Search,
  LayoutGrid,
  List,
  Ellipsis,
  Eye,
  Pencil,
  Copy,
  PauseCircle,
  Monitor,
  Tablet,
  Smartphone,
  X,
  RotateCcw,
  Trash2,
  Link2,
  ArrowUp,
  PlayCircle,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { workspace } from "./actions";
import {
  Template,
  Design,
  Shop,
  Data,
  seed,
  categories,
  features,
  identity,
  today,
} from "./model";
import { Cover, MenuView } from "./menu";
const pages = [
  "الرئيسية",
  "المطاعم",
  "القوالب",
  "المزايا",
  "الحسابات",
  "سجل الأنشطة",
  "الإعدادات",
];
const icons = [House, Store, LayoutTemplate, Blocks, Users, History, Settings];
const states = ["منشور", "مسودة", "متوقف"] as const;
const devices = [Smartphone, Tablet, Monitor];
const titles = [
  "نظرة عامة",
  "إدارة المطاعم",
  "مكتبة القوالب",
  "المزايا الاختيارية",
  "الحسابات",
  "سجل الأنشطة",
  "إعدادات الحساب",
];
const uid = () => crypto.randomUUID();
function Select({
  value,
  options,
  on,
}: {
  value: string;
  options: string[];
  on: (v: string) => void;
}) {
  return (
    <label className="select">
      <select
        aria-label={options[0]}
        value={value}
        onChange={(e) => on(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
function Upload({
  label,
  change,
}: {
  label: string;
  change: (url: string) => void;
}) {
  return (
    <label>
      {label}
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            if (f.size > 6 * 1024 * 1024) throw Error();
            const im = await createImageBitmap(f);
            const c = document.createElement("canvas"),
              scale = Math.min(1, 560 / Math.max(im.width, im.height));
            c.width = im.width * scale;
            c.height = im.height * scale;
            c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height);
            const url = c.toDataURL("image/webp", 0.72);
            if (url.length > 110000) throw Error();
            change(url);
          } catch {
            alert("تعذرت قراءة الصورة، اختر صورة أصغر");
          }
        }}
      />
    </label>
  );
}
export default function Dashboard() {
  const [data, D] = useState<Data>(seed),
    [rev, R] = useState(-1),
    [id, ID] = useState(""),
    [busy, B] = useState(false),
    [page, F] = useState(2),
    [drawer, A] = useState(false),
    [popup, O] = useState(""),
    [message, M] = useState(""),
    [unread, U] = useState(true),
    [list, L] = useState(false),
    [query, Q] = useState(""),
    [category, C] = useState("كل التصنيفات"),
    [status, S] = useState("كل الحالات"),
    [modal, H] = useState(""),
    [device, V] = useState(0),
    [t, T] = useState(seed.templates[0]),
    [s, J] = useState(seed.shops[0]),
    [d, G] = useState(s.live),
    [owner, W] = useState(data.owner);
  const dialog = useRef<HTMLDialogElement>(null);
  const { templates, shops, logs } = data;
  useEffect(() => {
    workspace()
      .then((r) => {
        D(r.data);
        R(r.revision);
        ID(r.id);
        W(r.data.owner);
      })
      .catch(() => M("تعذر الاتصال، أعد تحميل الصفحة"));
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => M(""), 3500);
    return () => clearTimeout(timer);
  }, [message]);
  const go = (i: number) => {
    A(false);
    O("");
    F(i);
    Q("");
    H("");
  };
  async function save(changes: Partial<Data>, event: string) {
    if (rev < 0 || busy) return;
    B(true);
    try {
      const r = await workspace(
        {
          ...data,
          ...changes,
          logs: [
            `${event} · ${data.owner} · ${new Date().toLocaleString("ar-EG")}`,
            ...logs,
          ].slice(0, 150),
        },
        rev,
      );
      D(r.data);
      R(r.revision);
      H("");
      M(event);
      U(true);
    } catch {
      M("تعذّر الحفظ. تحقق من البيانات أو حدّث الصفحة لاسترجاع أحدث نسخة.");
    } finally {
      B(false);
    }
  }
  function modalFor(type: string, x: Template) {
    T(x);
    G(identity(x));
    V(0);
    H(type);
  }
  function shopFor(type: string, x: Shop) {
    J(x);
    G(x.draft || x.live);
    V(0);
    H(type);
  }
  const count = (tid: string) => shops.filter((a) => a.live.id === tid).length;
  function putShop(x: Shop, event: string) {
    if (
      !x.name.trim() ||
      !/^[a-z0-9-]{1,50}$/.test(x.slug) ||
      (!s.slug && shops.some((a) => a.slug === x.slug))
    )
      return M("تحقق من الاسم واختر رابطاً فريداً بالحروف الإنجليزية الصغيرة");
    return save(
      {
        shops: shops.some((a) => a.slug === x.slug)
          ? shops.map((a) => (a.slug === x.slug ? x : a))
          : [x, ...shops],
      },
      event + " · " + x.name,
    );
  }
  function putTemplate(x: Template) {
    if (!x.name.trim()) return M("أدخل اسم القالب");
    const old = templates.find((a) => a.id === x.id);
    if (old) {
      const { versions, status, id, ...snap } = old;
      x = { ...x, version: old.version + 1, versions: [snap, ...old.versions] };
    }
    x.date = today();
    save(
      {
        templates: old
          ? templates.map((a) => (a.id === x.id ? x : a))
          : [x, ...templates],
      },
      "تم حفظ القالب " + x.name,
    );
  }
  const results = templates.filter(
    (a) =>
      (status === "كل الحالات" || a.status === status) &&
      (category === "كل التصنيفات" || categories[a.kind] === category) &&
      (a.name + " " + categories[a.kind])
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const published = templates.filter((a) => a.status === "منشور");
  const url = (x: Shop) =>
    typeof window === "undefined" ? "" : `${location.origin}/r/${id}/${x.slug}`;
  const templateMode = [
      "تعديل القالب",
      "إنشاء قالب جديد",
      "نسخ القالب",
    ].includes(modal),
    editor = templateMode || modal === "تصميم المنيو",
    preview = modal === "معاينة القالب";
  const patch = (v: Partial<Design>) => G({ ...d, ...v });
  const tools = (
    <div className="devices">
      {devices.map((Icon, i) => (
        <button
          key={i}
          aria-label={["هاتف", "لوحي", "كمبيوتر"][i]}
          className={device === i ? "on" : ""}
          onClick={() => V(i)}
        >
          <Icon />
        </button>
      ))}
    </div>
  );
  const view = (
    <div className="stage">
      {tools}
      <div className="frame" style={{ width: [355, 700, 1100][device] }}>
        <MenuView
          key={d.id}
          design={d}
          title={templateMode || preview ? undefined : s.name}
          items={templateMode || preview ? undefined : s.items}
        />
      </div>
    </div>
  );
  const matches = shops.filter((x) =>
    (x.name + " " + x.slug).includes(query.trim()),
  );
  const search = (
    <label className="search">
      <Search size={19} />
      <input
        aria-label="بحث"
        placeholder={page === 2 ? "ابحث عن قالب..." : "ابحث عن مطعم..."}
        value={query}
        onChange={(e) => Q(e.target.value)}
      />
      {query && (
        <button onClick={() => Q("")}>
          <X />
        </button>
      )}
    </label>
  );
  return (
    <div className={"shell " + (drawer ? "toggled" : "")} onClick={() => O("")}>
      <div className="shade" onClick={() => A(false)} />
      <aside>
        <div className="brand" dir="ltr">
          <svg width="39" height="43" viewBox="0 0 42 44" fill="currentColor">
            <path d="M5 8 18 1v25L5 33z" />
            <path opacity=".72" d="m21 14 13-7v18L21 32z" />
            <path d="m5 36 32-17v11L16 42z" />
          </svg>
          <strong>
            Lamsa <span>Menu</span>
          </strong>
        </div>
        <nav>
          {pages.map((p, i) => {
            const Icon = icons[i];
            return (
              <div key={p}>
                {i === 0 && <small>القائمة الرئيسية</small>}
                {i === 4 && <small>إدارة المنصة</small>}
                <button
                  className={page === i ? "active" : ""}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {p}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="low">
          <button onClick={() => H("مركز المساعدة")}>
            <LifeBuoy />
            مركز المساعدة
            <ChevronLeft />
          </button>
        </div>
      </aside>
      <main>
        <header>
          <div className="crumb">
            <button aria-label="القائمة" onClick={() => A(!drawer)}>
              <PanelRight />
            </button>
            <i />
            <span>لوحة التحكم</span>
            <ChevronLeft size={16} />
            <b>{pages[page]}</b>
          </div>
          <div className="account">
            <button
              className="bell"
              aria-label="الإشعارات"
              onClick={(e) => {
                e.stopPropagation();
                O(popup === "bell" ? "" : "bell");
                U(false);
              }}
            >
              <Bell />
              {unread && <u />}
            </button>
            <i />
            <button
              className="profile"
              onClick={(e) => {
                e.stopPropagation();
                O(popup === "user" ? "" : "user");
              }}
            >
              <img src="/avatar.jpg" alt="" />
              <div>
                {data.owner}
                <small>مالك المنصة</small>
              </div>
              <ChevronDown size={16} />
            </button>
            {popup === "user" && (
              <div className="pop">
                <button onClick={() => go(6)}>
                  <Settings />
                  إعدادات الحساب
                </button>
                <button onClick={() => go(5)}>
                  <History />
                  سجل الأنشطة
                </button>
              </div>
            )}
            {popup === "bell" && (
              <div className="pop notifications">
                <b>الإشعارات</b>
                <p>{logs[0] || "مكتبة القوالب جاهزة لتخصيص هوية المطاعم."}</p>
                <button onClick={() => go(5)}>عرض سجل الأنشطة</button>
              </div>
            )}
          </div>
        </header>
        <article>
          <div className="headline">
            <div>
              <h1>{titles[page]}</h1>
              {page === 2 && (
                <p>إدارة قوالب المنيو وتخصيص الهوية البصرية للمطاعم</p>
              )}
            </div>
            {page === 2 && (
              <button
                className="primary"
                onClick={() =>
                  modalFor("إنشاء قالب جديد", {
                    ...seed.templates[0],
                    id: uid(),
                    name: "",
                    status: "مسودة",
                  })
                }
              >
                <Plus />
                إنشاء قالب جديد
              </button>
            )}
            {page === 1 && (
              <button
                className="primary"
                onClick={() => {
                  if (!published.length) return M("انشر قالباً أولاً");
                  shopFor("إضافة مطعم", {
                    ...seed.shops[0],
                    name: "",
                    slug: "",
                    live: identity(published[0]),
                    items: [],
                  });
                }}
              >
                <Plus />
                إضافة مطعم
              </button>
            )}
          </div>
          {page === 2 && (
            <>
              <div className="toolbar">
                {search}
                <Select
                  value={category}
                  options={["كل التصنيفات", ...categories]}
                  on={C}
                />
                <Select
                  value={status}
                  options={["كل الحالات", ...states]}
                  on={S}
                />
                <div className="switch">
                  <button
                    className={!list ? "on" : ""}
                    aria-label="شبكة"
                    onClick={() => L(false)}
                  >
                    <LayoutGrid />
                  </button>
                  <button
                    aria-label="قائمة"
                    className={list ? "on" : ""}
                    onClick={() => L(true)}
                  >
                    <List />
                  </button>
                </div>
              </div>
              <div className={"cards " + (list ? "rows" : "")}>
                {results.map((x) => (
                  <section className="card" key={x.id}>
                    <button
                      className="poster"
                      aria-label={"معاينة " + x.name}
                      onClick={() => modalFor("معاينة القالب", x)}
                    >
                      <Cover kind={x.kind} name={x.name} />
                      <span className={"badge b" + states.indexOf(x.status)}>
                        {x.status}
                      </span>
                    </button>
                    <div className="cardcontent">
                      <div className="cardhead">
                        <div>
                          <h2 dir="auto">{x.name}</h2>
                          <p>{categories[x.kind]}</p>
                        </div>
                        <button
                          className="more"
                          aria-label={"إجراءات " + x.name}
                          onClick={(e) => {
                            e.stopPropagation();
                            O(popup === x.id ? "" : x.id);
                          }}
                        >
                          <Ellipsis />
                        </button>
                        {popup === x.id && (
                          <div className="pop">
                            <small>
                              إصدار {x.version} · {x.date}
                            </small>
                            {x.status === "منشور" && (
                              <button
                                onClick={() => {
                                  T(x);
                                  J(shops[0]);
                                  H("تعيين لمطعم");
                                }}
                              >
                                <Store />
                                تعيين لمطعم
                              </button>
                            )}
                            <button onClick={() => modalFor("تعديل القالب", x)}>
                              <Pencil />
                              تعديل القالب
                            </button>
                            <button
                              onClick={() =>
                                modalFor("نسخ القالب", {
                                  ...x,
                                  id: uid(),
                                  name: x.name + " - نسخة",
                                  version: 1,
                                  versions: [],
                                  status: "مسودة",
                                })
                              }
                            >
                              <Copy />
                              نسخ القالب
                            </button>
                            <button
                              onClick={() =>
                                putTemplate({
                                  ...x,
                                  status:
                                    x.status === "منشور" ? "متوقف" : "منشور",
                                })
                              }
                            >
                              {x.status === "منشور" ? (
                                <>
                                  <PauseCircle />
                                  إيقاف القالب
                                </>
                              ) : (
                                <>
                                  <PlayCircle />
                                  نشر القالب
                                </>
                              )}
                            </button>
                            {!count(x.id) && templates.length > 1 && (
                              <button
                                onClick={() => {
                                  T(x);
                                  H("حذف القالب");
                                }}
                              >
                                <Trash2 />
                                حذف
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <footer>
                        <span>
                          <Store />
                          {count(x.id)}{" "}
                          {count(x.id) >= 3 && count(x.id) <= 10
                            ? "مطاعم"
                            : "مطعم"}
                        </span>
                        <button onClick={() => modalFor("معاينة القالب", x)}>
                          <Eye />
                          معاينة
                        </button>
                        <button
                          title="تعديل القالب"
                          aria-label={"تعديل " + x.name}
                          onClick={() => modalFor("تعديل القالب", x)}
                        >
                          <Pencil />
                        </button>
                      </footer>
                    </div>
                  </section>
                ))}
              </div>
              {!results.length && (
                <div className="empty">
                  لا توجد قوالب مطابقة
                  <button
                    onClick={() => {
                      Q("");
                      S("كل الحالات");
                      C("كل التصنيفات");
                    }}
                  >
                    مسح عوامل التصفية
                  </button>
                </div>
              )}
            </>
          )}
          {page === 0 && (
            <div className="cards">
              {["المطاعم", "القوالب المنشورة", "المسودات"].map((v, i) => (
                <button
                  className="box"
                  key={v}
                  onClick={() => {
                    go(i ? 2 : 1);
                    S(i === 2 ? "مسودة" : "منشور");
                  }}
                >
                  {v}
                  <h1>
                    {
                      [
                        shops.length,
                        published.length,
                        templates.filter((a) => a.status === "مسودة").length,
                      ][i]
                    }
                  </h1>
                </button>
              ))}
            </div>
          )}
          {[1, 3].includes(page) && (
            <>
              {search}
              {matches.map((x) => (
                <div className="box line" key={x.slug}>
                  <Store />
                  <div>
                    <b>{x.name}</b>
                    <p>
                      {x.live.name} · {x.active ? "مفعّل" : "متوقف"}{" "}
                      {x.draft && " · مسودة"}
                    </p>
                  </div>
                  {page === 1 ? (
                    <>
                      <button onClick={() => shopFor("تصميم المنيو", x)}>
                        <LayoutTemplate />
                        تصميم المنيو
                      </button>
                      <button onClick={() => shopFor("المنتجات والأقسام", x)}>
                        المنتجات ({x.items.length})
                      </button>
                      <button
                        title="رابط المنيو"
                        onClick={() => shopFor("رابط المنيو", x)}
                      >
                        <Link2 />
                      </button>
                      <button
                        title="بيانات المطعم"
                        onClick={() => shopFor("بيانات المطعم", x)}
                      >
                        <Settings />
                      </button>
                    </>
                  ) : (
                    <button onClick={() => shopFor("المزايا الاختيارية", x)}>
                      <Blocks />
                      {x.features.length} مفعّلة
                    </button>
                  )}
                </div>
              ))}
              {!matches.length && <p className="empty">لا توجد نتائج</p>}
            </>
          )}
          {page === 4 && (
            <div className="box line">
              <img src="/avatar.jpg" width={48} alt="" />
              {data.owner} · مالك المنصة
              <button onClick={() => go(6)}>تعديل</button>
            </div>
          )}
          {[0, 5].includes(page) && (
            <div className="box">
              <h2>آخر الأنشطة</h2>
              {logs.length ? (
                logs.slice(0, page === 0 ? 5 : 150).map((v, i) => (
                  <p className="entry" key={i}>
                    {v}
                  </p>
                ))
              ) : (
                <p>لا توجد أنشطة مسجلة بعد</p>
              )}
            </div>
          )}
          {page === 6 && (
            <div className="box fields">
              <label>
                اسم مالك المنصة
                <input
                  value={owner}
                  maxLength={60}
                  onChange={(e) => W(e.target.value)}
                />
              </label>
              <button
                className="primary"
                disabled={!owner.trim()}
                onClick={() => save({ owner }, "تم حفظ الإعدادات")}
              >
                حفظ التغييرات
              </button>
            </div>
          )}
        </article>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => H("")}
        className={editor || preview ? "wide" : ""}
      >
        <div className="dialogTitle">
          <h2>{modal}</h2>
          <button aria-label="إغلاق" onClick={() => H("")}>
            <X />
          </button>
        </div>
        {preview && (
          <>
            {view}
            <div className="actions">
              <button className="primary" onClick={() => H("تعديل القالب")}>
                تعديل القالب
              </button>
              {t.status === "منشور" && (
                <button
                  onClick={() => {
                    J(shops[0]);
                    H("تعيين لمطعم");
                  }}
                >
                  تعيين لمطعم
                </button>
              )}
            </div>
          </>
        )}
        {editor && (
          <>
            <div className="editing">
              <div className="fields">
                {templateMode ? (
                  <>
                    <label>
                      اسم القالب
                      <input
                        maxLength={70}
                        value={d.name}
                        onChange={(e) => patch({ name: e.target.value })}
                      />
                    </label>
                    <label>
                      التصنيف والتخطيط
                      <Select
                        value={categories[d.kind]}
                        options={categories}
                        on={(v) => {
                          const base = seed.templates[categories.indexOf(v)];
                          patch({ ...identity(base), id: d.id, name: d.name });
                        }}
                      />
                    </label>
                    <label>
                      الحالة
                      <Select
                        value={t.status}
                        options={[...states]}
                        on={(v) => T({ ...t, status: v as Template["status"] })}
                      />
                    </label>
                    {t.versions.length > 0 && (
                      <label>
                        استعادة إصدار
                        <select
                          value=""
                          onChange={(e) => patch(t.versions[+e.target.value])}
                        >
                          <option value="" disabled>
                            اختر إصداراً سابقاً
                          </option>
                          {t.versions.map((v, i) => (
                            <option key={i} value={i}>
                              {v.version} · {v.date}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </>
                ) : (
                  <>
                    <b>{s.name}</b>
                    <label>
                      القالب
                      <select
                        value={d.id}
                        onChange={(e) => {
                          const a = published.find(
                            (x) => x.id === e.target.value,
                          )!;
                          G({
                            ...identity(a),
                            logo: d.logo,
                            cover: d.cover,
                            welcome: d.welcome,
                          });
                        }}
                      >
                        {!published.some((x) => x.id === d.id) && (
                          <option value={d.id}>{d.name} (متوقف)</option>
                        )}
                        {published.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      النص الترحيبي
                      <input
                        value={d.welcome}
                        maxLength={90}
                        onChange={(e) => patch({ welcome: e.target.value })}
                      />
                    </label>
                    <Upload label="الشعار" change={(logo) => patch({ logo })} />
                    <Upload
                      label="صورة الغلاف"
                      change={(cover) => patch({ cover, banner: true })}
                    />
                  </>
                )}
                <div className="line">
                  <label>
                    الرئيسي
                    <input
                      type="color"
                      value={d.primary}
                      onChange={(e) => patch({ primary: e.target.value })}
                    />
                  </label>
                  <label>
                    الخلفية
                    <input
                      type="color"
                      value={d.bg}
                      onChange={(e) => patch({ bg: e.target.value })}
                    />
                  </label>
                </div>
                <label>
                  الخط
                  <Select
                    value={d.font}
                    options={["عربي", "كلاسيكي", "بسيط"]}
                    on={(v) => patch({ font: v as Design["font"] })}
                  />
                </label>
                <label>
                  استدارة البطاقات ({d.radius})
                  <input
                    type="range"
                    min={0}
                    max={36}
                    value={d.radius}
                    onChange={(e) => patch({ radius: +e.target.value })}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={d.banner}
                    onChange={() => patch({ banner: !d.banner })}
                  />{" "}
                  عرض الغلاف
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={d.grid}
                    onChange={() => patch({ grid: !d.grid })}
                  />{" "}
                  عرض المنتجات كشبكة
                </label>
                <button
                  onClick={() => {
                    const x = templateMode
                      ? seed.templates[d.kind]
                      : templates.find((a) => a.id === d.id);
                    if (x)
                      G({
                        ...identity(x),
                        name: templateMode ? d.name : x.name,
                        id: d.id,
                      });
                  }}
                >
                  <RotateCcw />
                  إعادة الإعدادات الافتراضية
                </button>
              </div>
              {view}
            </div>
            <div className="actions">
              {templateMode ? (
                <button
                  className="primary"
                  onClick={() => {
                    const { logo, cover, welcome, ...style } = d;
                    putTemplate({ ...t, ...style, status: t.status });
                  }}
                >
                  حفظ القالب
                </button>
              ) : (
                <>
                  <button
                    className="primary"
                    disabled={!published.some((a) => a.id === d.id)}
                    onClick={() =>
                      putShop(
                        { ...s, live: d, previous: s.live, draft: undefined },
                        "تم نشر التصميم",
                      )
                    }
                  >
                    نشر التصميم
                  </button>
                  <button
                    onClick={() =>
                      putShop({ ...s, draft: d }, "تم حفظ المسودة")
                    }
                  >
                    حفظ المسودة
                  </button>
                  {s.previous && (
                    <button
                      onClick={() =>
                        putShop(
                          {
                            ...s,
                            live: s.previous!,
                            previous: s.live,
                            draft: undefined,
                          },
                          "تم التراجع",
                        )
                      }
                    >
                      التراجع عن النشر
                    </button>
                  )}
                </>
              )}
            </div>
          </>
        )}
        {!preview && !editor && (
          <div className="fields compact">
            {modal === "تعيين لمطعم" && (
              <>
                <label>
                  اختر مطعماً لتخصيص قالب {t.name}
                  <select
                    value={s.slug}
                    onChange={(e) =>
                      J(shops.find((x) => x.slug === e.target.value)!)
                    }
                  >
                    {shops.map((a) => (
                      <option key={a.slug} value={a.slug}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="primary"
                  onClick={() => {
                    G({
                      ...identity(t),
                      cover: s.live.cover,
                      logo: s.live.logo,
                      welcome: s.live.welcome,
                    });
                    H("تصميم المنيو");
                  }}
                >
                  متابعة للتخصيص
                </button>
              </>
            )}
            {modal === "حذف القالب" && (
              <>
                <b>هل تريد حذف {t.name}؟</b>
                <button
                  className="primary"
                  onClick={() =>
                    save(
                      { templates: templates.filter((x) => x.id !== t.id) },
                      "تم حذف القالب",
                    )
                  }
                >
                  تأكيد الحذف
                </button>
              </>
            )}
            {["إضافة مطعم", "بيانات المطعم"].includes(modal) && (
              <>
                <label>
                  اسم المطعم
                  <input
                    value={s.name}
                    onChange={(e) => J({ ...s, name: e.target.value })}
                  />
                </label>
                <label>
                  الرابط المختصر
                  <input
                    disabled={modal === "بيانات المطعم"}
                    dir="ltr"
                    value={s.slug}
                    placeholder="coffee-house"
                    onChange={(e) => J({ ...s, slug: e.target.value })}
                  />
                </label>
                {modal === "إضافة مطعم" && (
                  <label>
                    القالب
                    <select
                      value={s.live.id}
                      onChange={(e) =>
                        J({
                          ...s,
                          live: identity(
                            published.find((x) => x.id === e.target.value)!,
                          ),
                        })
                      }
                    >
                      {published.map((x) => (
                        <option key={x.id} value={x.id}>
                          {x.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={s.active}
                    onChange={() => J({ ...s, active: !s.active })}
                  />{" "}
                  مطعم مفعّل
                </label>
                <button
                  className="primary"
                  disabled={
                    modal === "إضافة مطعم" &&
                    shops.some((x) => x.slug === s.slug)
                  }
                  onClick={() => putShop(s, "تم حفظ المطعم")}
                >
                  حفظ المطعم
                </button>
              </>
            )}
            {modal === "رابط المنيو" && (
              <>
                <QRCodeSVG value={url(s)} size={194} />
                <a href={url(s)} target="_blank" dir="ltr">
                  {url(s)}
                </a>
                <button
                  className="primary"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(url(s))
                      .then(() => M("تم نسخ الرابط"))
                      .catch(() => M("انسخ الرابط أعلاه يدوياً"))
                  }
                >
                  نسخ الرابط
                </button>
              </>
            )}
            {modal === "المزايا الاختيارية" && (
              <>
                <p>
                  صلاحيات {s.name} التجريبية. التفعيل لا يثبّت خدمات الوحدات
                  المؤجلة.
                </p>
                {features.map((f) => (
                  <label key={f}>
                    <input
                      type="checkbox"
                      checked={s.features.includes(f)}
                      onChange={() =>
                        J({
                          ...s,
                          features: s.features.includes(f)
                            ? s.features.filter((v) => v !== f)
                            : s.features.concat(f),
                        })
                      }
                    />{" "}
                    {f}
                  </label>
                ))}
                <button
                  className="primary"
                  onClick={() => putShop(s, "تم حفظ المزايا")}
                >
                  حفظ المزايا
                </button>
              </>
            )}
            {modal === "المنتجات والأقسام" && (
              <>
                {s.items.map((a, i) => {
                  const change = (v: Partial<typeof a>) =>
                    J({
                      ...s,
                      items: s.items.map((b, k) =>
                        i === k ? { ...a, ...v } : b,
                      ),
                    });
                  return (
                    <div key={i} className="product">
                      <label>
                        المنتج
                        <input
                          value={a.name}
                          onChange={(e) => change({ name: e.target.value })}
                        />
                      </label>
                      <label>
                        القسم
                        <input
                          value={a.category}
                          onChange={(e) => change({ category: e.target.value })}
                        />
                      </label>
                      <label>
                        السعر
                        <input
                          type="number"
                          min={0}
                          value={a.price}
                          onChange={(e) => change({ price: +e.target.value })}
                        />
                      </label>
                      <Upload
                        label="الصورة"
                        change={(img) => change({ img })}
                      />
                      <label>
                        <input
                          type="checkbox"
                          checked={a.active}
                          onChange={() => change({ active: !a.active })}
                        />{" "}
                        متوفر
                      </label>
                      <div className="line">
                        <button
                          disabled={!i}
                          onClick={() => {
                            const items = [...s.items];
                            items.splice(i, 1);
                            items.splice(i - 1, 0, a);
                            J({ ...s, items });
                          }}
                        >
                          <ArrowUp />
                        </button>
                        <button
                          onClick={() =>
                            J({
                              ...s,
                              items: s.items.filter((_, k) => i !== k),
                            })
                          }
                        >
                          <Trash2 />
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  onClick={() =>
                    J({
                      ...s,
                      items: [
                        ...s.items,
                        {
                          name: "",
                          category: "الرئيسي",
                          price: 0,
                          active: true,
                          img: "",
                          photo: s.live.kind,
                        },
                      ],
                    })
                  }
                >
                  <Plus />
                  إضافة منتج
                </button>
                <button
                  className="primary"
                  onClick={() => putShop(s, "تم حفظ المنتجات")}
                >
                  حفظ المنتجات
                </button>
              </>
            )}
            {modal === "مركز المساعدة" && (
              <>
                <b>كيف أنشر تصميم مطعم؟</b>
                <p>
                  من قائمة القالب اختر «تعيين لمطعم»، ثم عدّل الهوية واحفظ مسودة
                  أو انشر التصميم. من المطاعم افتح أيقونة الرابط لمشاركة رمز QR.
                </p>
                <p>
                  هذه مساحة تجربة مستقلة لهذا المتصفح. لا تتصل بمطاعم Firebase
                  الحقيقية.
                </p>
              </>
            )}
          </div>
        )}
        {message && <div className="toast">{message}</div>}
        {busy && <div className="busy">جارٍ الحفظ…</div>}
      </dialog>
      {!modal && message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </div>
  );
}
