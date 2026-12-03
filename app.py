from datetime import timedelta
from pathlib import Path
import hmac
import os
import secrets
import sqlite3
import time
from contextlib import closing
from io import BytesIO
from urllib.parse import urlsplit

from flask import Flask, abort, redirect, render_template, request, send_file, send_from_directory, session, url_for
from PIL import Image, ImageOps, UnidentifiedImageError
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
DEFAULT_LINKS = [
    ("GitHub LEIAH", "https://github.com/LeiahOrganization", "Repositórios e código dos projetos do laboratório."),
    ("Projeto Capistrano", "https://frontend-repositorio-reactjs-postgresql-main.vercel.app/", "Repositório digital de questões da Olimpíada Nacional em História do Brasil."),
    ("Projeto Agentes de Inclusão", "https://agentes-da-inclusao-ten.vercel.app/", "Ferramentas de IA para adaptar avaliações e apoiar a inclusão escolar."),
    ("Projeto IFCELab", "https://le4ndror.github.io/leiah_ifcelab/", "Conheça a plataforma IFCELab."),
    ("Projeto ONHB em Dados", "https://le4ndror.github.io/onhbemdados.js/ONHB_Network-main/web/", "Plataforma para consultar e analisar questões da ONHB."),
]
with closing(sqlite3.connect(DB)) as db, db:
    db.execute("BEGIN IMMEDIATE")
    db.execute("CREATE TABLE IF NOT EXISTS settings(id INTEGER PRIMARY KEY, theme TEXT, token TEXT, tries INTEGER, until INTEGER)")
    db.execute("INSERT OR IGNORE INTO settings VALUES(1, ?, NULL, 0, 0)", ("default",))
    if not db.execute("SELECT 1 FROM sqlite_master WHERE type='table' AND name='project_links'").fetchone():
        db.execute("""CREATE TABLE project_links (
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, url TEXT NOT NULL,
            description TEXT NOT NULL, logo BLOB)""")
        db.executemany("INSERT INTO project_links(name, url, description) VALUES(?, ?, ?)", DEFAULT_LINKS)


def current_theme():
    with closing(sqlite3.connect(DB)) as db:
        return db.execute("SELECT theme FROM settings").fetchone()[0]


def project_links(db):
    return db.execute("""SELECT id, name, url, description, logo IS NOT NULL AS has_logo
                         FROM project_links ORDER BY id""").fetchall()


