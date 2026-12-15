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
   - **Ponctuation et majuscules : ne jamais en faire un changement** (points, virgules, points-virgules, points d'interrogation, majuscule en début de phrase ou à « I »). On les corrige seulement en silence dans `finalText`.
   Le texte final (`finalText`) est 100 % anglais, simple et naturel, garde le sens et le ton de l'utilisateur, et ses paragraphes. Ne pas l'enrichir ni le rendre plus soutenu.
3. Chaque changement : `{ type, original, corrected, explanation }`. `original` = le passage exact tel qu'écrit, `corrected` = sa version dans le texte final, `explanation` = **une phrase courte en anglais**, simple, qui explique la règle ou la raison. Un changement par erreur (ne pas regrouper plusieurs fautes différentes dans un même changement).
4. Écrire le JSON dans un fichier du scratchpad (jamais dans le projet), puis :
   ```bash
   npx convex run writings:saveCorrection "$(cat /chemin/vers/correction.json)" --prod
   ```
   avec `{ "id": "...", "finalText": "...", "changes": [...] }`. `saveCorrection` ne touche jamais aux notes de l'utilisateur.
5. Relire avec `npx convex run writings:get '{"id":"..."}' --prod` puis donner à l'utilisateur le lien `https://english-practice-sage.vercel.app/writing/<id>`.

# Correction des descriptions de photo (page `/picture`)

Complètement séparées des writings : table `descriptions`, fonctions `convex/descriptions.ts`, pages `/picture`, `/picture/history`, `/picture/<id>`. Quand l'utilisateur demande de « corriger ses writings » ou « ses descriptions », traiter **les deux** listes.

1. `npx convex run descriptions:listPending --prod` → `{ id, title, pictureFile, original }`.
2. **Ouvrir l'image `pictureFile` avec Read** avant de corriger.
3. Mêmes règles que les writings (3 couches, ponctuation et majuscules jamais listées, un changement par erreur, explication courte en anglais). Un objet mal nommé → `mistake` avec le bon mot.
4. En plus, 2 à 6 changements `detail` pour les objets, actions, couleurs, ambiance ou sentiments importants que l'utilisateur n'a pas décrits : `original` = `""`, `corrected` = une phrase simple.
5. `finalText` = **description complète** : le texte corrigé de l'utilisateur, puis **toutes** les phrases `detail` à la suite, mot pour mot (le site les surligne).
6. `npx convex run descriptions:saveCorrection "$(cat /chemin/vers/correction.json)" --prod`, vérifier avec `descriptions:get`, puis donner le lien `https://english-practice-sage.vercel.app/picture/<id>`.

# Données

- Photos à décrire : `data/pictures/pictures.json` + `public/pictures/`.
- Shadowing : une catégorie de situations par fichier `data/shadowing/<catégorie>.json`, déclarée dans `SHADOWING` de `convex/seed.ts`. Personnages récurrents dans `data/shadowing/characters.json` (famille Miller à la maison, Max et le collège Jefferson à l'école ; `categories`, `gender`, `voice`, `pitch`) : toute nouvelle scène utilise ces personnages et garde leur caractère. Chaque scène : `scene` (la situation), `dialogue` (répliques `line` avec `speaker`, `text`, `alternatives` = 1 à 3 autres façons naturelles de le dire, et actions `action`), `takeaway` (`object` / `adjective` / `phrasal` / `expression` / `grammar`, avec `explanation` et `example` tiré du dialogue). Anglais américain parlé, niveau B2-C1 : pas de vocabulaire évident dans le takeaway, phrasal verbs et chunks seulement quand c'est naturel.

- Vocabulaire : `data/vocab/<thème>.json` + photos dans `public/vocab/<thème>/`, déclarés dans `convex/seed.ts`.
- Sujets de writing : `data/writing/subjects.json`.
- Après tout ajout : `npx convex run seed:run` (dev) puis `npx convex run seed:run --prod`.
