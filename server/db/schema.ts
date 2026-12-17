import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, unique, uuid, varchar } from "drizzle-orm/pg-core";

export const boards = pgTable("boards", {
  id: uuid("id").primaryKey().defaultRandom(),
  publicId: varchar("public_id", { length: 64 }).notNull().unique(),
  managementTokenHash: varchar("management_token_hash", { length: 64 }).notNull(),
  title: varchar("title", { length: 100 }).notNull(),
  description: varchar("description", { length: 280 }),
  capacity: integer("capacity").notNull().default(12),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [
  check("boards_capacity_positive", sql`${table.capacity} > 0`),
  check("boards_title_nonblank", sql`length(trim(${table.title})) > 0`),
  check("boards_expiry_after_creation", sql`${table.expiresAt} > ${table.createdAt}`),
  index("boards_expires_at_idx").on(table.expiresAt),
]);

export const picks = pgTable("picks", {
  id: uuid("id").primaryKey().defaultRandom(),
  boardId: uuid("board_id").notNull().references(() => boards.id, { onDelete: "cascade" }),
  slotIndex: integer("slot_index").notNull(),
  provider: varchar("provider", { length: 32 }).notNull(),
  providerGameId: varchar("provider_game_id", { length: 128 }).notNull(),
  gameTitle: varchar("game_title", { length: 255 }).notNull(),
  coverUrl: text("cover_url"),
  nickname: varchar("nickname", { length: 40 }).notNull(),
  note: varchar("note", { length: 280 }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  unique("picks_board_slot_unique").on(table.boardId, table.slotIndex),
  unique("picks_board_game_unique").on(table.boardId, table.provider, table.providerGameId),
  check("picks_slot_nonnegative", sql`${table.slotIndex} >= 0`),
  check("picks_nickname_nonblank", sql`length(trim(${table.nickname})) > 0`),
]);

export const catalogGate = pgTable("catalog_gate", {
  key: varchar("key", { length: 32 }).primaryKey(),
  lastRequestAt: timestamp("last_request_at", { withTimezone: true }).notNull(),
});

export const rateLimits = pgTable("rate_limits", {
  key: varchar("key", { length: 64 }).primaryKey(),
  count: integer("count").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [
  check("rate_limits_count_positive", sql`${table.count} > 0`),
  index("rate_limits_expires_at_idx").on(table.expiresAt),
]);
