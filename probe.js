(() => {
  "use strict";
  const API = "https://api.codenow.cn";
  const form = document.getElementById("credentials-form");
  const fieldset = document.getElementById("controls");
  const applicationInput = document.getElementById("application-id");
  const restKeyInput = document.getElementById("rest-key");
  const resultsBody = document.getElementById("results");
  const status = document.getElementById("status");
  let sequence = 0;
  let running = false;

  // Inputs deliberately have no name attribute. CSP additionally blocks form navigation.
  form.addEventListener("submit", event => event.preventDefault());

  function syntheticPayload() {
    const judgeIds = ["synthetic-judge-1", "synthetic-judge-2", "synthetic-judge-3"];
    return {
      rule: { versionId: "synthetic-rules-v1", rubricVersionId: "synthetic-rubric-v1", judgeIds, dropHighest: 0, dropLowest: 0 },
      records: [8000, 8100, 8200].map((totalUnits, index) => ({
        id: `synthetic-score-${index + 1}`, judgeId: judgeIds[index], totalUnits, active: true,
        ruleVersionId: "synthetic-rules-v1", rubricVersionId: "synthetic-rubric-v1",
        eventId: "synthetic-event", venueId: "synthetic-venue", entryId: "synthetic-entry"
      }))
    };
  }

  function unwrap(text) {
    let value = JSON.parse(text);
    // Bmob REST may wrap response.send's JSON string in a result property.
    for (let depth = 0; depth < 3; depth++) {
      if (typeof value === "string") value = JSON.parse(value);
      else if (value && typeof value === "object" && Object.prototype.hasOwnProperty.call(value, "result")) value = value.result;
      else break;
    }
    return value;
  }

  function appendResult(result) {
    document.getElementById("empty-row")?.remove();
    const row = document.createElement("tr");
    const values = [String(++sequence), result.label, result.httpStatus === null ? "—" : String(result.httpStatus),
      `${result.durationMs} ms`, result.passed ? "通过" : "未通过", result.errorName || "—"];
    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (index === 4) cell.dataset.outcome = result.passed ? "pass" : "fail";
      row.appendChild(cell);
    });
    resultsBody.appendChild(row);
    while (resultsBody.children.length > 40) resultsBody.firstElementChild.remove();
  }

  async function request(kind, label, credentials) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const started = performance.now();
    let httpStatus = null;
    let passed = false;
    let errorName = null;
    try {
      const path = kind === "timestamp" ? "/1/timestamp" : "/1/functions/phase0_calculate";
      const headers = {
        "X-Bmob-Application-Id": credentials.applicationId,
        "X-Bmob-REST-API-Key": credentials.restKey,
        "Content-Type": "application/json"
      };
      const options = { method: kind === "timestamp" ? "GET" : "POST", headers, mode: "cors",
        redirect: "error", credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", signal: controller.signal };
      if (kind !== "timestamp") options.body = JSON.stringify({ payload: JSON.stringify(syntheticPayload()) });
      const response = await fetch(API + path, options);
      httpStatus = response.status;
      const value = unwrap(await response.text());
      if (kind === "timestamp") {
        const timestamp = value?.timestamp;
        passed = response.ok && (typeof timestamp === "number" || typeof timestamp === "string") &&
          /^\d+(\.\d+)?$/.test(String(timestamp)) && Number(timestamp) > 0;
      } else {
        passed = response.ok && value?.ok === true && value.trustedOfficialResult === false &&
          value.exact?.numerator === 24300 && value.exact?.denominator === 300 && value.effectiveJudgeCount === 3 &&
          Array.isArray(value.raw) && value.raw.length === 3 && value.raw.every(row => row.excluded === null);
      }
    } catch (error) {
      // Fetch TypeError can have several causes. This page does not infer a specific CORS diagnosis.
      errorName = typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9_]{0,49}$/.test(error.name) ? error.name : "Error";
    } finally {
      clearTimeout(timeout);
    }
    const result = { label, httpStatus, durationMs: Math.round(performance.now() - started), passed, errorName };
    appendResult(result);
    return result;
  }

  async function run(kind, count) {
    if (running || !form.reportValidity()) return;
    let credentials = { applicationId: applicationInput.value.trim(), restKey: restKeyInput.value.trim() };
    if (!credentials.applicationId || !credentials.restKey) {
      status.textContent = "请输入测试应用的 Application ID 和 REST API Key。";
      return;
    }
    running = true;
    fieldset.disabled = true;
    status.textContent = `正在执行 ${count} 个请求…`;
    try {
      const results = await Promise.all(Array.from({ length: count }, (_, index) => request(kind,
        kind === "timestamp" ? "服务器时间" : count === 1 ? "合成均分 81" : `并发纯计算 ${index + 1}/8`, credentials)));
      const passed = results.filter(row => row.passed).length;
      status.textContent = `本次 ${count} 个请求，断言通过 ${passed} 个。结果仅反映本次浏览器请求。`;
    } finally {
      credentials = null;
      running = false;
      fieldset.disabled = false;
    }
  }

  document.getElementById("timestamp-button").addEventListener("click", () => run("timestamp", 1));
  document.getElementById("calculate-button").addEventListener("click", () => run("calculate", 1));
  document.getElementById("concurrent-button").addEventListener("click", () => run("calculate", 8));
  document.getElementById("clear-button").addEventListener("click", () => {
    if (running) return;
    form.reset();
    applicationInput.value = "";
    restKeyInput.value = "";
    resultsBody.replaceChildren();
    sequence = 0;
    status.textContent = "输入与结果已清空。";
    applicationInput.focus();
  });
})();
