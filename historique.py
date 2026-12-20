#!/usr/bin/env python3
"""Garde l'historique des prix : une ligne par changement, jamais plus.

    python3 historique.py <dossier public> [--neuf]

Lancé par la publication automatique, entre le relevé des prix et la mise en ligne. Il :
  1. reprend l'historique déjà en ligne (historique/tout.json.gz), ou sa sauvegarde (branche « historique ») ;
  2. le compare aux prix qui viennent d'être relevés (deals.json) et note ce qui a changé ;
  3. écrit historique/tout.json.gz (tout, pour le prochain passage) et historique/0.json … 255.json
     (le jeu N est dans le fichier N % 256 : le visiteur ne télécharge que celui qu'il regarde) ;
  4. ajoute à deals.json le prix le plus bas connu des jeux dont le prix a déjà bougé (champ « k »).

Une ligne : [jour, prix en centimes, prix normal en centimes]. Jour = nombre de jours depuis le 1er janvier 1970.
Prix 0 : le jeu n'est plus dans les promos suivies par le site.

Si l'historique en ligne ne peut pas être relu, le programme s'arrête en erreur et rien n'est publié :
mieux vaut des prix un peu vieux qu'un historique effacé. --neuf : repartir de zéro sans rien télécharger (essais).
"""
from __future__ import annotations

import gzip
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

SHARDS = 256
DAY = 86400


def log(message: str) -> None:
    print(f"[historique] {message}", flush=True)


def download(url: str) -> bytes | None:
    """Contenu de l'adresse, ou None si le fichier n'existe pas (404). Toute autre erreur est relancée."""
    last: Exception | None = None
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "sous30-historique", "Cache-Control": "no-cache"})
            with urllib.request.urlopen(request, timeout=60) as response:
                return response.read()
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                return None
            last = exc
        except OSError as exc:
            last = exc
        time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"{url} : {last}")


def load_previous(today: int) -> dict:
    owner, repo = os.environ["GITHUB_REPOSITORY"].split("/")
    live = download(f"https://{owner.lower()}.github.io/{repo}/historique/tout.json.gz?t={int(time.time())}")
    current = json.loads(gzip.decompress(live)) if live is not None else None
    try:
        copy = download(f"https://raw.githubusercontent.com/{owner}/{repo}/historique/tout.json.gz?t={int(time.time())}")
        saved = json.loads(gzip.decompress(copy)) if copy is not None else None
    except (RuntimeError, OSError, ValueError):
        if current is None:          # ni l'un ni l'autre n'est lisible : on s'arrête, sans rien effacer
            raise
        saved = None
    # La sauvegarde ne sert que si elle remonte plus loin : historique en ligne absent ou reparti de zéro.
    if saved is not None and (current is None or saved["depuis"] < current["depuis"]):
        log(f"repris (sauvegarde) : {len(saved['jeux'])} jeux suivis")
        return saved
    if current is not None:
        log(f"repris (en ligne) : {len(current['jeux'])} jeux suivis")
        return current
    log("aucun historique existant : le suivi commence aujourd'hui")
    return {"depuis": today, "jeux": {}}


def update(history: dict, items: list[dict], today: int) -> int:
    """Note les changements. Renvoie leur nombre."""
    games = history["jeux"]
    changes = 0
    present = set()
    for item in items:
        key = str(item["a"])
        present.add(key)
        rows = games.setdefault(key, [])
        # Disparu puis revenu le même jour : un raté du relevé, pas une fin de promo.
        if len(rows) > 1 and rows[-1][1] == 0 and rows[-1][0] == today:
            rows.pop()
        if not rows or rows[-1][1:] != [item["f"], item["o"]]:
            rows.append([today, item["f"], item["o"]])
            changes += 1
    for key, rows in games.items():
        if key not in present and rows[-1][1] != 0:
            rows.append([today, 0, rows[-1][2]])
            changes += 1
    return changes


def main() -> int:
    folder = Path(sys.argv[1])
    today = int(time.time() // DAY)
    deals_file = folder / "deals.json"
    deals = json.loads(deals_file.read_text(encoding="utf-8"))
    history = {"depuis": today, "jeux": {}} if "--neuf" in sys.argv else load_previous(today)
    changes = update(history, deals["items"], today)

    out = folder / "historique"
    out.mkdir(exist_ok=True)
    compact = {"ensure_ascii": False, "separators": (",", ":")}
    raw = json.dumps(history, **compact).encode("utf-8")
    (out / "tout.json.gz").write_bytes(gzip.compress(raw, 9, mtime=0))
    shards: list[dict] = [{} for _ in range(SHARDS)]
    for key, rows in history["jeux"].items():
        shards[int(key) % SHARDS][key] = rows
    for number, games in enumerate(shards):
        (out / f"{number}.json").write_text(json.dumps({"depuis": history["depuis"], "jeux": games}, **compact), encoding="utf-8")

    # Prix le plus bas connu : seulement quand il apprend quelque chose, c'est-à-dire si le prix a déjà bougé.
    for item in deals["items"]:
        prices = {row[1] for row in history["jeux"][str(item["a"])] if row[1]}
        if len(prices) > 1:
            item["k"] = min(prices)
        else:
            item.pop("k", None)
    deals["since"] = history["depuis"]
    deals_file.write_text(json.dumps(deals, **compact), encoding="utf-8")
    log(f"{changes} changements notés, {len(history['jeux'])} jeux suivis, "
        f"{(out / 'tout.json.gz').stat().st_size // 1024} Ko compressés")
    return 0


if __name__ == "__main__":
    sys.exit(main())
