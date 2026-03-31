import { Router, type IRouter } from "express";
import { db, notesTable, ratingsTable, usersTable } from "@workspace/db";
import { and, eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/notes", async (req, res) => {
  try {
    const { department, semester } = req.query;
    let query = db.select().from(notesTable).$dynamic();
    if (department && department !== "All") {
      query = query.where(eq(notesTable.department, department as string));
    }
    if (semester && semester !== "All") {
      query = query.where(eq(notesTable.semester, parseInt(semester as string)));
    }
    const notes = await query.orderBy(sql`${notesTable.createdAt} DESC`);
    res.json(notes);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fetch notes" });
  }
});

router.post("/notes", async (req, res) => {
  try {
    const { id, title, subject, department, semester, fileType, uploaderId, uploaderName, size, description, tags } = req.body;
    if (!id || !title || !subject || !department || !uploaderId) {
      res.status(400).json({ error: "Missing required fields" });
      return;
    }
    const [note] = await db
      .insert(notesTable)
      .values({ id, title, subject, department, semester, fileType, uploaderId, uploaderName, size, description, tags })
      .returning();
    await db
      .update(usersTable)
      .set({ uploadsCount: sql`${usersTable.uploadsCount} + 1` })
      .where(eq(usersTable.id, uploaderId));
    res.status(201).json(note);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create note" });
  }
});

router.patch("/notes/:id/download", async (req, res) => {
  try {
    const { userId } = req.body;
    const [note] = await db
      .update(notesTable)
      .set({ downloadsCount: sql`${notesTable.downloadsCount} + 1` })
      .where(eq(notesTable.id, req.params.id))
      .returning();
    if (userId) {
      await db
        .update(usersTable)
        .set({ downloadCount: sql`${usersTable.downloadCount} + 1` })
        .where(eq(usersTable.id, userId));
    }
    res.json(note);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to record download" });
  }
});

router.post("/notes/:id/rate", async (req, res) => {
  try {
    const { userId, ratingValue } = req.body;
    if (!userId || !ratingValue) {
      res.status(400).json({ error: "userId and ratingValue required" });
      return;
    }
    const ratingId = `${userId}_${req.params.id}`;
    await db
      .insert(ratingsTable)
      .values({ id: ratingId, userId, noteId: req.params.id, ratingValue })
      .onConflictDoUpdate({
        target: ratingsTable.id,
        set: { ratingValue },
      });
    const allRatings = await db
      .select()
      .from(ratingsTable)
      .where(eq(ratingsTable.noteId, req.params.id));
    const avg = allRatings.reduce((s, r) => s + r.ratingValue, 0) / allRatings.length;
    const [note] = await db
      .update(notesTable)
      .set({
        ratingAvg: parseFloat(avg.toFixed(1)),
        ratingCount: allRatings.length,
      })
      .where(eq(notesTable.id, req.params.id))
      .returning();
    res.json(note);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to rate note" });
  }
});

router.get("/notes/:id/rating/:userId", async (req, res) => {
  try {
    const ratingId = `${req.params.userId}_${req.params.id}`;
    const [rating] = await db
      .select()
      .from(ratingsTable)
      .where(eq(ratingsTable.id, ratingId));
    res.json({ ratingValue: rating?.ratingValue ?? 0 });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ ratingValue: 0 });
  }
});

export default router;
