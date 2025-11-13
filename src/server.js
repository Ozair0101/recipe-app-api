import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { ENV } from "./confic/env.js";
import { db } from "./confic/db.js";
import { favoritesTable } from "./db/schema.js";
import { and, eq } from "drizzle-orm";
import job from "./confic/cron.js";

const app = express();
const PORT = ENV.PORT || 8001; // Port number

if(ENV.NODE_ENV === "production") job.start();

// Middleware
app.use(express.json());

// Handle malformed JSON bodies
// app.use((err, req, res, next) => {
//   if (err instanceof SyntaxError && 'body' in err) {
//     return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
//   }
//   next(err);
// });

app.get("/api/health", (req, res) => {
    res.status(200).json({ success: true, message: "Server is running" });
})

app.get("/api/favorites/:userId", async (req, res) => {
    try {
        const { userId } = req.params;
        const favorites = await db.select().from(favoritesTable).where(eq(favoritesTable.userId, userId));
        return res.status(200).json({ success: true, message: "Favorites retrieved successfully", favorites });
    } catch (error) {
        console.error("Error retrieving favorites:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve favorites" });
    }
})

app.post("/api/favorites", async (req, res) => {
    try {
       const {userId, recipeId, title, image, cookTime, servings} = req.body;
       if(!userId || !recipeId || !title || !image || !cookTime || !servings){
        return res.status(400).json({success: false, message: "All fields are required"});
       }
       const newFavorite = await db.insert(favoritesTable).values({
        userId,
        recipeId,
        title,
        image,
        cookTime,
        servings
       }).returning();
       return res.status(201).json({success: true, message: "Favorite added successfully", newFavorite});
    } catch (error) {
        console.error("Error adding favorite:", error);
        return res.status(500).json({success: false, message: "Failed to add favorite"});
    }    
})

app.delete("/api/favorites/:userId/:recipeId", async (req, res) => {
    try {
        const { userId, recipeId } = req.params;
        const deletedFavorite = await db
          .delete(favoritesTable)
          .where(and(eq(favoritesTable.userId, userId), eq(favoritesTable.recipeId, recipeId)))
          .returning();
        return res.status(200).json({ success: true, message: "Favorite deleted successfully", deletedFavorite });
    } catch (error) {
        console.error("Error deleting favorite:", error);
        return res.status(500).json({ success: false, message: "Failed to delete favorite" });
    }
})

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
