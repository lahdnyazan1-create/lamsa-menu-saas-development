"use server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { studios } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { seed, state, Data } from "./model";
import { randomUUID, createHash } from "node:crypto";
export async function workspace(input?: Data, revision?: number) {
  const jar = await cookies();
  let secret = jar.get("lamsa")?.value;
  if (!secret) {
    secret = randomUUID();
    jar.set("lamsa", secret, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 31536000,
    });
  }
  const id = createHash("sha256").update(secret).digest("hex");
  if (input) {
    const data = state.parse(input);
    if (
      new Set(data.shops.map((s) => s.slug)).size !== data.shops.length ||
      JSON.stringify(data).length > 850000
    )
      throw Error("invalid");
    const rows = await db
      .update(studios)
      .set({ data, revision: (revision ?? 0) + 1 })
      .where(and(eq(studios.id, id), eq(studios.revision, revision ?? 0)))
      .returning();
    if (!rows.length) throw Error("conflict");
    return { data, id, revision: rows[0].revision };
  }
  await db.insert(studios).values({ id, data: seed }).onConflictDoNothing();
  const [row] = await db.select().from(studios).where(eq(studios.id, id));
  return { data: row.data as Data, revision: row.revision, id };
}
