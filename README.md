# Sous 30

Toutes les promotions Steam à moins de 30 €, relevées sur la boutique française (prix en euros) et réunies sur une seule page. Plus la réduction est forte, plus la carte « chauffe ».

**Made by Daniel, Nicolas and Samuel.** Site et design © 2026 Daniel, Nicolas et Samuel. Tous droits réservés.

Projet indépendant, sans lien avec Valve. Steam est une marque de Valve Corporation.

## Comment ça marche

- `public/` contient le site : une page, une feuille de style, un script.
- `server.py` relève les promotions auprès de l'API publique de la boutique Steam. Il ne dépend que de Python 3.10 ou plus récent, sans rien à installer.
- Le site lit ses données dans `deals.json`, que `server.py` fabrique.

## Comptes et favoris

Les comptes sont en ligne, gérés par Supabase (serveurs dans l'Union européenne) : inscription par e-mail, ou connexion avec Discord ou Google. Le compte garde les favoris, les prix cibles et le réglage des alertes par e-mail, pour les retrouver sur tous ses appareils. Le mot de passe n'est jamais lisible, seulement son empreinte. Les boutons Facebook et Apple sont affichés mais pas encore actifs.

Si `supabaseUrl` et `supabaseKey` sont vides dans `public/config.js`, les comptes restent dans le navigateur du visiteur, sur son appareil.

Le détail des données enregistrées est dans les [règles de confidentialité](https://sous30.fr/confidentialite.html).

## Sur son ordinateur

```
python server.py
```

Puis ouvrir http://localhost:5173. Sous Windows, un double-clic sur `demarrer.bat` fait la même chose et ouvre le navigateur. Les prix sont relevés à nouveau toutes les 30 minutes.

## En ligne

Le fichier `.github/workflows/publier.yml` publie le dossier `public/` sur GitHub Pages et régénère `deals.json`. Le relevé est lancé toutes les 30 minutes environ par `.github/workflows/minuteur.yml`, qui se relance lui-même (il lui faut un environnement `minuteur` avec un « Wait timer » de 30 minutes, dans Settings → Environments). L'heure du dernier relevé est affichée en haut du site. Il suffit d'activer Pages dans les réglages du dépôt (Settings → Pages → Source : GitHub Actions).

## Réglages

En haut de `server.py` : prix maximum (`MAX_PRICE`), pays de la boutique (`COUNTRY`), fréquence des relevés (`TTL`) et affichage des jeux réservés aux adultes (`HIDE_ADULT`).

## Historique des prix

`historique.py` note chaque changement de prix (une ligne par changement) dans `public/historique/`, à chaque publication. L'historique vit sur le site lui-même : chaque passage reprend celui qui est en ligne. Une copie est rangée chaque jour dans la branche `historique`. Suivi commencé le 19 décembre 2026.
