"""Run: python3 -m unittest discover -s tests -v   (needs ffmpeg and numpy)"""
import json, os, subprocess, sys, tempfile, unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import words  # noqa: E402

def seg(text, a, b):
    return {"text": text, "offsets": {"from": a, "to": b}}

class WordsTest(unittest.TestCase):
    def test_merges_split_words_and_drops_tags(self):
        data = {"transcription": [seg(" Merhaba", 0, 400), seg(" kanal", 400, 700), seg("daki", 700, 900), seg(" [MUSIC]", 900, 1000)]}
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(data, f)
        w = words.load_words(f.name)
        self.assertEqual([x["w"] for x in w], ["Merhaba", "kanaldaki"])
        self.assertEqual(w[1]["e"], 0.9)

    def test_fixes_keep_punctuation(self):
        w = words.apply_fixes([{"w": "cloud,", "s": 0, "e": 1}, {"w": "Cloud'la", "s": 1, "e": 2}], {"cloud": "Claude"})
        self.assertEqual(w[0]["w"], "Claude,")
        self.assertEqual(w[1]["w"], "Cloud'la")  # suffixed forms are left alone on purpose

class CheckTest(unittest.TestCase):
    def run_check(self, vf, af):
        with tempfile.TemporaryDirectory() as d:
            out = os.path.join(d, "v.mp4")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", vf, "-f", "lavfi", "-i", af, "-t", "4",
                            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", out], check=True)
            return subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "check.py"), out], capture_output=True, text=True)

    def test_flags_frozen_black_and_quiet(self):
        r = self.run_check("color=c=black:s=320x240:r=30", "sine=f=440:sample_rate=48000,volume=0.001")
        self.assertEqual(r.returncode, 2)
        self.assertIn("FROZEN", r.stdout)
        self.assertIn("BLACK", r.stdout)
        self.assertIn("AUDIO", r.stdout)

    def test_moving_loud_video_is_clean(self):
        r = self.run_check("testsrc2=s=320x240:r=30", "sine=f=440:sample_rate=48000,volume=0.25")
        self.assertIn("LUFS", r.stdout)
        self.assertNotIn("FROZEN", r.stdout)
        self.assertNotIn("BLACK", r.stdout)

class CutTest(unittest.TestCase):
    def test_cut_snaps_to_pause_and_shortens(self):
        with tempfile.TemporaryDirectory() as d:
            src, out = os.path.join(d, "in.wav"), os.path.join(d, "out.wav")
            # 1 s tone, 0.5 s silence, 1 s tone, 0.5 s silence, 1 s tone = 4 s
            tone = "sine=f=300:d=1:sample_rate=48000"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", tone, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono:d=0.5",
                            "-f", "lavfi", "-i", tone, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono:d=0.5", "-f", "lavfi", "-i", tone,
                            "-filter_complex", "[0][1][2][3][4]concat=n=5:v=0:a=1", "-ac", "1", src], check=True)
            # remove the middle tone, with edges given 0.2 s off (as whisper often is)
            r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "cut_audio.py"), src, out, "--remove", "1.45-2.35"],
                               capture_output=True, text=True, check=True)
            self.assertIn("cut 1.25-2.75", r.stdout)
            dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out],
                                       capture_output=True, text=True).stdout)
            self.assertAlmostEqual(dur, 2.5, delta=0.1)

class PlanTest(unittest.TestCase):
    def test_bundled_example_plan_is_valid(self):
        r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "validate_plan.py"), os.path.join(ROOT, "template")], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout)

if __name__ == "__main__":
    unittest.main()

class SoundTest(unittest.TestCase):
    def test_mix_hits_minus_14_lufs_and_keeps_voice(self):
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "public", "audio"))
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=220:sample_rate=48000,volume=0.3", "-t", "6",
                            os.path.join(d, "public", "audio", "voice.m4a")], check=True)
            plan = {"fps": 24, "width": 1080, "height": 1920, "durationSec": 6, "audio": "audio/voice.m4a", "scenes": [
                {"type": "hook", "from": 0, "to": 3, "lines": ["a", "b"], "at": [0, 1], "highlight": "b"},
                {"type": "terminal", "from": 3, "to": 6, "transition": "slide", "lines": [{"text": "ls", "kind": "cmd", "at": 0.2}],
                 "stamp": {"text": "TUTTU", "tone": "green", "at": 1.0}}]}
            json.dump(plan, open(os.path.join(d, "plan.json"), "w"))
            r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "sound.py"), d], capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)
            p = json.load(open(os.path.join(d, "plan.json")))
            self.assertEqual((p["audio"], p["voice"]), ("audio/mix.m4a", "audio/voice.m4a"))
            m = subprocess.run(["ffmpeg", "-hide_banner", "-i", os.path.join(d, "public", "audio", "mix.m4a"), "-af", "ebur128", "-f", "null", "-"],
                               capture_output=True, text=True).stderr
            lufs = float(m[m.rindex("I:"):].split()[1])
            self.assertAlmostEqual(lufs, -14, delta=1.0)
