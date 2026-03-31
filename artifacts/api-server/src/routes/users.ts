import { Router, type IRouter } from "express";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.post("/users/upsert", async (req, res) => {
  try {
    const { id, name, email, department, semester, googleId, avatarUrl } = req.body;
    if (!id || !name || !email) {
      res.status(400).json({ error: "id, name, and email are required" });
      return;
    }
    const [user] = await db
      .insert(usersTable)
      .values({
        id,
        name,
        email,
        department: department ?? "CSE",
        semester: semester ?? 1,
        googleId: googleId ?? null,
        avatarUrl: avatarUrl ?? null,
      })
      .onConflictDoUpdate({
        target: usersTable.id,
        set: {
          name,
          email,
          department: department ?? "CSE",
          semester: semester ?? 1,
          googleId: googleId ?? null,
          avatarUrl: avatarUrl ?? null,
        },
      })
      .returning();
    res.json(user);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to upsert user" });
  }
});

router.get("/users/:id", async (req, res) => {
  try {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, req.params.id));
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get user" });
  }
});

router.patch("/users/:id/premium", async (req, res) => {
  try {
    const [user] = await db
      .update(usersTable)
      .set({ isPremium: true })
      .where(eq(usersTable.id, req.params.id))
      .returning();
    res.json(user);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to upgrade user" });
  }
});

export default router;