@app.after_request
def headers(response):
    response.headers.update({"X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "same-origin"})
    if request.endpoint != "asset":
        response.headers["Cache-Control"] = "no-store"
    if request.path.startswith("/admin"):
        response.headers["Content-Security-Policy"] = "default-src 'none'; style-src 'self'; img-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
    return response


@app.get("/")
@app.get("/index.html")
def home():
    html = (ROOT / "index.html").read_text()
    with closing(sqlite3.connect(DB)) as db:
        db.row_factory = sqlite3.Row
        html = html.replace("<!-- project links -->", render_template("project_links.html", links=project_links(db)))
    if current_theme() == "christmas":
        html = (html.replace("<!-- seasonal stylesheet -->", '<link rel="stylesheet" href="/christmas.css">')
                .replace("<body>", '<body class="christmas">')
                .replace("<!-- seasonal -->", render_template("christmas.html"))
                .replace("<!-- seasonal hero -->", render_template("christmas_hero.html"))
                .replace("<!-- seasonal divider -->", render_template("christmas_divider.html"))
                .replace("<!-- seasonal lab start -->", '<div class="holiday-lab">' + render_template("christmas_lab.html"))
                .replace("<!-- seasonal lab end -->", "</div>"))
    return html


@app.get("/project-logos/<int:link_id>")
def project_logo(link_id):
    with closing(sqlite3.connect(DB)) as db:
        row = db.execute("SELECT logo FROM project_links WHERE id=?", (link_id,)).fetchone()
    if not row or row[0] is None:
        abort(404)
    return send_file(BytesIO(row[0]), mimetype="image/webp")


LOGO_LIMIT = 2 * 1024 * 1024


def normalize_logo(upload):
    data = upload.stream.read(LOGO_LIMIT + 1)
    if len(data) > LOGO_LIMIT:
        raise ValueError("A logo deve ter até 2 MB.")
    try:
        with Image.open(BytesIO(data), formats=("PNG", "JPEG", "WEBP")) as image:
            if image.width * image.height > 12_000_000 or getattr(image, "n_frames", 1) != 1:
                raise ValueError("Use uma imagem estática de até 12 megapixels.")
            image = ImageOps.exif_transpose(image).convert("RGBA")
            image.thumbnail((384, 384))
            output = BytesIO()
            image.save(output, "WEBP", quality=88)
            return output.getvalue()
    except (UnidentifiedImageError, OSError, SyntaxError, Image.DecompressionBombError) as exc:
        raise ValueError("Envie uma imagem válida em PNG, JPEG ou WebP.") from exc


def validate_link(fields):
    name, url, description = (fields[key] for key in ("name", "url", "description"))
    if not (1 <= len(name) <= 100 and 1 <= len(description) <= 600):
        raise ValueError("Informe o nome (até 100 caracteres) e a descrição (até 600).")
    if len(url) > 2048 or any(ch.isspace() or ord(ch) < 32 or ch in '\\<>"' for ch in url):
        raise ValueError("Informe um endereço válido começando com https:// ou http://.")
    parsed = urlsplit(url)
    if parsed.scheme not in {"http", "https"} or not parsed.hostname or parsed.username is not None:
        raise ValueError("Informe um endereço válido começando com https:// ou http://.")


@app.route("/admin/links", methods=["GET", "POST"])
@app.route("/admin/links/<int:link_id>", methods=["GET", "POST"])
def admin_links(link_id=None):
    error, fields = None, None
    with closing(sqlite3.connect(DB)) as db, db:
        db.row_factory = sqlite3.Row
        if request.method == "POST":
            db.execute("BEGIN IMMEDIATE")
        token = db.execute("SELECT token FROM settings").fetchone()[0]
        if not token or not secrets.compare_digest(token, session.get("token", "")):
            if request.method == "POST":
                abort(403)
            return redirect(url_for("admin"))
        session.setdefault("csrf", secrets.token_hex(24))
        if link_id is not None:
            fields = db.execute("""SELECT name, url, description, logo IS NOT NULL AS has_logo
                                   FROM project_links WHERE id=?""", (link_id,)).fetchone()
            if fields is None:
                abort(404)
        if request.method == "POST":
            request.max_content_length = LOGO_LIMIT + 64 * 1024
            if not secrets.compare_digest(request.form.get("csrf", "").encode(), session["csrf"].encode()):
                abort(403)
            action = request.form.get("action")
            if action == "delete" and link_id is not None and request.form.get("confirm_delete") == "yes":
                db.execute("DELETE FROM project_links WHERE id=?", (link_id,))
                return redirect(url_for("admin_links", saved="deleted"), 303)
            if action != "save":
                abort(400)
            has_logo = fields["has_logo"] if fields else False
            fields = {key: request.form.get(key, "").strip() for key in ("name", "url", "description")}
            fields["has_logo"] = has_logo
            try:
                validate_link(fields)
                upload = request.files.get("logo")
                logo = normalize_logo(upload) if upload and upload.filename else None
            except ValueError as exc:
                error = str(exc)
            else:
                values = (fields["name"], fields["url"], fields["description"], logo)
                if link_id is None:
                    db.execute("INSERT INTO project_links(name, url, description, logo) VALUES(?, ?, ?, ?)", values)
                elif logo is not None or request.form.get("remove_logo") == "yes":
                    db.execute("UPDATE project_links SET name=?, url=?, description=?, logo=? WHERE id=?", (*values, link_id))
                else:
                    db.execute("UPDATE project_links SET name=?, url=?, description=? WHERE id=?", (*values[:3], link_id))
                return redirect(url_for("admin_links", saved="ok"), 303)
        links = project_links(db) if link_id is None else []
    return render_template("admin_links.html", links=links, fields=fields, link_id=link_id, error=error), 400 if error else 200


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
