import os
import subprocess
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_tag_version as c  # noqa: E402

CARGO = '[workspace]\nmembers = ["app"]\n\n[workspace.package]\nversion = "1.0.0"\nedition = "2024"\n\n[profile.release]\nversion = "9"\n'
SCRIPT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "check_tag_version.py")


class TagVersion(unittest.TestCase):
    def test_coincide(self):
        self.assertEqual(c.check("v1.0.0", CARGO), "1.0.0")

    def test_no_coincide_dice_por_que(self):
        with self.assertRaises(c.CheckError) as e:
            c.check("v1.0.1", CARGO)
        self.assertIn("no coincide con la versión 1.0.0", str(e.exception))
        self.assertIn("único sitio de la versión", str(e.exception))

    def test_prelanzamiento_no_es_la_version(self):
        with self.assertRaises(c.CheckError):
            c.check("v1.0.0-rc1", CARGO)

    def test_sin_version_en_workspace(self):
        with self.assertRaises(c.CheckError) as e:
            c.workspace_version('[package]\nversion = "1.0.0"\n')
        self.assertIn("[workspace.package]", str(e.exception))

    def test_el_repo_real_con_su_propia_version(self):
        with open(os.path.join(c.REPO, c.CARGO), encoding="utf-8") as f:
            v = c.workspace_version(f.read())
        r = subprocess.run([sys.executable, SCRIPT, "v" + v], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        r = subprocess.run([sys.executable, SCRIPT, "v0.0.0-x"], capture_output=True, text=True)
        self.assertEqual(r.returncode, 1)
        self.assertIn("no coincide", r.stdout)


if __name__ == "__main__":
    unittest.main()
