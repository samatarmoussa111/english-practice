import { internalMutation } from "./_generated/server"

// Déplace les descriptions de photo enregistrées par erreur dans `writings`
// vers la table `descriptions` (notes et corrections comprises).
// Lancer avec : npx convex run migrations:moveDescriptions [--prod]
export const moveDescriptions = internalMutation({
  args: {},
  handler: async (ctx) => {
    let moved = 0
    for await (const w of ctx.db.query("writings")) {
      if (!w.picture) continue
      await ctx.db.insert("descriptions", {
        picture: w.picture,
        original: w.original,
        status: w.status,
        finalText: w.finalText,
        changes: w.changes,
        correctedAt: w.correctedAt,
        noteItems: w.noteItems,
      })
      await ctx.db.delete(w._id)
      moved++
    }
    return `${moved} description(s) déplacée(s)`
  },
})
