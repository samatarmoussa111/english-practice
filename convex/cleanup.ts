import { internalMutation } from "./_generated/server"

// Vide les tables de l'ancien Shadowing. À lancer une fois :
// npx convex run cleanup:dropShadowing [--prod]
export const dropShadowing = internalMutation({
  args: {},
  handler: async (ctx) => {
    let removed = 0
    for (const table of [
      "shadowSceneProgress",
      "shadowScenes",
      "shadowCategories",
    ] as const) {
      for (const doc of await ctx.db.query(table).take(1000)) {
        await ctx.db.delete(doc._id)
        removed++
      }
    }
    return `${removed} document(s) supprimé(s)`
  },
})
