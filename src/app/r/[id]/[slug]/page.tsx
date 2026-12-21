import { db } from "@/db";
import { studios } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { Shop } from "../../../model";
import { MenuView } from "../../../menu";
export const dynamic = "force-dynamic";
export default async function Menu({
  params,
}: {
  params: Promise<{ id: string; slug: string }>;
}) {
  const { id, slug } = await params;
  try {
    const [row] = await db
      .select({
        shop: sql<Shop>`(select s from jsonb_array_elements(${studios.data}->'shops') s where s->>'slug'=${slug} limit 1)`,
      })
      .from(studios)
      .where(eq(studios.id, id));
    const s = row?.shop;
    if (!s?.active)
      return (
        <p className="empty">{s ? "المطعم متوقف حالياً" : "المطعم غير موجود"}</p>
      );
    return <MenuView design={s.live} title={s.name} items={s.items} />;
  } catch {
    return <p className="empty">تعذر الاتصال، أعد تحميل الصفحة</p>;
  }
}
