import os
import tempfile
import unittest
from io import BytesIO
from pathlib import Path
from unittest.mock import patch
from PIL import Image
from setup_root import derive


class PanelTest(unittest.TestCase):
    def test_cycle(self):
        with tempfile.TemporaryDirectory() as tmp:
            credential = Path(tmp) / "hash"
            credential.write_text("00:" + derive("test-password", bytes(1)))
            with patch.dict(os.environ, STATE_DIR=tmp, ROOT_HASH_FILE=str(credential)):
                import app as backend
                client = backend.app.test_client()
                def submit(action, **fields):
                    with client.session_transaction() as s:
                        csrf = s["csrf"]
                    return client.post("/admin", data=dict(action=action, csrf=csrf, **fields))
                self.assertNotIn(b"class=\"winter\"", client.get("/").data)
                client.get("/admin")
                self.assertEqual(submit("christmas").status_code, 403)
                self.assertEqual(client.post("/admin").status_code, 403)
                self.assertEqual(submit("login", user="root", password="wrong").status_code, 401)
                self.assertEqual(submit("login", user="root", password="test-password").status_code, 303)
                client.get("/admin")
                self.check_project_links(backend, client)
                self.check_project_folder_assets(backend)
                self.check_team(backend, client)
                self.assertEqual(submit("christmas").status_code, 303)
                visitor = backend.app.test_client()
                holiday = visitor.get("/").data
                self.assertIn(b'class="winter"', holiday)
                self.assertIn(b'class="holiday-ornaments"', holiday)
                for side in (b"top", b"right", b"bottom", b"left"):
                    self.assertIn(b"holiday-wire--" + side, holiday)
                self.assertEqual(holiday.count(b'class="holiday-bell"'), 3)
                self.assertNotIn(b'class="holiday-bauble"', holiday)
                self.assertEqual(holiday.count(b'class="holiday-divider"'), 10)
                for wire in ("holiday-wire.svg", "holiday-wire-side.svg", "holiday-bell.svg"):
                    with visitor.get(f"/assets/{wire}") as response:
                        self.assertEqual(response.status_code, 200)
                self.assertIn(b'href="/christmas.css"', holiday)
                self.assertIn(b'class="holiday-lab-frame"', holiday)
                self.assertIn(b'holiday-lab-pine--right', holiday)
                self.assertIn(b'class="holiday-lab-snowcap"', holiday)
                self.assertIn(b'src="/christmas-lab.js"', holiday)
                for asset in ("/christmas-lab.js", "/assets/lab-snowcap.svg"):
                    with visitor.get(asset) as response:
                        self.assertEqual(response.status_code, 200)
                for direction in ("horizontal", "vertical"):
                    with visitor.get(f"/assets/lab-pine-{direction}.svg") as response:
                        self.assertEqual(response.status_code, 200)
                for asset in ("/christmas.css", "/assets/hat.svg", "/assets/garland.svg", "/assets/frost.svg"):
                    with visitor.get(asset) as response:
                        self.assertEqual(response.status_code, 200)
                self.assertEqual(submit("default").status_code, 303)
                original = visitor.get("/").data
                self.assertNotIn(b'class="winter"', original)
                self.assertNotIn(b'class="holiday-ornaments"', original)
                self.assertNotIn(b'class="holiday-rim"', original)
                self.assertNotIn(b'class="holiday-divider"', original)
                self.assertNotIn(b'href="/christmas.css"', original)
                self.assertNotIn(b'class="holiday-lab-frame"', original)
                self.assertNotIn(b'/christmas-lab.js', original)
                self.assertEqual(submit("logout").status_code, 303)
                client.get("/admin")
                self.assertEqual(submit("christmas").status_code, 403)
                for i in range(5):
                    self.assertEqual(submit("login", password="no").status_code, 401)
                self.assertEqual(submit("login", password="no").status_code, 429)
                self.assertEqual(client.get("/assets/../app.py").status_code, 404)
                self.assertEqual(client.get("/.secrets/root.hash").status_code, 404)

    def check_project_links(self, backend, client):
        visitor = backend.app.test_client()
        homepage = visitor.get("/").data
        self.assertIn(b'id="project-folders"', homepage)
        self.assertIn(b'id="project-folders-fallback"', homepage)
        self.assertEqual(homepage.count(b'class="project-link-card"'), 5)
        self.assertLess(homepage.index(b'id="links"'), homepage.index(b'id="projetos"'))
        self.assertLess(homepage.index(b'id="projetos"'), homepage.index(b'id="eixos"'))
        self.assertEqual(visitor.get("/admin/links").status_code, 302)
        self.assertEqual(visitor.post("/admin/links", data={"action": "save"}).status_code, 403)
        self.assertEqual(client.post("/admin/links", data={"action": "save"}).status_code, 403)

        with client.session_transaction() as session:
            csrf = session["csrf"]
        fields = dict(action="save", csrf=csrf, name="Projeto <novo>",
                      url="https://example.org/demo", description="Descrição de teste")
        self.assertEqual(client.post("/admin/links", data={**fields, "url": "javascript:alert(1)"}).status_code, 400)
        self.assertEqual(client.post("/admin/links", data={
            **fields, "logo": (BytesIO(b"<svg/>"), "logo.png")
        }).status_code, 400)
        image = BytesIO()
        Image.new("RGB", (480, 240)).save(image, "PNG")
        image.seek(0)
        self.assertEqual(client.post("/admin/links", data={**fields, "logo": (image, "logo.png")}).status_code, 303)
        self.assertIn(b"Projeto &lt;novo&gt;", visitor.get("/").data)
        self.assertIn(b'src="/project-logos/6"', visitor.get("/").data)
        self.assertIn(b"Logo atual", client.get("/admin/links/6").data)
        with visitor.get("/project-logos/6") as response:
            self.assertEqual(response.mimetype, "image/webp")
            with Image.open(BytesIO(response.data)) as normalized:
                self.assertEqual(normalized.size, (384, 192))
        self.assertEqual(client.post("/admin/links/6", data={**fields, "name": "Novo título"}).status_code, 303)
        self.assertIn("Novo título".encode(), visitor.get("/").data)
        self.assertEqual(client.post("/admin/links/6", data=dict(action="delete", csrf=csrf)).status_code, 400)
        self.assertEqual(client.post("/admin/links/6", data=dict(
            action="delete", csrf=csrf, confirm_delete="yes")).status_code, 303)
        self.assertEqual(visitor.get("/").data.count(b'class="project-link-card"'), 5)
        self.assertEqual(visitor.get("/project-logos/6").status_code, 404)

    def check_project_folder_assets(self, backend):
        with tempfile.TemporaryDirectory() as temp, patch.object(backend, "PROJECT_UI", Path(temp)):
            visitor = backend.app.test_client()
            self.assertNotIn(b"/project-ui/project-folders.js", visitor.get("/").data)
            for file in backend.PROJECT_UI_FILES:
                (Path(temp) / file).write_text("/* test bundle */")
            homepage = visitor.get("/").data
            for file in backend.PROJECT_UI_FILES:
                path = f"/project-ui/{file}"
                self.assertIn(path.encode(), homepage)
                with visitor.get(path) as response:
                    self.assertEqual(response.status_code, 200)
            (Path(temp) / "private.txt").touch()
            self.assertEqual(visitor.get("/project-ui/private.txt").status_code, 404)

    def check_team(self, backend, client):
        visitor = backend.app.test_client()
        path = "/admin/team"
        homepage = visitor.get("/").data
        self.assertIn(b'id="team-teacher">Professores', homepage)
        self.assertIn(b'id="team-student">Alunos', homepage)
        self.assertIn(b'id="team-motion" data-team-motion', homepage)
        self.assertIn(b'id="team-motion-fallback"', homepage)
        self.assertEqual(homepage.count(b'data-team-rail'), 2)
        self.assertEqual(homepage.count(b'class="team-card"'), 6)
        self.assertIn(b"Jessyca Almeida Bessa", homepage)
        self.assertEqual(visitor.get(path).status_code, 302)
        self.assertEqual(visitor.post(path).status_code, 403)
        self.assertEqual(client.post(path).status_code, 403)
        self.assertIn(b"Gerenciar equipe", client.get("/admin").data)
        self.assertIn(b"Jessyca Almeida Bessa", client.get(path).data)
        self.assertEqual(client.get(path + "/99").status_code, 404)
        with client.session_transaction() as session:
            csrf = session["csrf"]
        fields = dict(action="save", csrf=csrf, category="student", name="Perfil <teste>",
                      role="Informática", description="Pesquisa & extensão",
                      github_url="https://github.com/octocat", website_url="https://example.org/")
        self.assertEqual(client.post(path, data={**fields, "category": "other"}).status_code, 400)
        self.assertEqual(client.post(path, data={**fields, "github_url": "https://example.org/"}).status_code, 400)
        self.assertEqual(client.post(path, data={**fields, "website_url": "https://["}).status_code, 400)
        self.assertEqual(client.post(path, data={**fields, "photo": (BytesIO(b"invalid"), "photo.png")}).status_code, 400)
        photo = BytesIO()
        Image.new("RGB", (450, 300)).save(photo, "PNG")
        photo.seek(0)
        self.assertEqual(client.post(path, data={**fields, "photo": (photo, "photo.png")}).status_code, 303)
        homepage = visitor.get("/").data
        self.assertIn(b'id="team-profile-7"', homepage)
        self.assertIn(b'aria-controls="team-profile-7" aria-expanded="false"', homepage)
        self.assertIn(b"Perfil &lt;teste&gt;", homepage.split(b'id="team-student"')[1])
        self.assertIn("Pesquisa &amp; extensão".encode(), homepage)
        self.assertIn(b'href="https://github.com/octocat"', homepage)
        self.assertIn(b'href="https://example.org/"', homepage)
        edit = path + "/7"
        image_path = "/team-photos/7"
        self.assertEqual(client.post(edit, data={**fields, "category": "teacher"}).status_code, 303)
        self.assertIn(b"Perfil &lt;teste&gt;", visitor.get("/").data.split(b'id="team-student"')[0])
        self.assertNotIn(b"Perfil &lt;teste&gt;", visitor.get("/").data.split(b'id="team-student"')[1])
        with visitor.get(image_path) as response:
            self.assertEqual(response.mimetype, "image/webp")
            with Image.open(BytesIO(response.data)) as normalized:
                self.assertEqual(normalized.size, (384, 256))
        self.assertEqual(client.post(edit, data={**fields, "remove_photo": "yes"}).status_code, 303)
        self.assertEqual(visitor.get(image_path).status_code, 404)
        self.assertEqual(client.post(edit, data=dict(action="delete", csrf=csrf)).status_code, 400)
        self.assertEqual(client.post(edit, data=dict(action="delete", csrf=csrf, confirm_delete="yes")).status_code, 303)
        self.assertNotIn(b'id="team-profile-7"', visitor.get("/").data)
