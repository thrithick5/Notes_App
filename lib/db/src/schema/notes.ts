import { integer, pgTable, real, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const notesTable = pgTable("notes", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  department: text("department").notNull(),
  semester: integer("semester").notNull(),
  fileType: text("file_type").notNull().default("pdf"),
  uploaderId: text("uploader_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  uploaderName: text("uploader_name").notNull(),
  ratingAvg: real("rating_avg").notNull().default(0),
  ratingCount: integer("rating_count").notNull().default(0),
  downloadsCount: integer("downloads_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  size: text("size").notNull().default("1 MB"),
  description: text("description").notNull().default(""),
  tags: text("tags").array().notNull().default([]),
});

export const ratingsTable = pgTable("ratings", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  noteId: text("note_id")
    .notNull()
    .references(() => notesTable.id, { onDelete: "cascade" }),
  ratingValue: integer("rating_value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const insertNoteSchema = createInsertSchema(notesTable).omit({
  createdAt: true,
  ratingAvg: true,
  ratingCount: true,
  downloadsCount: true,
});
export type InsertNote = z.infer<typeof insertNoteSchema>;
export type Note = typeof notesTable.$inferSelect;

export const insertRatingSchema = createInsertSchema(ratingsTable).omit({
  createdAt: true,
});
export type InsertRating = z.infer<typeof insertRatingSchema>;
export type Rating = typeof ratingsTable.$inferSelect;
