@AGENTS.md

# Correction des writings (fait par Claude, sans API)

L'utilisateur écrit sur le site (`/writing`) un texte en anglais mêlé de français. Le writing est enregistré dans Convex avec `status: "pending"`. Quand il demande de « corriger ses writings », Claude les corrige ici, dans la conversation, et enregistre la correction en base. Il n'y a **pas** d'appel à l'API Claude dans l'appli.

**Toujours travailler sur la production** (`--prod`) : c'est là que le site en ligne écrit.

1. Lire les writings en attente :
   ```bash
   npx convex run writings:listPending --prod
   ```
2. Pour chacun, corriger en 3 couches :
   - `translation` : chaque passage écrit en français, traduit de la façon la plus naturelle.
   - `mistake` : fautes d'orthographe et de grammaire (mauvais mot inclus).
   - `natural` : phrases correctes mais maladroites, reformulées comme un anglophone le dirait.
   - `detail` (descriptions de photo uniquement, voir plus bas) : ce qui se voit sur la photo et que l'utilisateur n'a pas décrit. `original` = `""`, `corrected` = une phrase simple à ajouter.
   - **Ponctuation et majuscules : ne jamais en faire un changement** (points, virgules, points-virgules, points d'interrogation, majuscule en début de phrase ou à « I »). On les corrige seulement en silence dans `finalText`.
   Le texte final (`finalText`) est 100 % anglais, simple et naturel, garde le sens et le ton de l'utilisateur, et ses paragraphes. Ne pas l'enrichir ni le rendre plus soutenu (sauf pour une photo : on y ajoute les phrases `detail`, voir plus bas).
3. Chaque changement : `{ type, original, corrected, explanation }`. `original` = le passage exact tel qu'écrit, `corrected` = sa version dans le texte final, `explanation` = **une phrase courte en anglais**, simple, qui explique la règle ou la raison. Un changement par erreur (ne pas regrouper plusieurs fautes différentes dans un même changement).
4. Écrire le JSON dans un fichier du scratchpad (jamais dans le projet), puis :
   ```bash
   npx convex run writings:saveCorrection "$(cat /chemin/vers/correction.json)" --prod
   ```
   avec `{ "id": "...", "finalText": "...", "changes": [...] }`. `saveCorrection` ne touche jamais aux notes de l'utilisateur.
5. Relire avec `npx convex run writings:get '{"id":"..."}' --prod` puis donner à l'utilisateur le lien `https://english-practice-sage.vercel.app/writing/<id>`.

## Descriptions de photo (page `/picture`)

Ce sont des writings avec un champ `picture` ; `listPending` renvoie alors `pictureFile` (ex. `public/pictures/cafe.jpg`). **Toujours ouvrir l'image avec Read avant de corriger.** En plus des 3 couches :
- un objet mal nommé (mauvais mot) → `mistake`, avec le bon mot ;
- 2 à 6 changements `detail` pour les objets, actions, couleurs, ambiance ou sentiments importants qui manquent (`original: ""`).
- Le `finalText` d'une photo est une **description complète** : le texte corrigé de l'utilisateur, puis **toutes** les phrases `detail` ajoutées à la suite (mot pour mot), en un texte fluide et simple.

# Données

- Photos à décrire : `data/pictures/pictures.json` + `public/pictures/`.

- Vocabulaire : `data/vocab/<thème>.json` + photos dans `public/vocab/<thème>/`, déclarés dans `convex/seed.ts`.
- Sujets de writing : `data/writing/subjects.json`.
- Après tout ajout : `npx convex run seed:run` (dev) puis `npx convex run seed:run --prod`.
