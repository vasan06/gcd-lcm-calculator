import math
import unittest

from app import app


class CalculatorApiTests(unittest.TestCase):
    def setUp(self):
        app.config["TESTING"] = True
        self.client = app.test_client()

    def test_home_and_static_assets(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"Visualize", response.data)
        for path in ("style.css", "factors.js", "script.js"):
            with self.subTest(path=path):
                asset = self.client.get(f"/static/{path}")
                self.assertEqual(asset.status_code, 200)
                asset.close()

    def test_positive_signed_zero_and_large_integers(self):
        for a, b in [(12, 18), (7, 11), (8, 20), (-15, 20), (-12, -18),
                     (0, 12), (12, 0), (0, 0), (1, 1), (999999999989, 999999999997)]:
            with self.subTest(a=a, b=b):
                response = self.client.post("/api/calculate", json={"a": str(a), "b": str(b)})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json, {
                    "a": str(a), "b": str(b),
                    "gcd": str(math.gcd(a, b)), "lcm": str(math.lcm(a, b)),
                })

    def test_native_json_integers(self):
        response = self.client.post("/api/calculate", json={"a": 24, "b": 36})
        self.assertEqual(response.json["gcd"], "12")
        self.assertEqual(response.json["lcm"], "72")

    def test_signed_and_whitespace_strings(self):
        response = self.client.post("/api/calculate", json={"a": " +12 ", "b": "-18"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json["gcd"], "6")
        self.assertEqual(response.json["lcm"], "36")

    def test_invalid_input(self):
        for value in (None, True, 1.5, "", "2.5", "1e4", "abc", "1000000000000", 10**12, [], {}):
            with self.subTest(value=value):
                response = self.client.post("/api/calculate", json={"a": value, "b": 18})
                self.assertEqual(response.status_code, 400)
                self.assertIn("error", response.json)

    def test_missing_and_malformed_payload(self):
        for data in ({}, {"a": 1}, [], "12"):
            with self.subTest(data=data):
                self.assertEqual(self.client.post("/api/calculate", json=data).status_code, 400)
        self.assertEqual(self.client.post("/api/calculate", data="{bad json", content_type="application/json").status_code, 400)

    def test_request_size_limit(self):
        response = self.client.post("/api/calculate", json={"a": "1" * 5000, "b": "2"})
        self.assertEqual(response.status_code, 413)
        self.assertIn("error", response.json)


if __name__ == "__main__":
    unittest.main()
