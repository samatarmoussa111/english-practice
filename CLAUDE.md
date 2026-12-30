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

# Daily translation (page `/translation`)

L'utilisateur traduit en anglais des phrases françaises, une par une. Table `translations`, fonctions `convex/translations.ts`. La liste **New** contient toujours 5 phrases (`new` = à traduire, `pending` = traduite, en attente). Les phrases ajoutées par l'utilisateur sont `queued` jusqu'à la prochaine préparation. Quand il demande de « corriger ses traductions » (ou ses writings), traiter aussi cette liste.

1. `npx convex run translations:listPending --prod` → `{ id, french, translation }`.
2. Pour chaque phrase, écrire `{ "id", "correction" }` dans un fichier du scratchpad, puis `npx convex run translations:saveCorrection "$(cat …)" --prod`. La correction est **entièrement en anglais** (aucun mot de français, même pour citer la phrase de départ) :
   - `perfect` : `true` s'il n'y a aucun changement. `finalText` : la version corrigée (ou la traduction telle quelle si elle est parfaite).
   - `challenge` `{ title, explanation }` : la difficulté de la phrase et comment l'anglais la rend. On peut dire si l'utilisateur a évité le piège.
   - `changes` : `translation` / `mistake` / `natural`, `{ type, original, corrected, explanation }`, une explication courte par changement. **Ne jamais compter l'écriture** : ponctuation, majuscules, traits d'union, mot en un ou deux morceaux (week-end / weekend), orthographe UK ou US.
   - `alternatives` : passage par passage (`part` = le passage de la version corrigée), d'autres façons naturelles en anglais américain parlé, `{ text, note? }`. **Seulement si elles existent vraiment** ; sinon ne pas mettre le passage.
   - `worthKnowing` `{ title, explanation, examples? }` : ce qu'un vrai prof ferait remarquer (nuance de sens, faux ami, mot plus juste, usage américain). Seulement si c'est intéressant, pas de remplissage, et jamais pour des choses évidentes à ce niveau.
   - `score` `{ meaning, grammar, natural }` sur 100 (poids 40/30/30) : grammar ≈ −10 par faute (moins pour une faute légère), natural ≈ −10 à −20 par tournure pas naturelle, meaning baisse si un passage est mal compris, oublié ou laissé en français.
   - Dans `explanation`, `**gras**` pour les mots clés et `*italique*` pour les exemples.
