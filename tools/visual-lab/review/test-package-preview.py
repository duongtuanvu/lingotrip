import importlib.util
from pathlib import Path
import tempfile
import unittest

loader = importlib.util.spec_from_file_location(
    "preview", Path(__file__).with_name("package-preview.py")
)
preview = importlib.util.module_from_spec(loader)
loader.loader.exec_module(preview)


class PackageTest(unittest.TestCase):
    def setUp(self):
        handle = tempfile.TemporaryDirectory()
        self.addCleanup(handle.cleanup)
        self.base = Path(handle.name)
        self.root = self.base / "dist"
        self.root.mkdir()
        for page in preview.PAGES:
            (self.root / page).write_text("<!doctype html>")
        (self.root / "assets").mkdir()
        self.output = self.base / "packed.zip"

    def test_two_identical_archives(self):
        (self.root / "assets/main.js").write_text("console.log('fixture')")
        one = preview.package(self.root, self.output)
        second = preview.package(self.root, self.base / "two.zip")
        self.assertEqual(one, second)
        self.assertEqual(set(one["files"]), {"studio.html", "index.html", "assets/main.js"})

    def test_reject_app_worker_extra_files_and_links(self):
        for filename in ("sw.js", "service-worker.js", "private.json", ".env"):
            p = self.root / "assets" / filename
            p.write_text("unwanted")
            with self.assertRaises(ValueError):
                preview.package(self.root, self.output)
            p.unlink()
        link = self.root / "assets" / "escape.js"
        link.symlink_to(self.root / "studio.html")
        with self.assertRaises(ValueError):
            preview.package(self.root, self.output)

    def test_reject_unknown_audio_bytes_and_other_mp3(self):
        for filename in ("tea-fixture.mp3", "thanks-fixture.mp3", "other.mp3"):
            p = self.root / "assets" / filename
            p.write_bytes(b"unverified")
            with self.assertRaisesRegex(ValueError, "unknown audio|unexpected"):
                preview.package(self.root, self.output)
            p.unlink()

    def test_bound_and_required_entries(self):
        (self.root / "assets/huge.webp").write_bytes(b"x" * preview.LIMIT)
        with self.assertRaisesRegex(ValueError, "budget"):
            preview.package(self.root, self.output)
        (self.root / "assets/huge.webp").unlink()
        (self.root / "studio.html").unlink()
        with self.assertRaisesRegex(ValueError, "both"):
            preview.package(self.root, self.output)


if __name__ == "__main__":
    unittest.main()
