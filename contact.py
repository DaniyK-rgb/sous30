#!/usr/bin/env python3
"""Transmet par e-mail à l'équipe les messages du formulaire « Nous contacter ».

    python3 contact.py [--essai --messages fichier.json]

Le site range chaque message dans la table Supabase « contact_messages » (le public peut seulement
y écrire, jamais lire). Lancé à chaque publication, ce programme lit les messages pas encore
transmis, les envoie par e-mail, les marque comme transmis, puis efface ceux transmis il y a plus de 30 jours.

Destinataires :
    problème technique, prix faux, demande d'aide  -> SUPPORT_EMAIL (sinon l'adresse d'envoi)
    partenariat ou affiliation                     -> COMMUNICATION_EMAIL (sinon CONTACT_EMAIL)
    question, autre demande                        -> CONTACT_EMAIL (sinon l'adresse d'envoi)
L'adresse du visiteur est mise en « Répondre à » : il suffit de cliquer sur Répondre.

Réglages (secrets et variables du dépôt GitHub) : SUPABASE_SECRET, SMTP_USER, SMTP_PASS,
et en option CONTACT_EMAIL, SUPPORT_EMAIL, COMMUNICATION_EMAIL. Sans les trois premiers, le programme ne fait rien.
Le journal de la publication est public : ce programme n'y écrit ni adresse ni message.
"""
from __future__ import annotations

import json
import os
import re
import smtplib
import ssl
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from email.utils import formataddr
from pathlib import Path

from alertes import supabase_url

TABLE = "contact_messages"
MAX_PER_RUN = 40
KEEP_DAYS = 30
TOPICS = {
    "bug": ("Problème technique", "support"),
    "prix": ("Prix ou information incorrecte", "support"),
    "aide": ("Demande d'aide", "support"),
    "question": ("Question", "contact"),
    "partenariat": ("Partenariat ou affiliation", "communication"),
    "autre": ("Autre demande", "contact"),
}
EMAIL = re.compile(r"[^@\s<>\"',;()\[\]\\]{1,64}@[A-Za-z0-9.-]{1,180}\.[A-Za-z]{2,24}")


def log(message: str) -> None:
    print(f"[contact] {message}", flush=True)


def one_line(text: object, limit: int) -> str:
    """Texte sur une seule ligne, sans caractère de contrôle (un retour à la ligne est interdit dans un en-tête d'e-mail)."""
    return " ".join(str(text or "").split())[:limit]


def compose(sender: str, to: str, row: dict) -> EmailMessage:
    label, _ = TOPICS.get(row.get("topic"), TOPICS["autre"])
    name = one_line(row.get("name"), 60) or "?"
    email = one_line(row.get("email"), 120)
    message = EmailMessage()
    message["Subject"] = f"[Sous 30 · {label}] {name}"
    message["From"] = formataddr(("Sous 30 · formulaire", sender))
    message["To"] = to
    if EMAIL.fullmatch(email):
        message["Reply-To"] = email
    body = str(row.get("message") or "")[:3000].replace("\r\n", "\n")
    message.set_content(
        f"Nouveau message du formulaire « Nous contacter » de sous30.fr\n\n"
        f"Sujet : {label}\n"
        f"Nom ou pseudo : {name}\n"
        f"E-mail : {email or '(aucun)'}\n"
        f"Langue du site : {one_line(row.get('lang'), 2) or 'fr'}\n"
        f"Envoyé le : {one_line(row.get('created_at'), 40)}\n\n"
        f"----- Message -----\n{body}\n-------------------\n\n"
        f"Pour répondre, clique simplement sur « Répondre » : la réponse part vers l'adresse du visiteur.\n"
        f"Ne réponds jamais en donnant un mot de passe, et méfie-toi des liens dans le message.\n"
    )
    return message


def call(base: str, secret: str, method: str, query: str, body: object = None) -> object:
    request = urllib.request.Request(
        f"{base}/rest/v1/{TABLE}?{query}",
        data=None if body is None else json.dumps(body).encode(),
        method=method,
        headers={"apikey": secret, "Authorization": f"Bearer {secret}",
                 "Content-Type": "application/json", "Prefer": "return=minimal"},
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = response.read()
    return json.loads(raw) if raw.strip() else None


def main() -> int:
    dry = "--essai" in sys.argv
    sender = os.environ.get("SMTP_USER", "").strip()
    password = os.environ.get("SMTP_PASS", "").replace(" ", "")
    secret = os.environ.get("SUPABASE_SECRET", "").strip()
    contact_to = os.environ.get("CONTACT_EMAIL", "").strip() or sender or "contact@exemple.fr"
    support_to = os.environ.get("SUPPORT_EMAIL", "").strip() or contact_to
    communication_to = os.environ.get("COMMUNICATION_EMAIL", "").strip() or contact_to
    boxes = {"support": support_to, "communication": communication_to, "contact": contact_to}

    def route(row: dict) -> tuple[str, str]:
        """Boîte qui reçoit ce message (son nom pour le journal, son adresse)."""
        box = TOPICS.get(row.get("topic"), TOPICS["autre"])[1]
        return box, boxes[box]

    if dry:
        rows = json.loads(Path(sys.argv[sys.argv.index("--messages") + 1]).read_text(encoding="utf-8"))
        for row in rows:
            box, to = route(row)
            mail = compose(sender or "envoi@exemple.fr", to, row)
            log(f"essai : « {mail['Subject']} » vers {box}, "
                f"répondre à : {'oui' if mail['Reply-To'] else 'non'}")
            print(mail.get_body(("plain",)).get_content())
        return 0

    if not (secret and sender and password):
        log("pas encore réglé (secrets absents) : rien à faire")
        return 0
    base = supabase_url()
    try:
        rows = call(base, secret, "GET", "select=id,created_at,name,email,topic,message,lang"
                    f"&sent_at=is.null&order=id.asc&limit={MAX_PER_RUN}") or []
    except urllib.error.HTTPError as error:
        if error.code in (404, 400):
            log("table des messages absente : rien à faire")
            return 0
        raise

    sent = failed = 0
    if rows:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, context=ssl.create_default_context(), timeout=30) as server:
            server.login(sender, password)
            for row in rows:
                _, to = route(row)
                try:
                    server.send_message(compose(sender, to, row))
                except (smtplib.SMTPException, ValueError) as error:
                    failed += 1
                    log(f"un envoi a échoué ({type(error).__name__})")
                    continue
                call(base, secret, "PATCH", f"id=eq.{int(row['id'])}",
                     {"sent_at": datetime.now(timezone.utc).isoformat()})
                sent += 1
    old = (datetime.now(timezone.utc) - timedelta(days=KEEP_DAYS)).strftime("%Y-%m-%dT%H:%M:%SZ")
    call(base, secret, "DELETE", f"sent_at=lt.{old}")
    log(f"{len(rows)} message(s) en attente, {sent} transmis, {failed} en échec")
    return 0


if __name__ == "__main__":
    sys.exit(main())
