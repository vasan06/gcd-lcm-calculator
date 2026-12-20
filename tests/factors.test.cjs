const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildSteps } = require("../static/factors.js");

const product = (values) => values.reduce((p, value) => p * BigInt(value), 1n);

function expectedGcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

test("12 and 18 dismantle, match and rebuild to 6 and 36", () => {
  const steps = buildSteps(12n, 18n);
  assert.equal(steps[0].kind, "start");
  assert.deepEqual(steps[1].a, [2, 6]);
  assert.deepEqual(steps[2].a, [2, 2, 3]);
  const end = steps.at(-1);
  assert.deepEqual(end.common, [2, 3]);
  assert.deepEqual(end.leftA, [2]);
  assert.deepEqual(end.leftB, [3]);
  assert.equal(product(end.common), 6n);
  assert.equal(product([...end.common, ...end.leftA, ...end.leftB]), 36n);
});

test("positive pairs preserve products in every dismantling step", () => {
  for (let a = 1n; a <= 35n; a += 1n) {
    for (let b = 1n; b <= 35n; b += 1n) {
      const steps = buildSteps(a, b);
      for (const step of steps) {
        assert.equal(product(step.a), a);
        assert.equal(product(step.b), b);
      }
      const end = steps.at(-1);
      const gcd = expectedGcd(a, b);
      assert.equal(product(end.common), gcd);
      assert.equal(product([...end.common, ...end.leftA, ...end.leftB]), a * b / gcd);
    }
  }
});

test("zero is given its own explanation", () => {
  for (const [a, b] of [[0n, 12n], [12n, 0n], [0n, 0n]]) {
    assert.deepEqual(buildSteps(a, b).map((step) => step.kind), ["specialStart", "specialGcd", "specialLcm"]);
  }
});

test("negative inputs use magnitude and large primes remain intact", () => {
  const negative = buildSteps(-15n, 20n).at(-1);
  assert.equal(product(negative.a), 15n);
  assert.equal(product(negative.common), 5n);
  const large = buildSteps(999999999989n, 999999999989n).at(-1);
  assert.deepEqual(large.common, [999999999989]);
});
