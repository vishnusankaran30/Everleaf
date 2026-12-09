import { relations } from "drizzle-orm";
import {
  boolean, index, integer, jsonb, pgTable, real, serial, text, timestamp,
} from "drizzle-orm/pg-core";
import type { DownloadSettings, Theme } from "@/lib/types";

export const albums = pgTable("albums", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  coverTitle: text("cover_title").notNull().default(""),
  coverSubtitle: text("cover_subtitle").notNull().default(""),
  dedicationText: text("dedication_text").notNull().default(""),
  closingText: text("closing_text").notNull().default(""),
  theme: jsonb("theme").$type<Theme>().notNull(),
  musicPublicId: text("music_public_id"),
  downloadSettings: jsonb("download_settings").$type<DownloadSettings>().notNull(),
  isPublished: boolean("is_published").notNull().default(false),
  viewCount: integer("view_count").notNull().default(0),
  downloadCount: integer("download_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const photos = pgTable(
  "photos",
  {
    id: serial("id").primaryKey(),
    albumId: integer("album_id").notNull().references(() => albums.id, { onDelete: "cascade" }),
    cloudinaryPublicId: text("cloudinary_public_id").notNull(),
    caption: text("caption").notNull().default(""),
    note: text("note").notNull().default(""),
    rotation: real("rotation"), // null = stable-random
    frameOverride: text("frame_override"), // null = album frame
    position: integer("position").notNull().default(0),
    width: integer("width").notNull().default(1200),
    height: integer("height").notNull().default(900),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("photos_album_pos_idx").on(t.albumId, t.position)],
);

export const downloads = pgTable("downloads", {
  id: serial("id").primaryKey(),
  albumId: integer("album_id").notNull().references(() => albums.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["photo", "zip", "pdf"] }).notNull(),
  photoId: integer("photo_id").references(() => photos.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Tiny fixed-window rate limiter that works across serverless instances (no Redis needed). */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export const albumsRelations = relations(albums, ({ many }) => ({ photos: many(photos) }));
export const photosRelations = relations(photos, ({ one }) => ({
  album: one(albums, { fields: [photos.albumId], references: [albums.id] }),
}));

export type AlbumRow = typeof albums.$inferSelect;
export type PhotoRow = typeof photos.$inferSelect;
