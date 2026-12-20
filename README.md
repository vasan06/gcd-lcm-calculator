# GCD & LCM Calculator

A Flask web application that calculates the greatest common divisor (GCD) and least common multiple (LCM) of two integers. It includes a clean calculator and a step-by-step visual learning mode.

**Live application:** [GCD & LCM Calculator](https://gcd-lcm-calculator-psi.vercel.app)

## Features

- Calculate GCD and LCM using Python's built-in `math.gcd()` and `math.lcm()`.
- Visualize numbers as multiplication blocks: break each number into factors, match shared blocks, and build both answers.
- Step forward, go back, or play the process automatically. Small factor splits also show groups of dots.
- Accept zero, negative integers, and integers of up to 12 digits; preserve exact large results.
- Responsive light interface with input validation. No database or API key is required.

## Technology stack

- Backend: Python 3.9+ and Flask
- Frontend: HTML, CSS, JavaScript
- Deployment: Vercel (Flask-compatible serverless hosting)

## Run locally

```bash
git clone https://github.com/vasan06/gcd-lcm-calculator.git
cd gcd-lcm-calculator
python -m venv .venv
```

Activate the environment:

```bash
# Windows (PowerShell)
.venv\Scripts\Activate.ps1

# macOS / Linux
source .venv/bin/activate
```

```bash
python -m pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`. Select **Calculator** for immediate results or **Visualize** to explore the steps.

## Backend API

`POST /api/calculate`

Request:

```json
{"a":"12","b":"18"}
```

Response:

```json
{"a":"12","b":"18","gcd":"6","lcm":"36"}
```

The API also accepts JSON integers. Response values are decimal strings so JavaScript can display exact results, including LCM values beyond its safe integer range. Invalid or missing inputs return HTTP 400. The maximum request body size is 4 KiB.

The Flask endpoint computes both results. JavaScript only constructs the teaching animation and displays the returned results. Zero uses a separate explanation because it has no prime factorization.

## Test

```bash
python -m unittest discover -s tests -v
node --test tests/factors.test.cjs
```

The Python tests cover the HTTP API, validation, static resources and number edge cases. The JavaScript tests check the factor splits, matching, and assembly across 1,225 positive input pairs and selected edge cases. Node.js 18 or newer is required only for the JavaScript tests.

## Deploy to Vercel

1. Merge the approved pull request into `main`.
2. Sign in to Vercel and import the GitHub repository as a new project.
3. Use the repository root as the project root. Vercel recognizes the Flask application in `app.py` and installs `requirements.txt`.
4. Deploy the project and open the generated HTTPS URL.

No environment variables or database setup are required. The Hobby plan has free-tier usage limits and can have occasional cold starts; the application is deployed and available at the live URL above.

## Repository structure

```text
gcd-lcm-calculator/
├── app.py
├── requirements.txt
├── templates/
│   └── index.html
├── static/
│   ├── style.css
│   ├── factors.js
│   └── script.js
├── tests/
│   ├── test_app.py
│   └── factors.test.cjs
├── .gitignore
└── README.md
```
