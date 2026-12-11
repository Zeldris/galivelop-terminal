"""galivelop-product.json: what the marketplace reads at the release tag (T55)."""
import json
import re
import unittest
from fnmatch import fnmatchcase
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MANIFEST = ROOT / "galivelop-product.json"
WORKFLOW = ROOT / ".github" / "workflows" / "paquetes.yml"


def release_files():
    """The files paquetes.yml uploads to the release."""
    text = WORKFLOW.read_text(encoding="utf-8")
    return sorted(set(re.findall(r"salida/(galivelop-terminal-[a-z]+\.[A-Za-z]+)", text)))


class ProductManifest(unittest.TestCase):
    def setUp(self):
        self.assertTrue(MANIFEST.is_file(), "galivelop-product.json is missing")
        self.manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    def test_icon_is_a_file_of_the_repo(self):
        self.assertTrue((ROOT / self.manifest["icon"]).is_file(), "the icon does not exist")

    def test_description_in_the_three_languages(self):
        for language in ("es", "gl", "en"):
            self.assertTrue(self.manifest["description"].get(language, "").strip(), language)

    def test_each_asset_matches_one_release_file(self):
        files = release_files()
        self.assertTrue(files, "no release files found in paquetes.yml")
        for platform, downloads in self.manifest["platforms"].items():
            for download in downloads:
                matches = [f for f in files if fnmatchcase(f, download["asset"])]
                self.assertEqual(len(matches), 1, f"{platform}: {download['asset']} matches {matches}")


if __name__ == "__main__":
    unittest.main()
