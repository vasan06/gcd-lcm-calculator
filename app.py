"""Flask entry point for the GCD and LCM learning app."""

import math
import re

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 4096

MAX_DIGITS = 12
INTEGER_PATTERN = re.compile(r"[+-]?[0-9]{1,12}\Z")


def parse_integer(value):
    """Accept a signed integer or decimal string, not floats or booleans."""
    if type(value) is int:
        if abs(value) >= 10**MAX_DIGITS:
            raise ValueError("Enter integers of up to 12 digits each.")
        return value
    if isinstance(value, str) and INTEGER_PATTERN.fullmatch(value.strip()):
        return int(value.strip())
    raise ValueError("Enter integers of up to 12 digits each.")


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/api/calculate")
def calculate():
    data = request.get_json(silent=True)
    if not isinstance(data, dict) or "a" not in data or "b" not in data:
        return jsonify(error="Provide both integers: a and b."), 400

    try:
        a = parse_integer(data["a"])
        b = parse_integer(data["b"])
    except ValueError as exc:
        return jsonify(error=str(exc)), 400

    # The Python standard library is the authority for both results.
    gcd = math.gcd(a, b)
    lcm = math.lcm(a, b)

    # Return strings to preserve exact values in JavaScript beyond 2**53.
    return jsonify(a=str(a), b=str(b), gcd=str(gcd), lcm=str(lcm))


@app.errorhandler(413)
def payload_too_large(_error):
    return jsonify(error="The request is too large."), 413


if __name__ == "__main__":
    app.run()
