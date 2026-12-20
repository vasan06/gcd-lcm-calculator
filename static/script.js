(() => {
  "use strict";

  const root = document.getElementById("factor-dismantle-app");
  const q = (selector) => root.querySelector(selector);
  const aIn = q("#dismantle-a");
  const bIn = q("#dismantle-b");
  const error = q(".error");
  const format = (n) => n.toLocaleString("en-IN");
  const valid = (s) => /^[+-]?\d{1,12}$/.test(s.trim());

  let mode = "vis";
  let result = null;
  let cachedKey = null;
  let steps = [];
  let pos = 0;
  let playing = false;
  let timer = null;
  let requestId = 0;
  let controller = null;

  function stopPlayback() {
    clearTimeout(timer);
    timer = null;
    playing = false;
  }

  function cancelRequest() {
    requestId += 1;
    controller?.abort();
    controller = null;
    setLoading(false);
  }

  function setLoading(loading) {
    q("form").setAttribute("aria-busy", String(loading));
    q(".submit").disabled = loading;
    q(".submit").textContent = loading ? "Loading…" : mode === "calc" ? "Calculate" : "Start";
  }

  function clearError() {
    error.hidden = true;
    aIn.removeAttribute("aria-invalid");
    bIn.removeAttribute("aria-invalid");
  }

  function showError(message) {
    error.textContent = message;
    error.hidden = false;
  }

  function hideResults() {
    q(".board").hidden = true;
    q(".calc-grid").hidden = true;
  }

  function readInputs() {
    const a = aIn.value.trim();
    const b = bIn.value.trim();
    clearError();
    if (!valid(a) || !valid(b)) {
      aIn.setAttribute("aria-invalid", String(!valid(a)));
      bIn.setAttribute("aria-invalid", String(!valid(b)));
      showError("Enter two integers of up to 12 digits each.");
      return null;
    }
    return { a, b };
  }

  // Every calculation uses the Flask API; BigInt preserves exact returned values.
  async function calculate(reuse = false) {
    stopPlayback();
    cancelRequest();
    hideResults();
    const values = readInputs();
    if (!values) return;

    const key = `${values.a},${values.b}`;
    if (reuse && result && cachedKey === key) {
      showResult();
      return;
    }

    const activeId = requestId;
    controller = new AbortController();
    setLoading(true);
    try {
      const response = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
        signal: controller.signal,
      });
      const data = await response.json();
      if (activeId !== requestId) return;
      if (!response.ok) {
        showError(data.error || "Calculation failed. Please try again.");
        return;
      }
      result = { a: BigInt(data.a), b: BigInt(data.b), gcd: BigInt(data.gcd), lcm: BigInt(data.lcm) };
      cachedKey = key;
      showResult();
    } catch (err) {
      if (activeId === requestId && err.name !== "AbortError") {
        showError("Couldn't reach the calculator. Please try again.");
      }
    } finally {
      if (activeId === requestId) {
        controller = null;
        setLoading(false);
      }
    }
  }

  function block(value, color = "", fresh = false) {
    const element = document.createElement("span");
    element.className = `block${color ? ` ${color}` : ""}${fresh ? " fresh" : ""}`;
    element.textContent = format(value);
    if (element.textContent.length > 6) element.classList.add("large");
    return element;
  }

  function multiplySign() {
    const element = document.createElement("span");
    element.className = "multiply";
    element.textContent = "×";
    element.setAttribute("aria-hidden", "true");
    return element;
  }

  function placeholder(text) {
    const element = document.createElement("span");
    element.className = "tray-placeholder";
    element.textContent = text;
    return element;
  }

  function renderBlocks(container, values, defaultColor, matched = [], fresh = []) {
    container.replaceChildren();
    values.forEach((value, index) => {
      if (index) container.appendChild(multiplySign());
      const color = matched.includes(index) ? "shared" : value === 1 ? "neutral" : defaultColor;
      container.appendChild(block(value, color, fresh.includes(index)));
    });
  }

  function renderTray(container, items) {
    container.replaceChildren();
    items.forEach((item, index) => {
      if (index) container.appendChild(multiplySign());
      container.appendChild(block(item.value, item.color));
    });
  }

  function drawDots(p, r, orange) {
    const visual = q(".group-visual");
    visual.replaceChildren();
    visual.hidden = !(p <= 6 && r <= 12 && p * r <= 48);
    if (visual.hidden) return;
    for (let i = 0; i < p; i += 1) {
      const row = document.createElement("div");
      row.className = `dot-row${orange ? " orange" : ""}`;
      for (let j = 0; j < r; j += 1) {
        const dot = document.createElement("span");
        dot.className = "array-dot";
        row.appendChild(dot);
      }
      visual.appendChild(row);
    }
    visual.setAttribute("aria-label", `${p} groups of ${r} dots`);
  }

  function equation(parts) {
    const element = q(".equation-line");
    element.replaceChildren();
    element.hidden = !parts.length;
    parts.forEach((part) => {
      if (typeof part === "object") element.appendChild(block(part.value, part.color));
      else {
        const span = document.createElement("span");
        span.textContent = part;
        element.appendChild(span);
      }
    });
  }

  function setNumber(selector, value) {
    const element = q(selector);
    element.textContent = format(value);
    element.classList.toggle("long", element.textContent.length > 11);
  }

  function showResult() {
    if (mode === "calc") {
      setNumber(".calc-gcd", result.gcd);
      setNumber(".calc-lcm", result.lcm);
      q(".calc-grid").hidden = false;
    } else {
      steps = window.FactorSteps.buildSteps(result.a, result.b);
      pos = 0;
      q(".board").hidden = false;
      render();
    }
  }

  function updateControls() {
    const end = pos >= steps.length - 1;
    const upcoming = steps[pos + 1];
    q(".previous").disabled = pos <= 0;
    q(".next").disabled = !steps.length;
    q(".play").disabled = !steps.length || end;
    q(".play").textContent = playing ? "Ⅱ Pause" : "▶ Play";
    q(".next").textContent = end ? "Restart ↺"
      : upcoming?.kind === "split" ? "Split next →"
      : ["readyMatch", "match", "noMatch"].includes(upcoming?.kind) ? "Match →"
      : ["gcd", "specialGcd"].includes(upcoming?.kind) ? "Build GCD →" : "Build LCM →";

    const percent = steps.length > 1 ? (pos / (steps.length - 1)) * 100 : 0;
    q(".progress-bar-value").style.width = `${percent}%`;
    q(".progress-line").setAttribute("aria-valuenow", String(Math.round(percent)));
  }

  function describeStep(step) {
    const title = q(".step-title");
    const note = q(".step-note");
    const { a, b, gcd } = result;
    switch (step.kind) {
      case "start":
        title.textContent = "Break into blocks";
        note.textContent = `${a < 0n || b < 0n ? "Use the positive sizes of the numbers. " : ""}Break each number into smaller numbers that multiply to make it.`;
        break;
      case "split": {
        title.textContent = `Break ${format(step.old)}`;
        note.textContent = `${format(step.p)} groups of ${format(step.r)} make ${format(step.old)}.`;
        const color = step.which === "a" ? "" : "orange";
        equation([format(step.old), "=", { value: step.p, color }, "×", { value: step.r, color }]);
        drawDots(step.p, step.r, step.which === "b");
        break;
      }
      case "readyMatch":
        title.textContent = "The smallest blocks";
        note.textContent = "Every block greater than 1 is now prime. It cannot split into two whole numbers greater than 1. Find the matching blocks.";
        break;
      case "match":
        title.textContent = `Match two ${format(step.value)}s`;
        note.textContent = "One matching block from each number becomes one shared block.";
        equation([{ value: step.value, color: "" }, "=", { value: step.value, color: "orange" }, "→", { value: step.value, color: "shared" }]);
        break;
      case "noMatch":
        title.textContent = "No matching blocks";
        note.textContent = "Both numbers share no prime factors. Their GCD is 1.";
        break;
      case "gcd":
        title.textContent = "Build the GCD";
        note.textContent = "Multiply just the shared blocks.";
        break;
      case "lcm":
        title.textContent = "Build the LCM";
        note.textContent = "Multiply the shared blocks once, together with every leftover block.";
        break;
      case "specialStart":
        title.textContent = "Zero is special";
        note.textContent = "Zero cannot be broken into prime blocks.";
        break;
      case "specialGcd":
        title.textContent = "Find the GCD";
        note.textContent = gcd === 0n ? "GCD(0, 0) is 0." : "Every positive number divides zero. So the other number's size is the GCD.";
        break;
      case "specialLcm":
        title.textContent = "Find the LCM";
        note.textContent = "If either number is zero, the LCM is zero.";
        break;
    }
  }

  function render() {
    if (!steps.length || !result) return;
    const step = steps[pos];
    const matching = ["readyMatch", "match", "noMatch", "gcd", "lcm"].includes(step.kind);
    const building = ["gcd", "lcm", "specialGcd", "specialLcm"].includes(step.kind);
    const final = ["lcm", "specialLcm"].includes(step.kind);
    const phase = building ? 2 : matching ? 1 : 0;

    q(".step-count").textContent = `Step ${pos + 1} of ${steps.length}`;
    root.querySelectorAll(".phase").forEach((element, index) => {
      element.classList.toggle("current", index === phase);
      element.classList.toggle("done", index < phase);
    });

    q(".original-a").textContent = format(result.a);
    q(".original-b").textContent = format(result.b);
    const freshA = step.kind === "split" && step.which === "a" ? [step.idx, step.idx + 1] : [];
    const freshB = step.kind === "split" && step.which === "b" ? [step.idx, step.idx + 1] : [];
    renderBlocks(q(".lane-a"), step.a, "", step.aMatched, freshA);
    renderBlocks(q(".lane-b"), step.b, "orange", step.bMatched, freshB);

    q(".group-visual").hidden = true;
    equation([]);
    q(".workbench").hidden = !matching && !building;
    q(".tray-result.gcd").hidden = !building;
    q(".tray-result.lcm").hidden = !final;
    describeStep(step);

    if (matching || building) {
      const shared = q(".shared-tray");
      const all = q(".all-tray");
      const sharedItems = step.common.map((value) => ({ value, color: "shared" }));
      if (sharedItems.length) renderTray(shared, sharedItems);
      else if (step.kind.startsWith("special")) renderTray(shared, [{ value: result.gcd, color: "shared" }]);
      else if (["gcd", "lcm"].includes(step.kind)) renderTray(shared, [{ value: 1, color: "neutral" }]);
      else shared.replaceChildren(placeholder("None yet"));

      if (final) {
        if (step.kind === "specialLcm") renderTray(all, [{ value: 0, color: "neutral" }]);
        else {
          const items = [
            ...sharedItems,
            ...step.leftA.map((value) => ({ value, color: "" })),
            ...step.leftB.map((value) => ({ value, color: "orange" })),
          ];
          renderTray(all, items.length ? items : [{ value: 1, color: "neutral" }]);
        }
      } else all.replaceChildren(placeholder("Wait for the LCM step"));

      q(".tray-result.gcd").textContent = `= ${format(result.gcd)}`;
      q(".tray-result.lcm").textContent = `= ${format(result.lcm)}`;
    }
    if (final) stopPlayback();
    updateControls();
  }

  function setMode(which) {
    mode = which;
    q(".nav-calc").setAttribute("aria-pressed", String(which === "calc"));
    q(".nav-vis").setAttribute("aria-pressed", String(which === "vis"));
    q(".calculator").hidden = which !== "calc";
    q(".visualization").hidden = which !== "vis";
    q(".page-title").textContent = which === "calc" ? "Calculator" : "Visualize";
    calculate(true);
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing) return;
    timer = setTimeout(() => {
      if (pos < steps.length - 1) {
        pos += 1;
        render();
        schedule();
      } else stopPlayback();
    }, 1150);
  }

  q("form").addEventListener("submit", (event) => {
    event.preventDefault();
    calculate();
  });
  q(".nav-calc").addEventListener("click", () => setMode("calc"));
  q(".nav-vis").addEventListener("click", () => setMode("vis"));
  q(".calc-visual").addEventListener("click", () => setMode("vis"));
  root.querySelectorAll(".sample").forEach((button) => button.addEventListener("click", () => {
    aIn.value = button.dataset.a;
    bIn.value = button.dataset.b;
    calculate();
  }));
  [aIn, bIn].forEach((input) => input.addEventListener("input", () => {
    stopPlayback();
    cancelRequest();
    clearError();
    hideResults();
  }));
  q(".previous").addEventListener("click", () => {
    stopPlayback();
    if (pos > 0) { pos -= 1; render(); }
  });
  q(".next").addEventListener("click", () => {
    stopPlayback();
    pos = pos >= steps.length - 1 ? 0 : pos + 1;
    render();
  });
  q(".play").addEventListener("click", () => {
    if (playing) { stopPlayback(); updateControls(); }
    else if (pos < steps.length - 1) { playing = true; updateControls(); schedule(); }
  });

  calculate();
})();
