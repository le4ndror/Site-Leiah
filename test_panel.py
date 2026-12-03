import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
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
                self.assertEqual(submit("christmas").status_code, 303)
                visitor = backend.app.test_client()
                holiday = visitor.get("/").data
                self.assertIn(b'class="winter"', holiday)
                self.assertIn(b'class="holiday-ornaments"', holiday)
                self.assertIn(b'href="/christmas.css"', holiday)
                for asset in ("/christmas.css", "/assets/hat.svg", "/assets/garland.svg", "/assets/frost.svg"):
                    with visitor.get(asset) as response:
                        self.assertEqual(response.status_code, 200)
                self.assertEqual(submit("default").status_code, 303)
                original = visitor.get("/").data
                self.assertNotIn(b'class="winter"', original)
                self.assertNotIn(b'class="holiday-ornaments"', original)
                self.assertNotIn(b'href="/christmas.css"', original)
                self.assertEqual(submit("logout").status_code, 303)
                client.get("/admin")
                self.assertEqual(submit("christmas").status_code, 403)
                for i in range(5):
                    self.assertEqual(submit("login", password="no").status_code, 401)
                self.assertEqual(submit("login", password="no").status_code, 429)
                self.assertEqual(client.get("/assets/../app.py").status_code, 404)
                self.assertEqual(client.get("/.secrets/root.hash").status_code, 404)
