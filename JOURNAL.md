# Journal de conception : Weather Chat (cas technique Newable)

Trace des échanges, des recommandations et des décisions prises pendant la préparation du cas technique. À tenir à jour à chaque nouvelle discussion ou décision. On ajoute en bas ; les entrées passées ne sont jamais réécrites. Si une décision est remplacée, on la marque comme telle dans le registre.

---

## Registre des décisions

| # | Date | Sujet | Décision | Statut |
|---|---|---|---|---|
| D1 | 2026-12-06 | Framework | Next.js (App Router), TypeScript strict | Validée |
| D2 | 2026-12-06 | UI chat | assistant-ui + shadcn | Validée |
| D3 | 2026-12-06 | LLM | AI SDK v7 + Anthropic, `claude-sonnet-5-5` par défaut | Validée |
| D4 | 2026-12-06 | Données météo | Open-Meteo (Geocoding, Forecast, Archive) | Validée |
| D5 | 2026-12-06 | Graphiques | Recharts (shadcn `chart`), chargé à la demande | Validée |
| D6 | 2026-12-06 | Forme des outils | Un seul outil `get_weather_chart`, avec spécification de graphique | **Remplacée par D9**, puis reprise sous une forme proche par **D13** |
| D7 | 2026-12-06 | Auth + persistance | Clerk + Assistant Cloud | **Remplacée par D8** |
| D8 | 2026-12-06 | Auth + BDD | Supabase (Auth email/mot de passe, Postgres + RLS) | Validée |
| D9 | 2026-12-06 | Orchestration des outils | AI SDK **Code Mode** : outils `geocode`, `getWeather`, `showChart` appelables uniquement depuis `code_mode` | **Remplacée par D13** |
| D10 | 2026-12-06 | Runtime assistant-ui | Runtime custom : `useRemoteThreadListRuntime` + `RemoteThreadListAdapter` + `ThreadHistoryAdapter` (`withFormat`) sur Supabase | **Modifiée par D14** (l'adapter d'historique devient en lecture seule) |
| D11 | 2026-12-06 | Stockage de la météo | **Pas de table météo dans Supabase**. Appel direct à Open-Meteo, avec le cache HTTP de Next | Validée |
| D12 | 2026-12-06 | Format du plan | `PLAN.md` en étapes, chacune avec tâches, tests, sortie et limites, à destination de l'IA qui développe | Validée |
| D13 | 2026-12-06 | Outils | **Pas de Code Mode.** Outils classiques : un outil serveur `show_weather_chart` (lieux, dates, variables en liste blanche, agrégation, type de graphique). Le serveur construit le `ChartSpec` | Validée |
| D14 | 2026-12-06 | Persistance | **Côté serveur** : le client n'envoie que le dernier message ; `/api/chat` recharge l'historique depuis Supabase, enregistre le message utilisateur, puis le message de l'assistant dans `onEnd` (+ `consumeStream`). Routes threads conservées, messages en lecture seule. Sous réserve du spike (étape 0) | Validée |
| D15 | 2026-12-06 | Schéma | PK `messages (thread_id, id)` | Validée |
| D16 | 2026-12-06 | Rendu markdown | Pas de HTML brut (`rehype-raw` interdit), images désactivées, filtre d'URL par défaut, liens `noopener noreferrer nofollow` | Validée |
| D17 | 2026-12-06 | Coût et quota | v1 : inscriptions fermées + compte de démo, plafonds par requête, consommation enregistrée dans `usage_events` (ajout seul). Quota par utilisateur prévu plus tard, sans changement de schéma | Validée |
| D18 | 2026-12-06 | Branches | L'édition et la régénération créent des **branches** (pas d'historique linéaire) : le client envoie `parentId`, le serveur reconstruit la branche en remontant `parent_id` (`branchUpTo`) après avoir vérifié que le parent appartient au thread | Validée (remplace « historique linéaire v1 » de D14) |
| D19 | 2026-12-06 | Stockage provisoire | Stockage **en mémoire** derrière l'interface `ChatRepo` jusqu'à l'étape Supabase (pas de Docker en local, pas encore de projet Supabase) | **Remplacée par D21** |
| D20 | 2026-12-06 | Pièces jointes | Seuls les types lus par Anthropic sont acceptés (JPEG, PNG, GIF, WebP, PDF) : filtre dans le sélecteur de fichiers (adaptateur custom) et refus `415` côté serveur, avec un message en texte simple affiché dans le fil | **Modifiée par D44** (fichiers non conservés en base) |
| D21 | 2026-12-06 | Accès à Supabase | **supabase-js (`@supabase/ssr`) avec la session de l'utilisateur, pas Prisma.** Repo `createChatRepo(supabase)` créé à chaque requête, la RLS fait le contrôle d'accès. Clé *publishable* (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), jamais `service_role` | Validée |
| D22 | 2026-12-06 | Connexion | Connexion et déconnexion en **Server Actions** (client serveur, cookies), `proxy.ts` (ex-middleware de Next 16) rafraîchit la session avec `getClaims()` et redirige vers `/login`. Pas de client Supabase dans le navigateur | Validée |
| D21 | 2026-12-06 | Design system | Identité visuelle de **Newable** reprise de newable.energy (tokens shadcn/Tailwind v4 : crème, vert ink, ambre signal ; Space Grotesk, DM Sans, JetBrains Mono ; rayon 0,5 rem ; ombres teintées). Rail latéral en îlot ink, UI en français, logo Newable. Geste signature : traçabilité (provenance en mono) et hachures ambre pour la partie prévision des graphiques. Documenté dans `PRODUCT.md` et `DESIGN.md` | Validée |
| D22 | 2026-12-06 | Organisation des styles | Une seule source de valeurs : `app/styles/tokens.css`. `app/globals.css` ne fait que le branchement (`var(--…)` vers les utilitaires Tailwind, utilitaire sémantique `text-data`, styles de base), les polices sont dans `app/fonts.ts` et la palette des graphiques côté TS dans `lib/chart/palette.ts` (références `var(--chart-n)`). Un test échoue si une couleur brute apparaît ailleurs | Validée |
| D23 | 2026-12-06 | Variante de bouton `emphasis` | Action principale d'une zone (« Nouvelle conversation » dans le rail) : toujours plein (`bg-foreground` + `text-foreground-inverse`), léger zoom (2 %) au survol, désactivé sous `prefers-reduced-motion`. Variante de `Button`, réutilisable, pas une liste de classes ad hoc. Nouveau token `--foreground-inverse` (crème sur la page, ink dans le rail) pour que la même variante marche des deux côtés. Pas d'ambre (règle « The Sun Is Rare ») | Validée |
| D24 | 2026-12-06 | Titre des conversations | **Généré par un LLM côté serveur** : `POST /api/threads/[id]/title` lit le premier message utilisateur **depuis Supabase** (jamais depuis le corps de la requête), demande 2 à 6 mots à `claude-haiku-5-5` (500 caractères en entrée, 30 jetons en sortie), enregistre le titre et la consommation dans `usage_events`. Pas d'appel si le thread a déjà un titre. Repli : 40 premiers caractères de la question si le modèle échoue | Validée (remplace « titre = 40 premiers caractères » du plan) |
| D25 | 2026-12-06 | Questions de relance | Après chaque réponse terminée, **0 à 3 questions** proposées par `claude-haiku-5-5` (`POST /api/threads/[id]/suggestions`). Le client n'envoie que l'id du message ; le serveur relit la branche dans Supabase (6 derniers messages, 600 caractères chacun, 150 jetons en sortie). Le modèle peut répondre `NONE` : rien ne s'affiche. Pas de stockage ; consommation dans `usage_events`. Toute erreur donne une liste vide | Validée |
| D26 | 2026-12-06 | Fenêtre de dates | **Pas d'Archive API** : seule la Forecast API est utilisée (J−92 à J+16). Une période plus ancienne est refusée (`TOO_OLD`, « impossible d'obtenir la météo aussi ancienne »), comme une période au-delà de J+16 (`OUT_OF_RANGE`) | Remplacée par D41 |
| D27 | 2026-12-06 | Horaire ou journalier | **Claude choisit.** Le serveur ne corrige que l'impossible (`temperature_max`/`_min` n'existent qu'en journalier) et sous-échantillonne au-delà de 500 points | Validée |
| D28 | 2026-12-06 | Passé et prévision | Le `ChartSpec` porte `forecastFrom` ; la partie prévision reçoit les hachures ambre. Légende « passé » et non « mesuré » : les jours passés de la Forecast API sont des analyses de modèle, pas des relevés | Validée |
| D29 | 2026-12-06 | Fuseaux horaires | `timezone=auto` pour chaque lieu, axe en heure locale de chaque lieu, fuseau indiqué dans la légende s'ils diffèrent | Validée |
| D30 | 2026-12-06 | Axes et échelles | Chaque graphique trace ses axes et leurs échelles : lignes d'axe, graduations aux valeurs rondes, repère par jour (et toutes les 6 h en horaire), titre d'axe avec unité et fuseau, axe droit à la couleur de sa série, bascule passé / prévision écrite sur le graphique. Règle « Readable Scale » dans DESIGN.md | Validée |
| D31 | 2026-12-06 | Comparaison de périodes | L'outil prend `periods` : 1 ou 2 plages **de même durée** (dans J−92 à J+15) au lieu d'une plage unique. Le serveur aligne les deux par rang de jour et calcule les moyennes et l'écart. Rendu : trois chiffres avant / après / écart, courbes superposées, écart ombré | Validée (recommandation acceptée) |
| D32 | 2026-12-06 | Bande min–max | Nouveau type `range` : pour la température sur plusieurs jours, une bande min–max par jour avec la moyenne en trait (forme des bulletins météo), au lieu d'une courbe horaire en zigzag. Température seule, journalier. Claude garde `line` horaire pour « heure par heure » | Validée |
| D33 | 2026-12-06 | Mobile | Sous 480 px de large (taille du conteneur) : un repère sur deux en X, titres d'axes courts, légende et chiffres empilés, infobulle au toucher, graphique de 220 px | Validée |
| D34 | 2026-12-06 | Accessibilité des graphiques | `aria-label` tiré du résumé, navigation au clavier entre les points (infobulle qui suit, anneau de focus), bouton « Voir les données » qui déplie le tableau des valeurs | Validée |
| D35 | 2026-12-06 | Fenêtre réelle d'Open-Meteo | Vérifié sur l'API : la Forecast API accepte jusqu'à **J+15** (16 jours, aujourd'hui compris) et non J+16. Les valeurs passées peuvent être nulles avant environ J−69 selon le lieu : le serveur retire les séries vides, ajoute « pas de données avant le … » à la légende, et renvoie `NO_DATA` si rien ne reste | Appliquée |
| D36 | 2026-12-06 | Route et erreurs de l'outil | `streamText` tourne dans `createUIMessageStream` pour que l'outil écrive la partie `data-chart` dans le flux ; `consumeSseStream` garde `onEnd` actif si l'onglet se ferme. `redactToolErrors: false` : toute erreur de l'outil est d'abord convertie en `WeatherError` au message sûr (« CODE: message »), que le modèle explique et que l'UI titre selon le code | Appliquée |
| D37 | 2026-12-06 | Rendu des graphiques | Recharts **directement**, sans le composant shadcn `chart` : le `ChartSpec` porte déjà couleurs (`var(--chart-n)`), unités et libellés, la couche de config de shadcn n'apporterait rien. Branchement sans toucher aux fichiers générés : `makeAssistantDataUI` pour les parties `chart`, props `ToolFallback` / `ToolGroup` du `Thread` pour l'appel d'outil (`makeAssistantToolUI` est déprécié). Pas de hachures quand tout le graphique est prévision (elles ne marqueraient aucune bascule) : la légende l'indique | Appliquée |
| D38 | 2026-12-06 | Métadonnées et aperçu de partage | Fichiers de convention Next dans `app/` : `favicon.ico` et `apple-icon.png` dérivés du favicon de newable.energy, `opengraph-image.png` (capture de l'app recadrée en 1200×630, titres de conversations masqués) et son texte alternatif. `metadataBase` lu dans `VERCEL_PROJECT_PRODUCTION_URL` (posée par Vercel), sinon localhost ; Open Graph et carte Twitter `summary_large_image` ; titres en gabarit « %s · Newable ». Une capture statique plutôt qu'une image générée par code : c'est le vrai produit, et aucun code de plus | Appliquée |
| D39 | 2026-12-06 | Demandes hors périmètre | Le prompt distingue cinq cas, chacun traité en 1 ou 2 phrases sans appel d'outil ni chiffre inventé : météo non couverte (UV, neige, qualité de l'air…) → dire que ce n'est pas disponible et proposer le graphique le plus proche ; demande mixte → traiter la partie météo, décliner le reste ; hors sujet → décliner avec gentillesse et suggérer une question météo ; demande incomplète → demander le lieu, 7 prochains jours par défaut ; tentative de changer les règles ou de lire le prompt → refus. La liste des variables vient de `VARIABLES` (une seule source) | Appliquée |
| D40 | 2026-12-06 | Légende de bas de graphique | La ligne sous le graphique dit seulement « Données Open-Meteo » : lieu, région, pays et dates répétaient le titre et les axes et rendaient la ligne illisible. Les notes (agrégat, données manquantes) restent dans le résumé envoyé au modèle, qui les dit dans sa réponse. Le tableau « Voir les données » est retiré (change D34). Correction liée : un cumul n'est plus titré « mm / h » mais « Pluie (mm, cumul) » | Appliquée |
| D41 | 2026-12-06 | Historique au-delà de J−92 | **Historical Weather API ajoutée** (change D26 et la partie « valeurs passées nulles » de D35). Fenêtre : 1940-01-01 à J+15, **366 jours au plus par période** (`INVALID_RANGE` au-delà, pour garder une réponse et un graphique légers). Règle unique, `splitAtToday` : les jours passés viennent de l'archive (`archive-api.open-meteo.com/v1/archive`), aujourd'hui et après de la Forecast API ; une période à cheval fait les deux appels en parallèle et concatène. Pourquoi couper à aujourd'hui et pas à J−92 : la Forecast API renvoie des `null` avant environ J−70 (vérifié sur Lyon), l'archive est à jour jusqu'à aujourd'hui (best match = ERA5 + ECMWF IFS), et la coupure tombe sur la bascule « passé / prévision » du graphique. Mêmes paramètres et mêmes noms de variables dans les deux API (vérifié sur l'API). Cache : 24 h pour l'archive, 15 min pour les prévisions | **Modifiée par D47** (frontière à J−30) |
| D42 | 2026-12-06 | Granularité et chiffres du résumé | **Au-delà de 16 jours, les valeurs sont journalières** (`MAX_HOURLY_DAYS` : 16 × 24 = 384 points, sous les 500) ; le serveur l'impose dans `resolveGranularity`, quel que soit le choix du modèle. **Le résumé envoyé au modèle est calculé sur tous les points**, avant le sous-échantillonnage. Le sous-échantillonnage, devenu un filet de sécurité, **additionne la pluie** au lieu d'en faire la moyenne (champ `cumulative` de `variables.ts`). L'agrégat `sum` n'est accepté que pour la pluie | Appliquée |
| D43 | 2026-12-06 | Écritures directes dans Supabase | La RLS isole les utilisateurs entre eux, pas l'utilisateur de lui-même : avec sa session et la clé publique, il peut écrire dans ses propres `messages` et `usage_events` via l'API REST. Accepté pour la v1 (l'impact se limite à ses propres fils). **Contrainte `CHECK` : tokens jamais négatifs**, pour qu'une fausse ligne ne puisse pas annuler la consommation réelle et contourner le futur quota. Évolution : écrire via une fonction `security definer` et retirer le droit d'insertion sur les tables | Appliquée |
| D44 | 2026-12-06 | Pièces jointes en base | **Les fichiers joints ne sont pas enregistrés** (change D20) : le modèle les reçoit avec le message envoyé, la base garde à la place `[Pièce jointe non conservée : nom]` (`withoutFiles`). Raison : une data URL base64 de plusieurs Mo était rechargée avec le fil et renvoyée au modèle à chaque tour suivant | Appliquée |
| D45 | 2026-12-06 | Fenêtre de dates à plusieurs fuseaux | La fenêtre est vérifiée avec **la date locale la plus en retard** parmi les lieux (celle dont les prévisions s'arrêtent le plus tôt), et non plus celle du premier lieu : sinon une date valable à Tokyo était refusée par l'API pour Honolulu (`UPSTREAM_ERROR` au lieu de `OUT_OF_RANGE`) | Appliquée |
| D46 | 2026-12-06 | En-têtes de sécurité | Sur toutes les réponses : `frame-ancestors 'none'` + `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`. **Pas de CSP sur les scripts** : il faudrait un nonce par requête et un rendu dynamique de chaque page, pour peu de gain, le texte du modèle étant déjà rendu sans HTML (D16) | Appliquée |
| D47 | 2026-12-06 | Passé récent et appels réseau | **Les 30 derniers jours viennent de la Forecast API**, l'archive ne sert qu'au-delà (`splitBySource`, change D41). Constaté au test Playwright : `archive-api.open-meteo.com` a dépassé 7 fois le délai de connexion (10 s), et 8 graphiques sur environ 60 ont échoué (`UPSTREAM_ERROR`) alors que la Forecast API répondait ; depuis D41, même « cette semaine » ou « hier » dépendaient de l'archive. La Forecast API a des valeurs réelles sur environ 70 jours (D41), 30 laissent une marge. Chaque appel a un **délai de 8 s et une seule nouvelle tentative** sur erreur réseau ou délai dépassé ; une erreur HTTP n'est pas retentée (l'API a répondu). La bascule « passé / prévision » du graphique reste à l'heure courante : elle ne dépend pas de la source | Appliquée |
| D48 | 2026-12-06 | Message trop long | **Le composer s'arrête à 2000 caractères** (`maxLength`, aussi sur l'édition d'un message), avec une seule constante `MAX_MESSAGE_LENGTH` (`lib/chat/limits.ts`) partagée avec la route. Constaté au test : après un 413, le client gardait le message refusé comme parent, alors que le serveur ne l'avait jamais enregistré ; le message suivant recevait `400 Unknown parent` et la conversation se vidait. Le 413 du serveur reste en filet de sécurité. Écarté : retirer le message refusé de l'arbre côté client, ce qui demande de toucher au runtime assistant-ui | Appliquée |
| D49 | 2026-12-06 | Consignes du prompt (langue, lieux, semaine) | Quatre règles, constatées au test Playwright puis vérifiées sur les mêmes questions : **titre du graphique dans la langue du dernier message**, écrit aussi dans la description du champ `title` (le modèle lit le schéma au moment d'écrire le titre : 3 titres français sur 3 pour une question en anglais) ; **rien avant l'appel d'outil** (en espagnol, le raisonnement sur les dates s'affichait, collé à la réponse) ; **noms de lieux en anglais ou en alphabet latin** (le géocodeur ne trouvait pas « Москва ») ; **« cette semaine » = lundi à dimanche de la semaine en cours, même un dimanche** (le français prenait la semaine en cours, l'anglais et l'allemand les 7 jours suivants) | Appliquée |
| D50 | 2026-12-06 | Une seule définition par chose | Audit de redondance, puis : **code mort retiré** (lecteur audio/vidéo et `surfaces.tsx`, ~850 lignes de validation d'outil dans `tool-fallback.aui.tsx`, icône GitHub, `textarea`, `safeBackgroundImage`/`canPreload`), car les pièces jointes sont limitées aux images et PDF et aucun outil ne demande de validation ; les composants de raisonnement **restent** (Sonnet 5.5 et Haiku 5.5 pensent par défaut, en mode adaptatif). **Routes** : un seul début `requireRepo(req?)` (403 cross-site, 401) et `notFound`/`invalidBody` dans `lib/chat/session.ts`, `RouteContext` de Next pour les paramètres, `MODEL_ID` rejoint `SMALL_MODEL_ID` dans `lib/ai/models.ts` avec `usageEvent()`. **lib** : un schéma pour la granularité et un pour le type de graphique, `parseDay` pour les dates « jour UTC », libellés français regroupés dans `lib/chart/format.ts`, `SOURCE` corrigé (il disait « Forecast from today », faux depuis D47). **Styles** : `tokens.css` en deux couches (palette `--palette-*` où chaque couleur brute n'apparaît qu'une fois, puis tokens sémantiques), piles de polices `--typeface-*` et courbe `--easing-panel` définies une fois, polices de next/font sur `<html>`, utilitaire `chart-card`. Rendu identique (mêmes valeurs) | Appliquée |
| D51 | 2026-12-07 | Page admin de consommation | **Dashboard « classique » retenu** parmi cinq maquettes (rapport du mois, carte d'activité, jauges de quota, budget) : 4 chiffres clés, jetons par jour empilés entrée / sortie (Recharts, chargé à la demande), table des utilisateurs triée par taux de quota avec statut (actif, proche à 80 %, dépassé, suspendu), filtres, recherche sans accents, export CSV. **Données fictives, sans backend** : logique pure dans `lib/admin/usage.ts` (forme d'un regroupement par jour de `usage_events`, testée), données déterministes dans `lib/admin/mock-usage.ts` avec un « aujourd'hui » fixe. Quota **mensuel** (compté depuis le 1er), le reste suit la période choisie. Coût en dollars au **tarif indicatif**, à remplacer par la vraie grille. Page `/admin` protégée par la session (proxy), **sans rôle admin** pour l'instant | Appliquée (maquette) |

---

## Session 1 : cadrage initial (2026-12-06)

**Demande** : écrire un CLAUDE.md / AGENTS.md et un plan de dev « comme le ferait un dev senior », en utilisant assistant-ui.

**Recommandations faites**
- Construire d'abord une tranche verticale complète (prompt, outil, graphique), puis consolider, puis ajouter les bonus, du plus rentable au moins rentable.
- Fixer les contrats (schémas zod) avant de coder.
- Identifier les risques dès le départ :
  - le LLM se trompe sur les dates relatives : date du jour dans le prompt et revalidation côté serveur ;
  - limites d'Open-Meteo : J+16, J−92 puis Archive ;
  - taille des données : résumé seulement pour le modèle, sous-échantillonnage pour le graphique ;
  - géocodage ambigu : afficher le lieu résolu.
- **Un seul outil avec la spécification du graphique**, plutôt que deux outils (récupération puis rendu). Les données ne passent pas par les tokens du LLM : plus rapide, moins cher, et pas d'altération des chiffres.

**Livrables** : `CLAUDE.md`, `AGENTS.md` (lien vers CLAUDE.md), `PLAN.md` v1 (avec script de démo et préparation des questions-réponses).

---

## Session 2 : plan centré sur l'agent, passage à Supabase (2026-12-06)

**Demande** : « juste un plan de dev » pour l'IA qui développe (stack, étapes, comment tester chaque étape, limites), avec Supabase.

**Recommandations faites**
- Chaque étape suit la même structure : objectif, tâches, tests, sortie. On ne passe à l'étape suivante que si tout est vert.
- Supabase :
  - Auth en email et mot de passe, plus simple à démontrer et pas soumis à la limite d'envoi d'emails ;
  - tables `threads` et `messages` avec RLS ;
  - jamais de clé `service_role` dans l'app ;
  - un script de test RLS (l'utilisateur B ne voit pas les données de A).
- Limites à documenter : pause du projet Supabase après 7 jours d'inactivité (le relancer avant la démo), usage non commercial d'Open-Meteo, `maxDuration` sur Vercel.

**Conclusions** : D7 remplacée par D8. Le script de démo et la préparation des questions-réponses sont retirés de PLAN.md.

---

## Session 3 : Code Mode et runtime custom (2026-12-06)

**Demande** : utiliser « la nouveauté Code Mode » (recherche web), et un runtime assistant-ui custom pour gérer les threads et les messages.

**Résultats de la recherche**
- Code Mode : le LLM écrit un programme JS qui appelle les outils, au lieu de faire les appels un par un.
- Plusieurs implémentations : AI SDK (`@ai-sdk/code-mode`), Cloudflare (`@cloudflare/codemode`), TanStack AI.
- Version retenue : celle de l'AI SDK.
  - Package **expérimental**, Node 22+ seulement (pas Edge).
  - Bac à sable QuickJS sans `fetch`, `require` ni système de fichiers.
  - Pas de vérification des types du code généré.
  - Incompatible avec les outils qui demandent une approbation.
  - La doc ne montre que `generateText`.

**Recommandations faites**
- Trois outils appelables **uniquement** depuis `code_mode` : `geocode`, `getWeather`, `showChart`.
- `showChart` écrit une partie `data-chart` directement dans le flux envoyé au client. Le modèle ne reçoit qu'un résumé de 4 Ko au maximum.
- Le LLM choisit la forme du graphique via un `ChartSpec` contraint (couvre le bonus de la consigne).
- **Étape 0, un spike de 30 min**, avec décision go / no-go. En cas d'échec, on revient au seul outil classique (D6).
- Tests déterministes des programmes Code Mode avec `runCodeMode`, sans LLM : cas normal, ville inconnue, boucle infinie, `fetch` interdit, spec invalide.
- Sonnet plutôt que Haiku, parce que le modèle doit écrire du JS correct.
- Runtime custom : `RemoteThreadListAdapter` (threads) et `ThreadHistoryAdapter` avec `withFormat` (messages), montés dans `unstable_Provider`, avec `useChatRuntime` comme runtime de chaque thread.

**Conclusions** : D9 et D10 validées, D6 devient le plan de repli. PLAN.md et CLAUDE.md mis à jour.

**Sources** : [AI SDK Code Mode](https://ai-sdk.dev/docs/ai-sdk-core/code-mode), [@cloudflare/codemode](https://www.npmjs.com/package/@cloudflare/codemode), [TanStack AI Code Mode](https://tanstack.com/blog/tanstack-ai-code-mode), [LeanIX, Code Mode](https://engineering.leanix.net/blog/code-mode/)

---

## Session 4 : stockage de la météo, AI SDK et assistant-ui (2026-12-06)

### Q1. Stocker la météo dans Supabase ou appeler l'API directement ?

**Critères pour trancher**

| Critère | Question à se poser | Ici |
|---|---|---|
| Fraîcheur | Les données changent-elles souvent ? | Les prévisions changent à chaque nouvelle exécution du modèle météo (plusieurs fois par jour). L'archive ne change jamais. |
| Taux de réutilisation | Plusieurs utilisateurs demandent-ils exactement la même chose ? | Faible : n'importe quelle ville et n'importe quelle période. |
| Latence | Combien coûte un appel ? | Open-Meteo répond en environ 50 à 300 ms, et Supabase n'apporterait pas un gain net. |
| Coût et quotas | Risque-t-on de dépasser les limites ? | Environ 10 000 appels par jour en gratuit (non commercial), largement assez pour le cas. |
| Complexité | Que faut-il en plus ? | Table, clé de cache, expiration, invalidation, migrations : du code à défendre pour un faible gain. |
| Besoin métier | A-t-on besoin d'interroger ou de croiser ces données ? | Pas dans le cas. Oui chez Newable en production (croisement avec la consommation des bâtiments). |
| Reproductibilité | Faut-il revoir exactement ce qui a été affiché ? | **Déjà couvert** : les points du graphique sont stockés dans le message (`messages.content`). Recharger un chat ne rappelle pas l'API. |

**Recommandation (D11)** : appel direct à Open-Meteo, avec le **cache HTTP de Next** (`fetch` avec `next.revalidate`) :
- 15 min pour les prévisions ;
- 24 h (ou plus) pour l'archive ;
- clé de cache stable : coordonnées arrondies à 2 décimales et dates normalisées.

C'est le juste niveau : pas de données périmées au-delà de 15 min, pas de code en plus, et l'historique des chats est déjà figé dans Supabase.

**Quand une table météo dans Supabase devient pertinente** (à dire en entretien) :
- usage commercial ou trafic qui dépasse les quotas ;
- croisement avec les données des bâtiments, par exemple une table `weather_daily(site_id, date, variable, value, source, fetched_at)` remplie par une tâche planifiée pour chaque bâtiment suivi, puis calcul des degrés-jours en SQL ;
- archive très sollicitée (données immuables, donc cache permanent sans risque) ;
- besoin d'audit (« quelle prévision avait-on le jour J ? »), qui impose de conserver les versions successives des prévisions.

**Comment mesurer avant de décider** : journaliser chaque appel à Open-Meteo (URL normalisée, latence, présence ou non dans le cache). Si le taux de réutilisation et la latence le justifient, on ajoute la table. Sinon, on n'ajoute rien.

### Q2. Comment l'AI SDK fonctionne avec assistant-ui

```
Navigateur
  assistant-ui (primitives Thread, Composer, MessagePrimitive.Parts)
        ▲ ThreadMessage (format interne d'assistant-ui)
  @assistant-ui/react-ai-sdk : useChatRuntime
        │  encapsule useChat (AI SDK UI) et convertit les UIMessage en ThreadMessage
        │  ajoute : branches, édition, régénération, annulation, liste de threads, adaptateurs d'historique
  AssistantChatTransport ── POST /api/chat (messages + id du thread) ──┐
                                                                       │
Serveur (route Next)                                                   ▼
  AI SDK Core : streamText({ model, system, messages, tools, stopWhen })
        │  boucle multi-étapes : appel du modèle, appel d'outil, appel du modèle…
        ▼
  flux de messages UI (SSE) composé de parties typées :
  text-delta · reasoning · tool-input · tool-output · data-* (ex. data-chart) · finish
        │
        └──► revient dans le navigateur, où useChat reconstruit les UIMessage et assistant-ui les affiche
```

- **L'AI SDK (côté serveur)** parle au fournisseur de LLM, exécute les outils et produit un flux standardisé.
- **L'AI SDK UI (`useChat`)** consomme ce flux et tient l'état des messages (`UIMessage` avec des `parts`).
- **assistant-ui** se branche sur ce flux via `useChatRuntime`. Il apporte l'UI (des primitives composables), la gestion des threads et la persistance via les adaptateurs. `withFormat` encode les `UIMessage` de l'AI SDK pour les stocker dans `messages.content`.
- En résumé : l'AI SDK s'occupe du **cerveau et du transport** ; assistant-ui s'occupe de l'**UI et de l'état des conversations**.

### Q3. Avantages de l'AI SDK

- **Indépendant du fournisseur** : passer d'Anthropic à OpenAI ou Mistral se fait en changeant une ligne (`model`). Le code des outils et le streaming ne bougent pas.
- **Outils typés** avec zod : un seul schéma sert à la description pour le LLM, à la validation à l'exécution et aux types TS.
- **Protocole de streaming standard** composé de parties typées (texte, raisonnement, outils, data), consommé tel quel par assistant-ui.
- **Boucle d'agent intégrée** (`stopWhen`, plusieurs étapes), sans orchestration à écrire.
- **Parties `data-*` personnalisées**, qui permettent d'envoyer les graphiques au client sans passer par le modèle.
- **Code Mode**, la recherche d'outils, les sorties structurées.
- **Observabilité** (OpenTelemetry, Langfuse, LangSmith) et utilitaires de test (modèles simulés).
- Recommandé par la consigne, open source, et fonctionne hors Vercel.

**Inconvénients à assumer**
- Les API changent beaucoup d'une version à l'autre (v5 → v7, cassantes).
- L'abstraction prend parfois du retard sur les fonctions propres à un fournisseur.
- Une couche de plus à comprendre et à défendre.

**Alternative** : SDK Anthropic direct. Plus de contrôle, mais il faudrait réécrire le streaming, la boucle d'outils et le protocole UI.

**Conclusions** : D11 validée. Création de ce journal ; CLAUDE.md demande désormais à l'agent de le tenir à jour.

---

## Session 5 : audit du plan face à la consigne (2026-12-06)

**Demande** : audit du plan par rapport à la consigne, avec avantages et inconvénients du point de vue d'un dev senior : sécurité, performance, maintenabilité, évolutions et intégration.

**Constats principaux** (des recommandations, aucune décision n'est encore prise)
- Couverture : toutes les exigences et tous les bonus sont couverts. Le risque principal est le **budget de moins de 4 h** : Code Mode expérimental, runtime custom, Supabase, RLS et déploiement, cela fait beaucoup.
- Proposition d'ordre : déployer dès l'étape 1 et faire le spike Code Mode **sur Vercel** (workers QuickJS en serverless).
- Sécurité :
  - ne pas faire confiance à l'historique envoyé par le client : n'envoyer que le dernier message et recharger l'historique depuis Supabase côté serveur ;
  - persister la réponse de l'assistant **côté serveur** (`onFinish`), et non depuis le client ;
  - PK `messages` en `(thread_id, id)` ;
  - inscriptions fermées ou limite simple par utilisateur, pour protéger la clé Anthropic ;
  - borner la taille de `ChartSpec` (longueur des chaînes, nombre de points avant sous-échantillonnage) ;
  - variables Open-Meteo en `z.enum`.
- Justesse des données :
  - fuseau horaire de l'utilisateur à envoyer par le client (le serveur Vercel est en UTC) ;
  - alignement des séries entre villes de fuseaux différents ;
  - sous-échantillonnage : agréger selon la variable (somme pour la pluie, min/max pour la température) ;
  - `forecast_days=16` inclut aujourd'hui, donc la borne est J+15 : à vérifier ;
  - axe X catégoriel (classement de villes).
- Performance :
  - le cache de données de Next ignore les réponses de plus de 2 Mo (archive en hourly) : forcer `daily` au-delà d'un seuil ;
  - `maxDuration` de 60 s probablement trop juste ;
  - afficher la progression du code pendant sa génération ;
  - éviter la cascade auth → liste des threads → messages.
- Maintenabilité : réduire le runtime custom (accès direct à Supabase sous RLS, ou persistance côté serveur), et garder `lib/weather` indépendant de Code Mode pour que le repli coûte peu.

**Conclusions** : aucune décision modifiée pour l'instant. Les points ci-dessus restent à trancher avec l'utilisateur.

---

## Session 6 : arbitrages après l'audit (2026-12-06)

**Demande** : appliquer la PK `(thread_id, id)` et le markdown sûr ; prévoir dans l'architecture le futur quota ; expliquer l'option B ; valider la persistance côté serveur ; **abandonner Code Mode** au profit d'outils classiques.

**Vérification de la doc** (AI SDK, guide « message persistence »)
- Envoi du seul dernier message : `prepareSendMessagesRequest` sur le transport.
- Côté serveur : `validateUIMessages`, puis `toUIMessageStream({ originalMessages, generateMessageId, onEnd })`. Le guide utilise **`onEnd`**, et non `onFinish`.
- `result.consumeStream()` garantit que `onEnd` s'exécute si le client se déconnecte.
- assistant-ui ne documente **que** la persistance faite par le client (`withFormat.append`). Le `append` de premier niveau n'est pas utilisé par `useChatRuntime`. Rien n'est documenté sur l'envoi du dernier message seul ni sur le champ qui porte l'id du thread. D'où le spike de l'étape 0, avec un repli.

**Option B expliquée**
- On garde les routes `/api/threads` (validation zod, une seule couche d'accès aux données).
- Le client ne fait plus que lire les messages. `/api/chat` est le seul endroit qui écrit : message utilisateur au début, message de l'assistant dans `onEnd`.
- Ce qu'on y gagne :
  - le client ne peut ni fabriquer un faux historique ni écrire n'importe quel JSON en base ;
  - une réponse n'est pas perdue si l'onglet se ferme ;
  - la consommation de tokens est enregistrée au même endroit.
- Ce qu'on y perd : historique linéaire en v1, et un mode d'utilisation d'assistant-ui non documenté (spike).

**Décisions** : D13 à D17 (voir le registre). D9 est remplacée, et D10 modifiée.

**Raisons de D13** : moins de risque (package expérimental, Vercel, JS généré non typé), moins de code à défendre, latence plus faible (le modèle n'écrit pas de programme). On perd les calculs libres, compensés en partie par l'option `aggregate`. Code Mode reste une évolution possible.

**Raisons de D17** : `usage_events` est en ajout seul, sans clé étrangère vers `threads`. L'utilisateur ne peut donc pas remettre son compteur à zéro. Le quota se résumera à une requête SQL et un `429`.

**Livrables** : PLAN.md réécrit (étape 0 devenue un spike de persistance, étape 3 avec l'outil `show_weather_chart`, markdown sûr à l'étape 4, inscriptions fermées à l'étape 5, persistance côté serveur et `usage_events` à l'étape 6, section « Évolution prévue : quota »). CLAUDE.md mis à jour.

---

## Session 7 : initialisation du projet et runtime custom (2026-12-06)

**Demande** : initialiser le repo, assistant-ui et le runtime custom pour pouvoir tester le chat. Les outils météo viendront à l'étape suivante.

**Fait**
- Installation guidée d'assistant-ui (`setup`), avec Anthropic `claude-sonnet-5-5` et le chat en page entière sur `/`. Template par défaut (Next 16, AI SDK 7, `@assistant-ui/ai-sdk`, oxlint et oxfmt), déplacé à la racine ; `git init`.
- Le spike de l'étape 0 est validé **par le code source** d'assistant-ui :
  - `AssistantChatTransport` attend `threadListItem.initialize()` avant chaque envoi et passe le `remoteId` comme `id`, donc pas de course sur le premier message ;
  - le format stocké `ai-sdk/v6` correspond au `UIMessage` sans son `id`. Le serveur peut donc écrire les messages lui-même, et `withFormat.append` ne fait rien.
- `/api/chat` :
  - corps validé par zod `{ id, parentId, message }`, rôle `user` uniquement ;
  - branche rechargée depuis le store, puis `validateUIMessages` ;
  - message utilisateur enregistré ;
  - `streamText` (`instructions`, `maxOutputTokens: 1024`, `stepCountIs(3)`) ;
  - message de l'assistant enregistré dans `onEnd`, avec `consumeStream()`.
- Titre du thread : `generateTitle` prend les 40 premiers caractères du premier message et l'enregistre via `PATCH` avant de rendre la main.
- La garde `request-context.ts` du template (refus des requêtes venant d'une autre origine) est conservée sur toutes les routes qui écrivent.
- Tests : `branchUpTo` (branches, cycle) et l'aller-retour message ↔ ligne ; prompt avec la date du jour.

**Décisions** : D18 (branches) et D19 (stockage en mémoire provisoire).

**Ajout (même session)** : l'envoi d'un fichier `.md` faisait échouer l'appel au modèle (`AI_UnsupportedFunctionalityError: media type text/markdown`). L'adaptateur de pièces jointes par défaut accepte tout (`accept: "*"`) et n'est pas exporté. Correction (D20) : `lib/chat/attachments.ts` est partagé entre le client et le serveur, le client utilise un adaptateur custom, et `/api/chat` répond `415` avec un message lisible.

---

## Session 8 : design system Newable (2026-12-06)

**Demande** : extraire un design system de https://www.newable.energy et l'appliquer au projet et aux documents (PLAN, CLAUDE/AGENTS), avec un style généralisé, comme le ferait un dev senior.

**Extraction** : le site est un thème shadcn sous Tailwind v4. Les tokens viennent directement de sa feuille de style (`:root` et `.dark`) :
- fond crème `oklch(97.4% .01 81.8)` ;
- vert ink `oklch(26.9% .052 165.7)` pour le texte et les surfaces sombres ;
- ambre signal `oklch(80.4% .109 64.3)` ;
- palette de graphiques en 5 teintes, ombres `soft` et `lift` teintées ink, rayon 0,5 rem ;
- polices : Space Grotesk (titres, -0,025em), DM Sans (texte), JetBrains Mono (données).

**Questions posées** (réponses de l'utilisateur) :
- cible : clients de Newable (gestionnaires d'énergie de bâtiments tertiaires), avec une démo au CTO ;
- UI en **français** ;
- **logo Newable** utilisé (fichiers du site, source notée dans `public/brand/SOURCE.md`).

**Appliqué**
- Tokens dans `app/globals.css`. Les polices passent par `next/font` (attention : `@theme inline` n'émet pas `--font-display` comme variable, d'où la référence directe à `--font-space-grotesk`).
- Rail latéral en **îlot ink** : `[data-sidebar="sidebar"]` redéfinit les tokens `muted`, `accent` et `border`, comme les sections `.dark` du site. Il porte le logo blanc et, en pied, la source des données (Open-Meteo) en mono.
- Écran d'accueil en français (titre en Space Grotesk), trois suggestions reprenant les exemples de la consigne, titre du thread dans l'en-tête, libellés des composants traduits, messages d'erreur du serveur en français, favicon Newable.
- Règles retenues :
  - pas d'étiquette au-dessus des titres (le site marketing en utilise, pas l'app) ;
  - l'ambre reste rare : sélection, soulignement de lien, et prévision dans les graphiques.
- Vérification : captures desktop (1440) et mobile (iPhone 13) via Playwright avec le Chrome local, aucun débordement horizontal, titres bien en Space Grotesk, détecteur de design sans alerte.

**Documents** : `PRODUCT.md` (vérité produit), `DESIGN.md` (design system), renvois depuis CLAUDE.md et PLAN.md. L'étape 4 du plan applique désormais les tokens et le geste signature au composant de graphique.

## Session 9 : organisation des styles (2026-12-06)

**Demande** : regrouper la gestion du style dans un ou deux fichiers, que tout le reste importe.

**Recommandation retenue** : séparer les **valeurs** du **branchement**, sans multiplier les fichiers.
- `app/styles/tokens.css` : seul fichier avec des valeurs brutes (couleurs, ombres, rayon, `.dark`, îlot ink du rail). Deux nouveaux tokens : `--selection` et `--scrollbar` (le rail redéfinit ce dernier).
- `app/globals.css` : importe Tailwind et `tokens.css`, mappe les tokens en utilitaires (`@theme inline`), définit l'utilitaire `text-data` (mono, xs, chiffres tabulaires) et les styles de base. Plus aucune valeur `oklch` dedans.
- `app/fonts.ts` : les trois polices `next/font` (Next impose du TypeScript pour elles), exportées en `fontVariables`.
- `lib/chart/palette.ts` : couleurs des séries pour Recharts, en `var(--chart-n)`, donc le thème sombre suit sans code.

**Garde-fou** : `lib/design/no-raw-colors.test.ts` parcourt `app/`, `components/` et `lib/` et échoue sur un hex, un `oklch()`/`rgb()`/`hsl()` ou une teinte de palette Tailwind (`text-blue-500`…) hors de `tokens.css`. Noir et blanc restent permis (voiles des modales). Vérifié avec un fichier sonde volontairement fautif.

**Nettoyage** : `surfaces.tsx` utilisait `text-blue-500` et `text-[11px]`, remplacés par `text-primary` et `text-data` ; le pied du rail utilise `text-data`.

**Écarté** : un fichier TS de tokens générant le CSS (outil de build en plus pour un gain nul ici), ou des CSS modules par composant (contraire au modèle shadcn/Tailwind du projet).

## Session 10 : branchement de Supabase (2026-12-06)

**Demande** : « connecte Supabase au projet en utilisant Prisma », et dire ce qu'il faut dans l'env.

**Discussion sur Prisma** : Prisma se connecte à Postgres en direct (`DATABASE_URL`) avec le rôle `postgres`, qui **contourne la RLS**. On perdait donc l'invariant « RLS sur chaque table, session de l'utilisateur, aucune clé à privilèges ». Il aurait fallu filtrer `user_id` à la main dans chaque requête, ou ouvrir une transaction par requête avec `set local role authenticated` et les claims JWT. Trois options ont été présentées : Prisma avec filtrage dans le code, Prisma avec RLS par transaction, ou rester sur supabase-js. **Choix : rester sur supabase-js (D21).** C'est le plus simple à défendre : une fuite entre utilisateurs exigerait une erreur dans les policies SQL, pas un simple oubli de `where` dans le code.

**Fait (étapes 5 et 6 du plan, partie serveur)**
- `supabase init` : dans `config.toml`, inscriptions fermées (`enable_signup = false`) et `site_url` sur `localhost:3000`.
- Migration `supabase/migrations/20261206000000_chat.sql` : `threads`, `messages`, `usage_events`, index, trigger `touch_thread` (met à jour `updated_at` à chaque message), RLS et policies réservées au rôle `authenticated`, avec `(select auth.uid())` pour que Postgres ne l'évalue qu'une fois par requête.
- `lib/supabase/server.ts` (client lié aux cookies, `getUserId` via `getClaims()`), `lib/supabase/env.ts`, `lib/supabase/types.ts`. Ce dernier est généré par `supabase gen types` depuis le projet lié (`content` y est `NonNullable<Json>`, d'où le cast dans le repo).
- `lib/chat/repo.ts` : `createChatRepo(supabase)` remplace le stockage en mémoire (D19). Nouvelle méthode `recordUsage`, appelée dans `onEnd` avec `result.totalUsage`. `lib/chat/session.ts` : `getUserRepo()`, qui renvoie `null` sans session (la route répond alors `401`).
- Toutes les routes API : `401` sans session ; un thread d'un autre utilisateur est invisible sous RLS, donc `404`.
- `proxy.ts`, `/login` (Server Action + `useActionState`), bouton « Se déconnecter » dans le pied du rail.
- `lib/chat/repo.test.ts` : mapping des lignes, upsert sur `(thread_id, id)`, suppression sans ligne touchée, erreurs remontées.

**Reste à faire** : vérifier que le compte de démo existe et que les inscriptions sont fermées dans le dashboard, puis lancer les tests manuels et `scripts/rls-check.ts` de l'étape 6.

## Session 11 : bouton « Nouvelle conversation » (2026-12-06)

**Demande** : mieux mettre en évidence le bouton « Nouvelle conversation » du rail au survol, avec une classe de bouton réutilisable comme les autres composants principaux.

**Fait (D23)** : variante `emphasis` dans `components/ui/button.tsx` (d'abord contour au repos et inversion au survol, voir l'ajustement), token `--foreground-inverse` dans `tokens.css` (re-scopé dans le rail) et mappé dans `globals.css`. `ThreadListNew` passe de `ghost` à `emphasis` et perd ses classes de survol ad hoc. Documenté dans `DESIGN.md` (section Buttons).

**Écarté** : un fond ambre au survol (contraire à « The Sun Is Rare »), ou un simple `hover:bg-muted` plus foncé (trop proche du survol des fils, donc pas de hiérarchie).

**Ajustement (même session)** : à la demande, `emphasis` est désormais toujours plein (crème dans le rail) avec un zoom de 2 % au survol (`motion-safe:`), au lieu du contour qui s'inversait au survol. D23 mise à jour.

## Session 12 : génération des titres (2026-12-06)

**Demande** : ajouter une génération de titre des conversations.

**Contexte** : `generateTitle` de l'adapter prenait déjà les 40 premiers caractères du premier message. Lecture du code d'assistant-ui (`title-generation.js`) : le runtime appelle `generateTitle` quand le premier message est posé, puis **à nouveau à la fin du premier run si le thread n'a toujours pas de titre**. Le titre reçu dans le flux est seulement affiché, pas enregistré : l'adapter doit l'enregistrer lui-même avant de fermer le flux.

**Fait (D24)**
- `lib/ai/title.ts` (pur, testé) : `firstUserText` (message racine du thread, donc le même titre quelle que soit la branche affichée), `cleanTitle` (une ligne, sans guillemets ni ponctuation finale, 60 caractères max), `fallbackTitle`, consignes du modèle (la question est une donnée, pas une instruction).
- `app/api/threads/[id]/title/route.ts` : auth, contrôle d'origine, `404` sous RLS, titre existant renvoyé sans appel au modèle, `generateText` puis `updateThread` et `recordUsage`.
- L'adapter appelle cette route et renvoie le titre dans un `AssistantStream` ; s'il n'y en a pas encore, il renvoie un flux vide.

**Course gérée** : le premier appel peut arriver avant que `/api/chat` ait enregistré le message utilisateur. La route répond alors `{ title: null }` sans appeler le modèle, et l'appel de fin de run fait le travail.

**Écarté** : envoyer le texte depuis le client (n'importe qui pourrait se servir de la route comme d'un LLM gratuit, et c'est contraire à D14) ; générer le titre dans `onEnd` de `/api/chat` (il faudrait que le client attende ou recharge la liste, plus complexe pour le même résultat).

## Session 13 : questions de relance après une réponse (2026-12-06)

**Demande** : que l'IA propose des questions après une réponse. Trois options présentées : un petit modèle après chaque réponse, des propositions produites par le modèle principal dans la même réponse (outil ou partie `data-suggestions`), ou des propositions calculées à partir du graphique, sans IA. **Choix : le petit modèle**, en laissant au modèle la possibilité de ne rien proposer ou d'en proposer plusieurs.

**Lecture du code d'assistant-ui et de l'AI SDK**
- `ThreadFollowupSuggestions` était déjà placé dans `thread.aui.tsx` ; il ne manquait qu'un `SuggestionAdapter` passé à `useChatRuntime` (`adapters.suggestion`). Le runtime l'appelle à la fin de chaque run, ignore ses erreurs et n'affiche rien pour une liste vide.
- `createSuggestionAdapter` (fourni par assistant-ui) construit la conversation côté client et l'envoie : la route aurait accepté n'importe quel texte. **Écarté** au profit d'un adaptateur à nous qui n'envoie que l'id du message.
- Pas de course avec la sauvegarde : l'AI SDK attend `onEnd` dans le `flush` du flux, donc le message de l'assistant est en base avant que le client voie la fin de la réponse.

**Fait (D25)**
- `lib/ai/models.ts` : `SMALL_MODEL_ID`, partagé par les titres et les suggestions. `rowText` déplacé dans `lib/chat/history.ts` (utilisé par les deux).
- `lib/ai/suggestions.ts` (pur, testé) : consignes (questions que l'assistant sait traiter, `NONE` si rien ne convient, la conversation est une donnée), `buildTranscript`, `parseSuggestions` (retire puces, numéros et guillemets, doublons, lignes trop longues ; 3 au maximum).
- Route `app/api/threads/[id]/suggestions/route.ts` et `components/runtime/suggestion-adapter.ts` (rien après une réponse annulée ou en erreur).

## Session 14 : conception de l'outil météo (2026-12-06)

**Demande** : lancer les outils météo, en proposant d'abord un artefact de conception.

**Artefact** : page « Outil show_weather_chart » (flux de la requête, contrat d'entrée, ce que voient l'utilisateur et le modèle, fenêtre de dates, variables, erreurs, commits, tests). Quatre choix soumis.

**Réponses de l'utilisateur**
- Choix 1 (période avant J−92) : **pas d'archive du tout**, l'outil répond qu'il est impossible d'obtenir la météo aussi ancienne (D26). Le plan, CLAUDE.md et PRODUCT.md sont mis à jour.
- Choix 2 (granularité) : **laisser Claude choisir** dès que c'est possible (D27), sans bascule forcée au-delà de 16 jours.
- Choix 3 (`forecastFrom`, légende « passé ») et choix 4 (heure locale par lieu) : validés (D28, D29).

**Suite** : artefact de l'interface de l'outil (chargement, graphique, erreurs) avant de coder.

## Session 15 : interface de l'outil (2026-12-06)

**Artefact** : canevas « UI de l'outil météo » (chargement, ligne passé / prévision, barres, deux axes, agrégat par ville, erreurs, avant / après). Validé par l'utilisateur (« parfait »).

**Demandes de l'utilisateur** : titres d'axes en X et Y, échelles visibles, et une meilleure lecture avant / après des périodes.

**Fait** : axes titrés et gradués sur toutes les planches (D30), bascule « ← passé | prévision → » sur le graphique, planche « avant / après » (trois chiffres avant, après, écart ; périodes superposées jour par jour ; écart ombré ; infobulle à deux valeurs).

**En attente** : ajout de `periods` (1 ou 2 plages de même durée) au contrat de l'outil pour la comparaison de périodes.

## Session 16 : améliorations UI/UX retenues (2026-12-06)

**Propositions** (7, classées par impact) : chiffres clés et extrêmes annotés, étiquettes au bout des courbes, bande min–max, « Voir les données » et lieu trouvé affiché dès le chargement, relances en un clic, mobile, accessibilité.

**Retenues par l'utilisateur** : bande min–max (D32), mobile (D33), accessibilité (D34, qui inclut le tableau « Voir les données »), et `periods` comme recommandé (D31). Les autres restent des pistes « avec plus de temps ».

**Fait** : PLAN.md (contrat de l'outil, `ChartSpec`, prompt, rendu, tests), DESIGN.md (règles du graphique), CLAUDE.md (contraintes de l'outil). Planches ajoutées au canevas « UI de l'outil météo ».

## Session 17 : implémentation de l'outil et des graphiques (2026-12-06)

**Demande** : implémenter l'outil et la couche de données Open-Meteo.

**Fait** (trois commits) :
- couche de données (`lib/weather/*`) testée sur des réponses réelles enregistrées ;
- outil `show_weather_chart` : `ChartSpec` construit côté serveur (ligne, barres, bande min–max, comparaison, classement), résumé court pour le modèle, prompt avec la fenêtre et les règles, route passée à `createUIMessageStream` (D36) ;
- interface : graphique Recharts chargé à la demande, état de chargement, encadré d'erreur titré, tableau « Voir les données », mode compact, navigation clavier (D37).

**Constats** : la fenêtre réelle s'arrête à J+15 (D35). Le validateur de palette (skill dataviz) passe la séparation daltonisme et vision normale, mais signale une palette peu saturée et un contraste faible de l'ambre et de l'olive sur fond clair : compensé par la légende et le tableau, la palette de marque est gardée. Les deux axes Y vont contre la règle « un seul axe » du skill : choix assumé (D30, température et pluie).

**Vérifié** : typecheck, lint, 62 tests, build ; rendu vérifié dans le navigateur sur une page de prévisualisation temporaire alimentée par les fixtures (bureau et 400 px), puis supprimée. Le parcours complet avec le modèle reste à faire avec un compte connecté.

## Session 18 : favicon et aperçu de partage (2026-12-06)

**Demande** : logo et titre dans l'onglet, aperçu avec une capture du site quand on partage le lien.

**Fait** (D38) : `favicon.ico` et `apple-icon.png` générés depuis `app/icon.png`, métadonnées Open Graph et Twitter dans `app/layout.tsx`, titre de la page de connexion via le gabarit. La capture fournie par l'utilisateur (4:3) est recadrée au format 1,91:1 ; le titre de conversation « Lettre de démission » visible dans la barre latérale est masqué pour ne pas apparaître dans chaque aperçu.

**À vérifier après déploiement** : l'aperçu réel sur un débogueur de partage (LinkedIn Post Inspector, opengraph.xyz), qui demande une URL publique.

## Session 18 : demandes hors périmètre (2026-12-06)

**Demande** : mieux limiter les réponses à la météo (« Requests outside of what you support should be handled gracefully », consigne).

**Fait** : section « Scope » du prompt système (D39), test du prompt, correction de la fenêtre dans le prompt des relances (J+15).

**Vérifié avec le vrai modèle** sur cinq demandes : code Python (refus et suggestion d'une question météo), indice UV (non disponible, propose la couverture nuageuse), météo et recette (appelle l'outil pour la météo), « Il va pleuvoir ? » (demande le lieu), demande du prompt système (refus).

## Session 19 : légende de bas de graphique (2026-12-06)

**Demande** : rendre la ligne sous chaque graphique plus lisible, sans répéter ville, région, pays et dates ; garder seulement la source Open-Meteo. Le retrait du tableau « Voir les données » fait par l'utilisateur est commité.

**Fait** : D40. Repéré sur l'exemple fourni : l'axe d'un cumul de pluie affichait « mm / h » ; il affiche maintenant « Pluie (mm, cumul) ».

## Session 20 : script d'envoi des variables vers Vercel (2026-12-06)

**Demande** : commiter `scripts/vercel-env-push.sh` (écrit par l'utilisateur) et `pnpm env:push`, l'améliorer et le tester.

**Fait** : le script refuse une ligne sans `NAME=value` ou un nom invalide (avec le numéro de ligne), une cible inconnue et l'absence du CLI `vercel` ; il accepte les fins de ligne Windows. Tests Vitest qui lancent le vrai script avec un faux `vercel` sur le PATH (arguments et stdin enregistrés), sans réseau.

## Session 21 : rendu sûr du texte du modèle (2026-12-06)

**Constat** : l'invariant « Model output is untrusted » de CLAUDE.md n'était pas tenu dans `markdown-text.tsx` : les images markdown s'affichaient et les liens n'avaient ni `target` ni `rel`.

**Fait** : `skipHtml`, `disallowedElements={["img"]}`, liens en `target="_blank" rel="noopener noreferrer nofollow"` (posés après les props pour ne pas être écrasés) ; le `urlTransform` par défaut de react-markdown retire déjà `javascript:` et `data:`. Tests de rendu du vrai composant (`TextMessagePartProvider` + `renderToStaticMarkup`) : script, HTML brut, image, lien `javascript:`, lien normal. Vitest ignore désormais la config PostCSS (inutile pour ces tests).

## Session 22 : cas limites et README (2026-12-06)

**Cas limites lancés sur le vrai pipeline serveur** (vrai modèle, vrai outil, vrai Open-Meteo, flux simulé, sans interface ni base) : les deux exemples de la consigne, 5 villes, deux variables, injection d'image, janvier 2025. Tous donnent un graphique ou un refus correct, en 2 à 7 s.

**Corrigé** : une question en anglais recevait une réponse en français (le prompt impose maintenant la langue du dernier message) ; un classement ne donnait au modèle que les extrêmes (le résumé contient maintenant la valeur de chaque lieu) ; le lieu résolu n'étant plus dans la légende (D40), Claude le nomme quand il est ambigu.

**Vérifié** : aucun secret dans l'historique git (seul `.env.example` a été commité ; la seule valeur ressemblant à une clé est le faux `sk-secret` d'un test).

**README** : schéma de séquence, choix d'architecture (outil unique, historique côté serveur, sortie du modèle non fiable, accès, performance), tests, limites connues, « avec plus de temps ». Capture d'écran à ajouter depuis l'app connectée.

## Session 23 : Historical Weather API (2026-12-06)

**Demande** : relire le projet face à la consigne, puis implémenter l'historique au-delà de 92 jours (Historical Weather API cité par la consigne) et retirer les imports inutilisés signalés par le lint.

**Vérifié sur l'API** : l'archive accepte `timezone=auto`, `start_date` / `end_date`, `hourly` / `daily` et exactement nos noms de variables (y compris `temperature_2m_mean`, `relative_humidity_2m_mean`, `cloud_cover_mean`) ; bornes 1940-01-01 à aujourd'hui. La Forecast API renvoie des `null` à mi-septembre pour Lyon (J−92 à environ J−70).

**Fait** : D41. `date-range.ts` (fenêtre depuis 1940, 366 jours au plus, `splitAtToday`), `open-meteo.ts` (une source par moitié de période, appels en parallèle, concaténation), date locale du lieu passée par l'outil, prompt (fenêtre, plus de refus « il y a plusieurs années »), message `NO_DATA` sans la mention des 92 jours. Tests : découpage, jointure archive + prévision avec deux URL, 1939 refusé, 367 jours refusés ; le mock de l'outil coupe la fixture aux dates demandées.

**Essai réel (outil + Open-Meteo, sans modèle)** : Lyon août 2003 (max 38,3 °C), 120 derniers jours jusqu'à J+5 (126 points, aucun trou), janvier 2010 contre janvier 2025 (moyennes 0,4 °C et 4,3 °C). Le réseau local a eu des délais de connexion intermittents vers Open-Meteo (ils touchent aussi la Forecast API) : erreur `UPSTREAM_ERROR` propre, réussite au nouvel essai.

**Lint** : trois imports inutilisés retirés de `thread.aui.tsx`.

---

## Session 24 : préparation de la soutenance (2026-12-06)

**Demande** : relire le projet et la consigne pour préparer la démo, la visite du code et la discussion technique avec le CTO.

**Livrable** : `PREPARATION.md` (notes personnelles, non commitées) : pitch, couverture de la consigne, déroulé de démo avec cas limites, visite du code dans l'ordre d'une requête, décisions et alternatives écartées, questions probables, points faibles, « avec plus de temps ».

**Points faibles relevés (recommandations, aucune décision prise)** :
- sous-échantillonnage par moyenne, faux pour la pluie (somme) et qui écrase les pics de température ; correction simple : imposer `daily` au-delà de N jours côté serveur ;
- fuseau du prompt fixé à `Europe/Paris`, le fuseau du navigateur n'est pas envoyé ;
- `onEnd` : si l'enregistrement de la réponse échoue, la consommation n'est pas enregistrée ;
- un utilisateur connecté peut écrire dans ses propres messages via l'API REST de Supabase (RLS limitée à ses fils) ; fermeture possible par une fonction `security definer` ;
- géocodage au premier résultat, pas de pagination, anciens appels d'outil non élagués ;
- **CLAUDE.md n'est plus à jour depuis D41** (il décrit encore la fenêtre J−92 sans Archive API) : à corriger avant de partager le dépôt.

---

## Session 25 : audit du code et corrections (2026-12-06)

**Demande** : auditer le projet (sécurité, justesse, performance, lisibilité), puis corriger une partie des points relevés et commiter.

**Constat principal, vérifié par un test** : sur 30 jours de pluie horaire (720 points), le résumé donnait au modèle un cumul de 509,5 mm au lieu de 739 mm et un maximum de 10,5 mm au lieu de 20 mm, et les barres affichaient des moyennes. Cause : statistiques calculées après le sous-échantillonnage par moyenne, et rien n'empêchait le modèle de demander l'horaire sur un mois.

**Fait** : D42 (granularité imposée, résumé sur tous les points, somme de la pluie, `sum` réservé à la pluie), D43 (migration `usage_events_tokens_non_negative`), D44 (fichiers joints non conservés, README mis à jour), D45 (fenêtre à plusieurs fuseaux), D46 (en-têtes de sécurité, vérifiés sur `pnpm start`), une seule constante `MAX_POINTS` (dans `lib/chart/schema.ts`), commentaire de `request-context.ts` réécrit (il parlait d'une authentification à ajouter alors qu'elle existe). Tests ajoutés pour chaque correction.

**À faire hors code** : appliquer la migration sur le projet Supabase (`supabase db push`).

**Relevé, non traité dans cette session** : dans `onEnd`, si l'enregistrement de la réponse échoue, la consommation n'est pas enregistrée ; à vérifier aussi : la consommation d'une réponse interrompue (bouton Stop, `abortSignal: req.signal`) est-elle bien comptée ?

---

## Session 26 : test de bout en bout dans le navigateur (2026-12-06)

**Demande** : proposer une liste de messages pour tester l'application et ses limites, les jouer avec Playwright sur `localhost`, relever ce qui ne va pas, puis corriger les trois premiers points.

**Méthode** : un script Playwright (hors dépôt) ouvre une conversation par cas, envoie le message, lit le flux de `/api/chat` (appel d'outil, résumé ou erreur, graphique, texte) et fait une capture. Environ 60 cas : exemples de la consigne, choix du graphique, classements, comparaisons, limites de dates, géocodage et fuseaux, langues, hors périmètre, injection de prompt et rendu sûr, multi-tours. Contrôles HTTP directs : 401 sans session, 404 sur un fil inconnu, 400 sur un corps invalide, 403 depuis une autre origine.

**Corrigé** : D47 (30 derniers jours par la Forecast API, délai et nouvelle tentative), D48 (composer limité à 2000 caractères), D49 (quatre consignes du prompt). Chaque correction a été rejouée dans le navigateur.

**Relevé, non traité** :
- le premier message envoyé juste après l'ouverture de la page est parfois perdu ou part en retard (erreur assistant-ui « empty thread placeholder » dans la console) ; observé sous charge en mode dev, à reproduire sur `pnpm start` avant de corriger ;
- libellés des séries et des axes en français quand la question est dans une autre langue (choix assumé : interface en français) ;
- un dimanche, « this week » montre la semaine écoulée, même pour une question au futur (conséquence de D49) ;
- la pluie d'un même jour récent diffère selon la source (0,3 mm par l'archive, 0 mm par la Forecast API pour Paris le 5 décembre) : deux modèles différents, à savoir expliquer.

---

## Session 27 : redondance et définitions uniques (2026-12-06)

**Demande** : auditer le projet pour la redondance de code et vérifier que chaque chose (styles notamment) n'est définie qu'à un endroit, puis corriger le code mort, la logique dupliquée, le texte `SOURCE` et les styles.

**Fait** : D50. Environ 1 500 lignes de moins. `pnpm typecheck` lance d'abord `next typegen` (les types de `RouteContext` sont générés). Vérifié : typecheck, lint, 94 tests, build ; sur `pnpm dev`, `/login` s'affiche, `/` redirige vers `/login`, `POST /api/threads` cross-site répond 403 et `GET /api/threads` sans session 401 ; CSS compilé contrôlé (`chart-card`, `ease-panel`, `--typeface-*`, palette).

**Corrigé dans l'audit** : j'avais classé les composants de raisonnement comme morts ; ils ne le sont pas (thinking adaptatif par défaut sur les modèles utilisés).

**Reste à faire** : essai à la main d'une conversation connectée (graphique, carte de chargement, appel d'outil replié) pour confirmer le rendu.


---

## Session 25 : tutoriel du code et avantages de TypeScript (2026-12-06)

**Demande** : les avantages de TypeScript, et une explication des lignes principales du code (par exemple `useMemo(() => mergeSeries(spec), [spec])`) pour pouvoir les défendre.

**Livrable** : `TUTO-CODE.md` (notes personnelles, non commitées). Il couvre les avantages de TypeScript illustrés par le projet (mode strict, exhaustivité par `Record`, contrat `ChartSpec` partagé, types générés), les constructions TS utilisées (`as const`, `keyof`, `Omit`, génériques, prédicats de type, assertions), le JS moderne, React (`useMemo` contre `memo`, `useEffect`, `useRef`, `useId`, `dynamic`), Next (route handlers, `server-only`, `proxy.ts`, Server Actions, cache de fetch), zod, la route de chat et l'outil ligne par ligne, Supabase et la RLS. Aucune décision de conception modifiée.

---

## Session 28 : page admin de consommation (2026-12-07)

**Demande** : une page de profil admin pour suivre la consommation des utilisateurs, avec des données fictives et sans backend, dans le design du projet et avec ses composants (bouton, etc.). D'abord des maquettes pour comparer plusieurs UI / UX.

**Maquettes** (canvas d'artefact privé) : trois pistes (tableau de bord + table, liste + fiche utilisateur, file de quotas et alertes), puis, à la demande, cinq dashboards seulement : classique, rapport du mois, carte d'activité utilisateurs × jours, jauges de quota avec projection hachurée, budget et coûts. **Choix de l'utilisateur : le dashboard classique** (D51).

**Fait** : `app/admin/page.tsx`, `components/admin/` (rail, tableau de bord, graphique, table), `lib/admin/` (logique, données fictives, 11 tests). Uniquement les composants existants (`Button`, `Input`, `Sidebar`, `Breadcrumb`, `Skeleton`) et les tokens ; ambre pour « proche du quota », `destructive` pour le dépassement. Vérifié : typecheck, lint, 105 tests, build ; `/admin` sans session redirige vers `/login` (307). Pas de commit (demande de l'utilisateur).

**Reste à faire** : essai à la main de `/admin` connecté ; avec un backend : rôle admin (vérifié côté serveur et en RLS), requête agrégée sur `usage_events`, actions (modifier un quota, suspendre), vraie grille tarifaire.

**Ajout** : lien « Consommation » vers `/admin` dans le pied du rail du chat, au-dessus de « Se déconnecter », dans le même style.

---

## Session 26 : tutoriels appels / outils et threads (2026-12-07)

**Demande** : un document qui explique ligne par ligne la logique des appels au modèle et de l'outil, et un autre pour le front et le back des threads avec assistant-ui.

**Livrables** (notes personnelles, non commitées) :
- `TUTO-APPELS-ET-OUTILS.md` : une question suivie du clic au graphique. Transport, contrôles de `/api/chat`, `streamText` et ses étapes, prompt, schéma de l'outil, `showWeatherChart`, géocodage, fenêtre de dates, Open-Meteo, `buildChartSpec`, résumé, parcours d'une erreur, rendu, titre et relances, coût.
- `TUTO-THREADS.md` : vocabulaire, raisons du montage (D10, D14), runtime, adapters (liste, historique en lecture seule, relances, pièces jointes), primitives, routes, repo, format `ai-sdk/v6`, branches (`branchUpTo`), schéma SQL et RLS, trois scénarios complets, questions probables.

Aucune décision de conception modifiée.

---

## Session 29 : déroulé de l'entretien et questions probables (2026-12-07)

**Demande** : à partir de la consigne et de `steps.md`, préparer le déroulé de l'heure d'entretien avec Thomas Aribart (CTO) et Sébastien Renault, et la liste des questions probables.

**Livrable** (notes personnelles, non commitées, ajoutées au `.gitignore`) : `ENTRETIEN.md`. Liste de contrôle de la veille, minutage (pitch 3 min, démo 14 min, code 15 min, discussion 20 min, questions 5 min), questions par thème avec réponses courtes (méthode et part de l'IA, architecture, threads, météo, LLM, performance, sécurité et coût, front, métier Newable, « explique cette ligne »), points faibles à dire d'abord, questions à leur poser. Met à jour `PREPARATION.md` (session 24) avec D47 à D51 et les résultats du test navigateur.

**Recommandations (aucune décision de conception)** : commiter et pousser le travail en cours avant l'entretien ; nettoyer les fils de test en production ; être transparent sur le temps passé par rapport aux 4 h annoncées et sur les données simulées de la page admin ; corriger si possible l'ordre `saveMessage` / `recordUsage` dans `onEnd` avant la session.
