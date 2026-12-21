import { pgTable, text, jsonb, integer } from "drizzle-orm/pg-core";
export const studios = pgTable("studios", {
  id: text().primaryKey(),
  data: jsonb().notNull(),
  revision: integer().notNull().default(0),
});
