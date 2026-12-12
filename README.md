# 🍺 Bière Pas-de-Calais

Site qui traque l'actualité de la bière dans le Pas-de-Calais : brasseries,
bars à bières, fêtes et festivals.

**Site :** https://clementreiffers.github.io/biere-pas-de-calais/

## Fonctionnement

- `scripts/fetch-news.mjs` interroge les flux RSS Google Actualités avec
  plusieurs requêtes (bière/brasserie + Pas-de-Calais, Arras, Lens, Béthune,
  Calais, Boulogne-sur-Mer…), déduplique et écrit `data/news.json`.
- Une GitHub Action tourne chaque jour à 06:00 UTC : elle récupère les
  dernières actualités, committe les données si elles ont changé, puis
  déploie le site sur GitHub Pages dans le même workflow.
- Le site est statique (HTML/CSS/JS sans dépendances) : filtres par
  catégorie (brasseries, bars, fêtes & festivals) et recherche libre.

## Lancer en local

```bash
node scripts/fetch-news.mjs   # régénère data/news.json
python3 -m http.server        # puis ouvrir http://localhost:8000
```

Pour ajouter une requête ou une catégorie, modifier `QUERIES` /
`CATEGORY_RULES` dans `scripts/fetch-news.mjs`.
