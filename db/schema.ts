import { boolean, index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const homeCardOverrides = pgTable("imaginia_home_card_overrides", {
  id: text("card_id").primaryKey(),
  title: text(),
  description: text(),
  photo: text(),
  hidden: boolean().notNull().default(false),
  label: text(),
});

export const homeAudioCommunityCards = pgTable("imaginia_home_audio_community_cards", {
  id: uuid().defaultRandom().primaryKey(),
  browserId: uuid("browser_id").notNull(),
  type: text().notNull(),
  name: text().notNull(),
  category: text().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [index("home_audio_community_browser_idx").on(table.browserId, table.createdAt)]);
