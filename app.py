from datetime import timedelta
from pathlib import Path
import hmac
import os
import secrets
import sqlite3
import time
from contextlib import closing

from flask import Flask, abort, redirect, render_template, request, send_from_directory, session
from setup_root import derive

ROOT = Path(__file__).resolve().parent
STATE = Path(os.environ.get("STATE_DIR", ROOT / "state"))
STATE.mkdir(exist_ok=True)
DB = STATE / "site.db"
SALT, HASH = Path(os.environ.get("ROOT_HASH_FILE", ROOT / ".secrets/root.hash")).read_text().strip().split(":")
app = Flask(__name__, static_folder=None)
app.config.update(SECRET_KEY=secrets.token_bytes(32), SESSION_COOKIE_SECURE=os.getenv("LOCAL_HTTP") != "1",
                  SESSION_COOKIE_SAMESITE="Strict", SESSION_COOKIE_HTTPONLY=True,
                  PERMANENT_SESSION_LIFETIME=timedelta(minutes=30), MAX_CONTENT_LENGTH=4096)
with closing(sqlite3.connect(DB)) as db, db:
    db.execute("CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY, theme TEXT, token TEXT, tries INTEGER, until INTEGER)")
    db.execute("INSERT OR IGNORE INTO settings VALUES(1, ?, NULL, 0, 0)", ("default",))


def current_theme():
    with closing(sqlite3.connect(DB)) as db:
        return db.execute("SELECT theme FROM settings").fetchone()[0]


@app.after_request
def headers(response):
    response.headers.update({"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin"})
    if request.endpoint != "asset":
        response.headers["Cache-Control"] = "no-store"
    if request.path.startswith("/admin"):
        response.headers["Content-Security-Policy"] = "default-src \x27none\x27; style-src \x27self\x27; form-action \x27self\x27; frame-ancestors \x27none\x27; base-uri \x27none\x27"
    return response


@app.get("/")
@app.get("/index.html")
def home():
    html = (ROOT / "index.html").read_text()
    if current_theme() == "christmas":
        html = (html.replace("<!-- seasonal stylesheet -->", '<link rel="stylesheet" href="/christmas.css">')
                .replace("<body>", '<body class="christmas">')
                .replace("<!-- seasonal -->", render_template("christmas.html"))
                .replace("<!-- seasonal hero -->", render_template("christmas_hero.html"))
                .replace("<!-- seasonal divider -->", render_template("christmas_divider.html"))
                .replace("<!-- seasonal lab start -->", '<div class="holiday-lab">' + render_template("christmas_lab.html"))
                .replace("<!-- seasonal lab end -->", "</div>"))
    return html


PUBLIC = {p.name for ext in ("css", "js", "png", "jpeg") for p in ROOT.glob("*." + ext)}


@app.get("/<path:name>")
def asset(name):
    folder, _, file = name.partition("/")
    if folder in {"assets", "frames", "imagens"}:
        return send_from_directory(ROOT / folder, file, conditional=True)
    if name in PUBLIC:
        return send_from_directory(ROOT, name, conditional=True)
    abort(404)


@app.route("/admin", methods=["GET", "POST"])
def admin():
    session.setdefault("csrf", secrets.token_hex(24))
    error = None
    status = 200
    with closing(sqlite3.connect(DB)) as db, db:
        if request.method == "POST":
            if not secrets.compare_digest(request.form.get("csrf", "").encode(), session["csrf"].encode()):
                abort(403)
            db.execute("BEGIN IMMEDIATE")
        theme, token, tries, until = db.execute("SELECT theme, token, tries, until FROM settings").fetchone()
        authorized = bool(token and session.get("token") == token)
        if request.method == "POST":
            action = request.form.get("action")
            if action == "login":
                now = int(time.time())
                if tries >= 5 and now < until:
                    error, status = "Muitas tentativas. Aguarde alguns minutos.", 429
                elif hmac.compare_digest(derive(request.form.get("password", ""), bytes.fromhex(SALT)), HASH) and request.form.get("user") == "root":
                    session.clear()
                    session.permanent = True
                    session["token"] = secrets.token_urlsafe(32)
                    db.execute("UPDATE settings SET token=?, tries=0, until=0", (session["token"],))
                    return redirect("/admin", 303)
                else:
                    db.execute("UPDATE settings SET tries=?, until=?", (tries+1 if now < until else 1, until if now < until else now+300))
                    error, status = "Usuário ou senha incorretos.", 401
            elif not authorized:
                abort(403)
            elif action == "logout":
                db.execute("UPDATE settings SET token=NULL")
                session.clear()
                return redirect("/", 303)
            elif action in {"default", "christmas"}:
                db.execute("UPDATE settings SET theme=?", (action,))
                return redirect("/admin", 303)
            else:
                abort(400)
    return render_template("admin.html", authorized=authorized, theme=theme, error=error), status
