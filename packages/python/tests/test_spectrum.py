from unittest import TestCase
from feather_sdk.spectrum import Spectrum


class TestSpectrum(TestCase):
    def test_product_independent_projection_and_withdrawal(self):
        for layout in (["dates", "location", "rooms"], ["scenes", "camera", "lights"]):
            a, b, c = layout
            s = Spectrum({"detail": [c, b, a]})
            branch = s.learn({}, b, allowed=True)
            self.assertEqual(s.project(branch, layout, allowed=True, template="detail", limit=1).leading, (a,))
            second = s.learn(branch, b, allowed=True)
            self.assertEqual(branch, {b: 1})
            view = s.project(second, layout, allowed=True, template="detail", limit=2)
            self.assertEqual((view.leading, view.more), ((b,c), (a,)))
            self.assertEqual(s.project(second, [c,a], allowed=True, chosen=[a,b]).leading, (a,c))
            self.assertEqual(s.learn(second, b, allowed=False), {})
            self.assertEqual(s.project(second, layout, allowed=False, template="detail").leading, tuple(layout))

    def test_no_untrusted_content_or_action_creation(self):
        s = Spectrum({"specialist": ["a", "b"]})
        branch = s.learn({"a": 30, "b": True, "raw text": 500}, "pay", allowed=True)
        self.assertEqual(branch, {"a": 3})
        self.assertEqual(s.project(branch, [], allowed=True, chosen=["pay"]).leading, ())
        self.assertEqual(s.project(branch, ["b"], allowed=True, template="unknown").leading, ("b",))
        with self.assertRaises(ValueError):
            Spectrum({}, threshold=1)

    def test_analyze_capabilities_before_designing_starters(self):
        from feather_sdk.spectrum import Task, analyze
        tasks = [Task("shop", "Find a size", "compare", ("sizes", "photos"), ("checkout",)),
                 Task("catalog", "Compare colors", "compare", ("photos", "colors"))]
        self.assertEqual(analyze(tasks, dict.fromkeys(("photos","sizes","colors"), "Select")),
                         {"compare": ("photos", "sizes", "colors")})
        with self.assertRaises(ValueError):
            analyze(tasks, {"photos": "Select"})
        with self.assertRaises(ValueError):
            analyze([Task("shop", "Buy", "review", ("pay",), ("pay",))], {"pay": "Button"})
