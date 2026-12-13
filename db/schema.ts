import { boolean, pgTable, text } from "drizzle-orm/pg-core";

export const homeCardOverrides = pgTable("imaginia_home_card_overrides", {
  id: text("card_id").primaryKey(),
  title: text(),
  description: text(),
  photo: text(),
  hidden: boolean().notNull().default(false),
  label: text(),
});
