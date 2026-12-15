import { internalMutation } from "./_generated/server"

// Conversion unique des anciennes notes (savedChanges + texte libre)
// vers noteItems. Lancer : npx convex run notes:migrate [--prod]
export const migrate = internalMutation({
  args: {},
  handler: async (ctx) => {
    const writings = await ctx.db.query("writings").take(1000)
    let converted = 0
    for (const w of writings) {
      if (w.savedChanges === undefined && !w.notes.trim()) continue
      const now = Date.now()
      const items = [...(w.noteItems ?? [])]
      for (const [i, index] of (w.savedChanges ?? []).entries()) {
        if (!items.some((n) => n.kind === "change" && n.index === index)) {
          items.push({ kind: "change", index, addedAt: now + i })
        }
      }
      if (w.notes.trim()) {
        items.push({
          kind: "personal",
          text: w.notes.trim(),
          addedAt: now + 1000,
        })
      }
      await ctx.db.patch(w._id, {
        noteItems: items,
        savedChanges: undefined,
        notes: "",
      })
      converted++
    }
    return `${converted} writing(s) converti(s)`
  },
})