3. Ensuite, compléter New : `npx convex run translations:prepareNew --prod` (fait entrer les phrases de l'utilisateur) → `{ toGenerate, used }`. Générer `toGenerate` phrases françaises puis `npx convex run translations:addGenerated '{"sentences":[...]}' --prod`.
   - Niveau intermédiaire tirant vers avancé, phrases **courtes et naturelles** du quotidien, jamais déjà dans `used`.
   - **Un seul point difficile par phrase**, et des difficultés variées : un verbe dont la traduction ne se devine pas, un adjectif, un objet du quotidien, une expression ou un chunk, un temps (conditionnel, causatif, present perfect…).
4. Donner les liens `https://english-practice-sage.vercel.app/translation/<id>`.

# Grammar use (page `/grammar`)

Contenu dans `lib/grammar.ts` : temps (Present, Past, Future) → structures → sujets. Rien en base, rien à corriger.

- **Present** = 4 structures, 7 patterns, 4 formes (+, −, ?, −?) : BE (+ something, + doing + something), HAVE (+ something, + done + something, + been doing + something), DO (+ something), MODALS (can, could, may, might, should, must, have to, would + do + something). Un ordre (*Close the door*) = un pattern sans sujet. *I am going to* ira dans Future.
- **Un sujet** = une histoire (environ 200 mots) + un dialogue (environ 15 répliques) entre les personnes de l'histoire, qui se parlent dans la scène. **Pas de débat, pas de collègues qui commentent l'histoire** : l'utilisateur trouve que ça fait trop IA. L'utilisateur choisit les sujets. **Écrire le texte dans la conversation et attendre sa validation avant de l'ajouter au site.**
- **Ingrédients**, à piocher et jamais à cocher : les patterns de la structure sous différentes formes, du vocabulaire réutilisable de niveau intermédiaire tirant vers avancé (adjectifs, verbes, objets), relatives, conditionnels, causatifs, *I wish / I hope*, verbes irréguliers, *kind of, feel like, so that, as long as*, verbes pronominaux, phrasal verbs, adverbes naturels.
- **Règle la plus importante : l'anglais reste naturel** (américain parlé, simple, pas scolaire). Ne jamais tout caser dans un même texte ; la variété se fait d'un sujet à l'autre, donc relire les sujets existants pour varier. La structure domine sans être la seule.
- **Vocabulaire concret du quotidien** : mettre dans chaque sujet des mots que les natifs utilisent chez eux tous les jours pour décrire des gestes, des objets et leur état (*wrench, bucket, tighten, mop up, soaked, cramped*), seulement s'ils viennent naturellement, et différents d'un sujet à l'autre.
- **Éviter les recettes d'IA** : varier la forme d'un sujet à l'autre, et ne jamais reprendre un prénom déjà utilisé dans `lib/grammar.ts` (éviter aussi les prénoms réflexes comme Marcus ou Nina). Parfois, pas de prénom du tout (*my neighbor*).
- Pas de pièges, pas d'audio, rien de surligné.
- Sélectionner un passage l'envoie dans My catches (`components/catchable.tsx`).

# My catches (page `/catches`)

L'utilisateur note une phrase, un mot ou une structure entendu(e) en anglais (`text`) + une note optionnelle (`note`, pourquoi il la garde). Claude écrit la fiche. Table `catches`, fonctions `convex/catches.ts`. Quand il demande de « corriger ses writings » ou de remplir ses catches, traiter aussi cette liste.

1. `npx convex run catches:listPending --prod` → `{ id, text, note?, source? }`. `source` `{ title, href, context }` = passage sélectionné dans une story de Grammar use ; `context` est le paragraphe d'où il vient : s'en servir pour le sens exact.
2. Pour chacun, écrire `{ "id", "card" }` dans un fichier du scratchpad, puis `npx convex run catches:saveCard "$(cat …)" --prod`. **Tout en anglais simple et naturel, sauf `french`** :
   - `title` : la forme à retenir et à réutiliser (*might as well + verb*), pas forcément la phrase entendue. Si l'utilisateur a mal entendu ou mal écrit, retrouver la vraie phrase, la mettre ici et le signaler dans `goodToKnow`.
   - `meaning` : le sens et le ton, en une à trois phrases courtes.
   - `build` (optionnel) : comment construire la structure. À omettre pour un simple mot ou une phrase figée.
   - `situations` `[{ title, context, example }]` : les cas du quotidien où il a le plus de chances de s'en resservir, bien différents les uns des autres. 3 ou 4 en général (voir « Sans note » pour un mot). `example` sans guillemets (le site les ajoute).
   - `goodToKnow` (optionnel) : ton, registre, piège, usage américain. Seulement s'il y a vraiment quelque chose à signaler, pas de remplissage.
   - `french` `{ equivalent, direct, examples: [{ english, french }] }` : **l'équivalent naturel**, ce qu'un francophone dirait vraiment dans la même situation, pas une traduction. Si la traduction est directe, presque mot à mot, la donner et mettre `direct: true`. `examples` : 1 ou 2 exemples repris des `situations`.
   - **La note guide la fiche** : s'il ne sait pas quand le dire, insister sur les situations ; s'il ne comprend pas la construction, insister sur `build`. Elle peut être en français ; la fiche reste en anglais.
   - **Sans note**, l'utilisateur attend ceci :
     - **Un mot** → une vraie entrée de dictionnaire, en simple : `meaning` donne la nature du mot (*adjective*, *verb*…) et son sens dans le passage, puis ses autres sens courants s'il en a. `situations` = ses utilisations les plus courantes, une par contexte (3 ou 4) : les contextes concrets, et **les contextes abstraits ou figurés s'il peut en décrire** (*a heavy bag*, puis *a heavy topic*). Mettre dans les exemples les mots qui l'accompagnent souvent. Ne pas inventer de sens abstrait s'il n'existe pas.
     - **Une expression** → `meaning` donne sa signification et le ton, `situations` ses utilisations les plus courantes, avec des exemples naturels du quotidien.
   - `**gras**` et `*italique*` possibles dans `meaning`, `build`, `context` et `goodToKnow` seulement.
3. Lien : `https://english-practice-sage.vercel.app/catches/<id>`.

# Learn English with books (page `/books`)

L'utilisateur donne le texte d'une page de son livre ; Claude relève ce qui est utile et écrit les explications. Tables `books` et `bookPages`, fonctions `convex/books.ts`.

- **Le livre est protégé par le droit d'auteur et le dépôt GitHub est public** : le texte d'une page ne va **jamais** dans le projet, seulement dans un fichier du scratchpad puis en base. Ne jamais fournir soi-même le texte du livre. La partie s'ouvre avec le code `BOOKS_CODE` (variable Convex, 8 caractères minimum), choisi et saisi par l'utilisateur : ne pas le demander ni le lire.

1. `npx convex run books:overview '{"slug":"atomic-habits"}' --prod` → pages en ligne, expressions déjà expliquées et passages retirés par l'utilisateur (`removed`). Nouveau livre : `books:saveBook` `{ slug, title, author }`.
2. Écrire `{ slug, number, blocks, notes }` dans un fichier du scratchpad, puis `npx convex run books:savePage "$(cat …)" --prod` (remplace la page si le numéro existe).
   - `blocks` `[{ text, heading? }]` : le texte fidèle de la page, un bloc par paragraphe.
   - `notes` : une par passage souligné. `block` = position du paragraphe, `passage` = texte exact, sans chevauchement. S'il apparaît plusieurs fois dans le bloc, donner aussi `start` (position du premier caractère). `marker: true` = **phrase entière** : une ampoule à la fin au lieu d'un soulignement ; elle peut contenir des mots soulignés.
   - Réécrire une page garde les demandes en attente, et refuse un passage que l'utilisateur a retiré : ne pas le remettre.
3. **Quoi relever** : **à la fin de la page, l'utilisateur doit avoir tout compris**. Il a déjà reproché d'en laisser trop de côté. Relire phrase par phrase, et relever :
   - **chaque mot ou expression difficile** pour un niveau intermédiaire, même médical, technique ou rare (note courte, en disant qu'il suffit de le reconnaître), et les mots simples employés dans un sens moins connu ;
   - **chaque phrase compliquée** (longue, tournure écrite, temps difficile, sous-entendu), avec `marker: true` et `kind` = *sentence* : `meaning` la redit en anglais très simple (*In simple words: …*), `here` éclaire le contexte, `build` la structure ;
   - la grammaire, les prépositions et la culture américaine utiles.
   - Laisser seulement ce qui est évident. Pour une expression déjà vue, une note courte qui y renvoie.
4. **Une note**, en anglais simple et naturel :
   - `title` : la forme à retenir, avec sa préposition (*be no stranger [[to]] something*). `kind` : *phrasal verb*, *adjective*, *grammar*…
   - `meaning` : le sens. `here` (optionnel) : ce que ça veut dire dans ce passage.
   - `build` `{ pattern, examples }` (optionnel) : comment construire. **Insister sur la préposition obligatoire** en l'écrivant `[[to]]` (affichée en couleur) dans `title`, `pattern` et ses exemples, et montrer ce qui la suit (nom, personne, verbe en *-ing*). Si elle change le sens, comparer (*check something* / *check on someone*). Si elle est facultative, le dire. S'il n'y en a pas, ne rien ajouter.
   - `watchOut` (optionnel) : piège, dont celui du français (*depend on*, pas *depend of*). `examples` : 1 à 3 phrases du quotidien. `goodToKnow` (optionnel) : contraire, registre, rappel d'une page précédente. Pas de remplissage.
   - `**gras**` et `*italique*` possibles, sans les imbriquer.
5. **Passages choisis par l'utilisateur** (sélectionnés sur le site) : `npx convex run books:listPending --prod` → `{ slug, number, block, start, passage, context }`. Pour chacun, écrire `{ slug, number, note }`, avec `block`, `start` et `passage` recopiés tels quels, puis `npx convex run books:saveNote "$(cat …)" --prod`. Un mot ou une expression → une note comme au point 4 ; une phrase → comme une phrase compliquée du point 3. À traiter aussi quand il demande de « corriger ses writings ».
6. Lien : `https://english-practice-sage.vercel.app/books/<slug>/<page>`.

# Données

- Photos à décrire : `data/pictures/pictures.json` + `public/pictures/`.

- Vocabulaire : `data/vocab/<thème>.json` + photos dans `public/vocab/<thème>/`, déclarés dans `convex/seed.ts`.
- Sujets de writing : `data/writing/subjects.json`.
- Après tout ajout : `npx convex run seed:run` (dev) puis `npx convex run seed:run --prod`.
