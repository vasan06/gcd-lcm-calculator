/* Build the teaching visualization. Actual results come from Flask. */
(function (root) {
  "use strict";

  function smallestFactor(n) {
    if (n < 2) return n;
    if (n % 2 === 0) return 2;
    for (let divisor = 3; divisor * divisor <= n; divisor += 2) {
      if (n % divisor === 0) return divisor;
    }
    return n;
  }

  function buildSteps(a, b) {
    // The API restricts each input to 12 digits, within Number's exact range.
    const magnitude = (n) => Number(n < 0n ? -n : n);
    const rowA = [magnitude(BigInt(a))];
    const rowB = [magnitude(BigInt(b))];
    const common = [];
    const aMatched = [];
    const bMatched = [];
    const steps = [];

    function push(kind, details = {}) {
      steps.push({
        kind,
        a: [...rowA],
        b: [...rowB],
        common: [...common],
        aMatched: [...aMatched],
        bMatched: [...bMatched],
        ...details,
      });
    }

    // Zero has no prime factorization, so teach its separate rules.
    if (rowA[0] === 0 || rowB[0] === 0) {
      push("specialStart");
      push("specialGcd");
      push("specialLcm");
      return steps;
    }

    push("start");
    for (const [which, row] of [["a", rowA], ["b", rowB]]) {
      // Each split extracts the smallest prime from the remaining block.
      while (true) {
        const idx = row.length - 1;
        const old = row[idx];
        const p = smallestFactor(old);
        if (old < 2 || p === old) break;
        const r = old / p;
        row.splice(idx, 1, p, r);
        push("split", { which, old, p, r, idx });
      }
    }

    push("readyMatch");
    for (let i = 0; i < rowA.length; i += 1) {
      // 1 is the empty product, not a prime block.
      if (rowA[i] === 1) continue;
      const j = rowB.findIndex((n, j) => n === rowA[i] && !bMatched.includes(j));
      if (j === -1) continue;
      aMatched.push(i);
      bMatched.push(j);
      common.push(rowA[i]);
      push("match", { i, j, value: rowA[i] });
    }
    if (!common.length) push("noMatch");

    const leftA = rowA.filter((n, i) => n !== 1 && !aMatched.includes(i));
    const leftB = rowB.filter((n, i) => n !== 1 && !bMatched.includes(i));
    push("gcd", { leftA, leftB });
    push("lcm", { leftA, leftB });
    return steps;
  }

  const api = Object.freeze({ buildSteps });
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FactorSteps = api;
})(typeof window === "object" ? window : globalThis);
