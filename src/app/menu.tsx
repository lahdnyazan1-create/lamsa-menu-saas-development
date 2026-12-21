"use client";
import { useState } from "react";
import {
  Coffee,
  Crown,
  CakeSlice,
  Leaf,
  Beef,
  Citrus,
  X,
  Search,
} from "lucide-react";
import { Design, Shop, products } from "./model";
const icons = [Coffee, Crown, CakeSlice, Beef, Leaf, Citrus];
export function Cover({
  kind,
  name,
  image,
}: {
  kind: number;
  name: string;
  image?: string;
}) {
  const Icon = icons[kind];
  return (
    <div
      className={"art a" + kind}
      style={{ backgroundImage: `url(${image || "/" + kind + ".webp"})` }}
    >
      <div className="wordmark" dir="ltr">
        <Icon size={30} strokeWidth={1.4} />
        <strong>{name}</strong>
        <small>
          {
            [
              "SPECIALTY COFFEE",
              "FINE DINING",
              "SWEET MOMENTS",
              "BURGERS & FRIES",
              "FRESH KITCHEN",
              "FRESH & NATURAL",
            ][kind]
          }
        </small>
      </div>
    </div>
  );
}
export function MenuView({
  design: d,
  title,
  items = products(d.kind),
}: {
  design: Design;
  title?: string;
  items?: Shop["items"];
}) {
  const [cat, C] = useState("الكل"),
    [q, Q] = useState(""),
    [selected, P] = useState<Shop["items"][number]>();
  const list = items.filter(
    (i) => (cat === "الكل" || i.category === cat) && i.name.includes(q),
  );
  return (
    <div
      className={"food f" + d.kind}
      style={
        {
          background: d.bg,
          fontFamily:
            d.font === "عربي"
              ? "inherit"
              : d.font === "بسيط"
                ? "Arial"
                : "serif",
          "--accent": d.primary,
          "--curve": d.radius + "px",
        } as React.CSSProperties
      }
    >
      {d.banner && (
        <Cover kind={d.kind} image={d.cover} name={title || d.name} />
      )}
      <div className="foodbody">
        {d.logo && <img className="logo" alt="شعار المطعم" src={d.logo} />}
        <h2>{title || d.name}</h2>
        <p>{d.welcome}</p>
        <label className="search">
          <Search />
          <input
            value={q}
            onChange={(e) => Q(e.target.value)}
            placeholder="ابحث في المنيو"
          />
        </label>
        <div className="cats">
          {["الكل", ...new Set(items.map((i) => i.category))].map((c) => (
            <button
              className={c === cat ? "chosen" : ""}
              onClick={() => C(c)}
              key={c}
            >
              {c}
            </button>
          ))}
        </div>
        <div className={"dishes " + (d.grid ? "tiles" : "")}>
          {list.map((i, k) => (
            <button disabled={!i.active} key={k} onClick={() => P(i)}>
              <img loading="lazy" alt="" src={i.img || `/${i.photo}.webp`} />
              <b>{i.name}</b>
              <em>{i.active ? i.price + " ₪" : "غير متوفر"}</em>
            </button>
          ))}
        </div>
        {!list.length && (
          <p>{items.length ? "لا توجد نتائج" : "المنيو فارغ"}</p>
        )}
      </div>
      {selected && (
        <div className="dishinfo" onClick={() => P(undefined)}>
          <section>
            <button aria-label="إغلاق" onClick={() => P(undefined)}>
              <X />
            </button>
            <img src={selected.img || `/${selected.photo}.webp`} alt="" />
            <h2>{selected.name}</h2>
            {selected.category} · {selected.price} ₪
          </section>
        </div>
      )}
    </div>
  );
}
