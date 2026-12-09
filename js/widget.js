(() => {
  "use strict";

  const widgetRoots = document.querySelectorAll('[id="weight-check"]');
  if (widgetRoots.length === 0) {
    console.warn("Widget initialization stopped: missing #weight-check.");
    return;
  }
  if (widgetRoots.length > 1) {
    console.warn(
      "Widget initialization stopped: multiple instances require unique markup IDs.",
    );
    return;
  }

  const widgetRoot = widgetRoots[0];
  if (widgetRoot.dataset.weightWidgetInitialized === "true") {
    return;
  }

  const requiredIds = [
    "weight-form",
    "weight-unit",
    "weight-check-title",
    "weight-chart-caption",
    "prev-weight-unit",
    "curr-weight-unit",
    "range-weight-unit",
    "prev-weight",
    "curr-weight",
    "weighing-date",
    "days-output",
    "range-min",
    "range-max",
    "sensitivity",
    "same-time",
    "hint-same-time",
    "reset-btn",
    "prev-source-note",
    "prev-unlock-btn",
    "prev-lock-btn",
    "error-prev-weight",
    "error-curr-weight",
    "error-days",
    "error-range",
    "error-sensitivity",
    "error-same-time",
    "result",
    "result-change",
    "result-percent",
    "result-rate",
    "result-status",
    "result-status-text",
    "result-alert",
    "result-alert-text",
  ];
  const elements = {};

  for (const id of requiredIds) {
    const element = widgetRoot.querySelector(`#${id}`);
    if (!element) {
      console.warn(`Widget initialization stopped: missing #${id}.`);
      return;
    }
    elements[id] = element;
  }

  const statusIcon = elements["result-status"].querySelector("svg use");
  const alertIcon = elements["result-alert"].querySelector("svg use");
  if (!statusIcon || !alertIcon) {
    console.warn("Widget initialization stopped: missing result status or alert icon.");
    return;
  }

  widgetRoot.dataset.weightWidgetInitialized = "true";

  const chartElementIds = [
    "weight-chart",
    "add-log-btn",
    "clear-log-btn",
    "chart-summary",
  ];
  const chartElements = {};
  let chartFeatureAvailable = true;

  for (const id of chartElementIds) {
    const element = widgetRoot.querySelector(`#${id}`);
    if (!element) {
      console.warn(`Chart feature skipped: missing #${id}.`);
      chartFeatureAvailable = false;
      break;
    }
    chartElements[id] = element;
  }

  const millisecondsPerDay = 24 * 60 * 60 * 1000;

  function localDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function dateEpochDay(dateString) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return null;
    }
    const [year, month, day] = dateString.split("-").map(Number);
    const epochDay = Math.floor(Date.UTC(year, month - 1, day) / millisecondsPerDay);
    const parsedDate = new Date(epochDay * millisecondsPerDay);
    if (
      parsedDate.getUTCFullYear() !== year ||
      parsedDate.getUTCMonth() !== month - 1 ||
      parsedDate.getUTCDate() !== day
    ) {
      return null;
    }
    return epochDay;
  }

  function addDaysToDate(dateString, days) {
    const epochDay = dateEpochDay(dateString);
    const dayOffset = Number(days);
    if (epochDay === null || !Number.isSafeInteger(dayOffset)) {
      return "";
    }
    const resultEpochDay = epochDay + dayOffset;
    const timestamp = resultEpochDay * millisecondsPerDay;
    if (
      !Number.isSafeInteger(resultEpochDay) ||
      !Number.isFinite(timestamp) ||
      Math.abs(timestamp) > 8.64e15
    ) {
      return "";
    }
    const resultDate = new Date(timestamp);
    if (!Number.isFinite(resultDate.getTime())) {
      return "";
    }
    return resultDate.toISOString().slice(0, 10);
  }

  function daysBetweenDates(startDate, endDate) {
    const startDay = dateEpochDay(startDate);
    const endDay = dateEpochDay(endDate);
    return startDay === null || endDay === null ? null : endDay - startDay;
  }

  const initialDate = localDateString(new Date());
  const lastSampleDate = addDaysToDate(initialDate, -14);
  const sampleLog = [
    { day: 0, weightKg: 11.2 },
    { day: 14, weightKg: 11.5 },
    { day: 28, weightKg: 11.8 },
    { day: 42, weightKg: 12.1 },
    { day: 56, weightKg: 12.0 },
  ].map((entry) => ({
    ...entry,
    date: addDaysToDate(lastSampleDate, entry.day - 56),
  }));
  const log = sampleLog.map((entry) => ({
    day: entry.day,
    weightKg: entry.weightKg,
    date: entry.date,
  }));
  let resetLog = sampleLog.map((entry) => ({ ...entry }));
  let activeProfileId = "demo-mars";
  let activePetName = "Марс";
  let useDemoSampleLog = true;
  let resetUsesDemoSampleLog = true;
  let initialHealthyMinKg = 10;
  let initialHealthyMaxKg = 13;
  elements["weighing-date"].value = initialDate;
  let previousWeightManual = false;
  let warnedInvalidPreviousWeight = false;
  let hasValidComparison = false;
  let sampleNote = null;

  if (chartFeatureAvailable) {
    sampleNote = document.createElement("p");
    sampleNote.id = "chart-sample-note";
    sampleNote.className = "text-small text-muted";
    sampleNote.textContent =
      "Це приклад. Натисніть «Очистити журнал», щоб почати зі своїх даних.";
    chartElements["weight-chart"].insertAdjacentElement(
      "afterend",
      sampleNote,
    );
  }

  const fields = {
    "prev-weight": elements["prev-weight"],
    "curr-weight": elements["curr-weight"],
    "weighing-date": elements["weighing-date"],
    "range-min": elements["range-min"],
    "range-max": elements["range-max"],
    sensitivity: elements.sensitivity,
    "same-time": elements["same-time"],
  };
  const weightFieldIds = [
    "prev-weight",
    "curr-weight",
    "range-min",
    "range-max",
  ];
  let unit = elements["weight-unit"].value;
  const touched = new Set();
  const notes = new Map();
  const validationFieldIds = [
    "prev-weight",
    "curr-weight",
    "weighing-date",
    "range-min",
    "range-max",
    "sensitivity",
  ];

  function updateUnitControls() {
    const isGrams = unit === "g";
    const label = isGrams ? "г" : "кг";
    for (const id of [
      "prev-weight-unit",
      "curr-weight-unit",
      "range-weight-unit",
    ]) {
      elements[id].textContent = label;
    }

    for (const id of weightFieldIds) {
      fields[id].min = isGrams ? "1" : "0.001";
      fields[id].max = isGrams ? "60000" : "60";
      fields[id].step = isGrams ? "1" : "0.001";
      fields[id].inputMode = isGrams ? "numeric" : "decimal";
    }
  }

  function convertWeightFields(nextUnit) {
    if (nextUnit === unit) {
      return;
    }

    for (const id of weightFieldIds) {
      const field = fields[id];
      const raw = field.value.trim();
      const value = Number(raw);
      if (!raw || !Number.isFinite(value)) {
        continue;
      }
      const converted =
        unit === "kg" ? value * 1000 : value / 1000;
      field.value = String(
        Number(converted.toFixed(nextUnit === "g" ? 0 : 3)),
      );
    }
  }

  updateUnitControls();

  // Додаємо окремі ненав'язливі повідомлення про округлення.
  for (const id of weightFieldIds) {
    const note = document.createElement("p");
    note.id = `note-${id}`;
    note.className = "hidden text-small text-muted";
    note.setAttribute("aria-live", "polite");
    fields[id].insertAdjacentElement("afterend", note);

    const describedBy = new Set(
      (fields[id].getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(Boolean),
    );
    describedBy.add(note.id);
    fields[id].setAttribute("aria-describedby", [...describedBy].join(" "));
    notes.set(id, note);
  }

  function readWeight(field) {
    const raw = field.value.trim();
    const value = Number(raw);
    const hasNumber = raw !== "" && Number.isFinite(value);
    const valueKg = unit === "g" ? value / 1000 : value;
    const grams = hasNumber ? Math.round(valueKg * 1000) : null;
    const roundedKg = grams === null ? null : grams / 1000;

    return {
      raw,
      value: valueKg,
      grams,
      roundedKg,
      hasInvalidPrecision: hasNumber && unit === "g" && !Number.isInteger(value),
      hasExtraDecimals: hasNumber && unit === "kg" && decimalPlaces(raw) > 3,
    };
  }

  function decimalPlaces(rawValue) {
    const [mantissa, exponentText] = rawValue.toLowerCase().split("e");
    const fraction = (mantissa.split(".")[1] || "").length;
    const exponent = exponentText === undefined ? 0 : Number(exponentText);
    return Number.isFinite(exponent) ? Math.max(0, fraction - exponent) : 0;
  }

  function readInputs() {
    const weighingDate = elements["weighing-date"].value.trim();
    const weighingDateIsValid = dateEpochDay(weighingDate) !== null;
    const sensitivityRaw = elements.sensitivity.value.trim();
    const lastDate = log.length > 0 ? log[log.length - 1].date : "";
    const days = !weighingDateIsValid
      ? null
      : log.length > 0
        ? daysBetweenDates(lastDate, weighingDate)
        : 14;

    return {
      prev: readWeight(elements["prev-weight"]),
      curr: readWeight(elements["curr-weight"]),
      weighingDate,
      weighingDateIsValid,
      days: Number(days),
      min: readWeight(elements["range-min"]),
      max: readWeight(elements["range-max"]),
      sensitivityRaw,
      sensitivity: Number(sensitivityRaw),
    };
  }

  function weightError(weight) {
    if (weight.raw === "") {
      return unit === "g"
        ? "Введіть вагу в грамах."
        : "Введіть вагу в кілограмах.";
    }
    if (
      !Number.isFinite(weight.value) ||
      weight.value < 0.001 ||
      weight.value > 60 ||
      !Number.isFinite(weight.grams) ||
      weight.grams < 1 ||
      weight.hasInvalidPrecision ||
      !Number.isFinite(weight.roundedKg)
    ) {
      return unit === "g"
        ? "Вага має бути цілим числом від 1 до 60000 г."
        : "Вага має бути від 0,001 до 60 кг.";
    }
    return "";
  }

  function showError(field, errorElement, message) {
    field.setAttribute("aria-invalid", "true");
    errorElement.textContent = message;
    errorElement.classList.remove("hidden");
  }

  function clearError(field, errorElement) {
    field.setAttribute("aria-invalid", "false");
    errorElement.textContent = "";
    errorElement.classList.add("hidden");
  }

  function updateFieldError(field, errorElement, message, shouldShow) {
    if (message && shouldShow) {
      showError(field, errorElement, message);
    } else {
      clearError(field, errorElement);
    }
  }

  function updateRoundingNote(id, weight, fieldMessage, shouldShow) {
    const note = notes.get(id);
    const validWeight = !fieldMessage && Number.isFinite(weight.roundedKg);

    if (validWeight && weight.hasExtraDecimals && shouldShow) {
      note.textContent = `Рахується як ${formatNumber(weight.roundedKg, 3, false)} кг`;
      note.classList.remove("hidden");
      return;
    }

    note.textContent = "";
    note.classList.add("hidden");
  }

  function syncPreviousWeight() {
    const field = elements["prev-weight"];
    const sourceNote = elements["prev-source-note"];
    const unlockButton = elements["prev-unlock-btn"];
    const lockButton = elements["prev-lock-btn"];
    const setReadOnly = (readOnly) => {
      field.readOnly = readOnly;
      field.classList.toggle("bg-secondary-soft", readOnly);
      field.classList.toggle("text-muted", readOnly);
      field.classList.toggle("cursor-not-allowed", readOnly);
      field.classList.toggle("bg-white", !readOnly);
      field.classList.toggle("text-text", !readOnly);
    };

    if (log.length === 0) {
      previousWeightManual = false;
      setReadOnly(false);
      sourceNote.textContent =
        "Введіть першу вагу, далі вона підтягуватиметься автоматично.";
      unlockButton.classList.add("hidden");
      lockButton.classList.add("hidden");
      return;
    }

    const latestEntry = log[log.length - 1];
    const latestWeight = Number(latestEntry.weightKg);
    if (
      !Number.isFinite(latestWeight) ||
      latestWeight < 0.001 ||
      latestWeight > 60
    ) {
      if (!warnedInvalidPreviousWeight) {
        console.warn(
          "Widget: last log weight is invalid; previous weight is editable.",
        );
        warnedInvalidPreviousWeight = true;
        field.value = "";
        touched.delete("prev-weight");
        clearError(field, elements["error-prev-weight"]);
      }
      previousWeightManual = false;
      setReadOnly(false);
      sourceNote.textContent =
        "Введіть першу вагу, далі вона підтягуватиметься автоматично.";
      unlockButton.classList.add("hidden");
      lockButton.classList.add("hidden");
      return;
    }

    warnedInvalidPreviousWeight = false;
    if (!previousWeightManual) {
      const roundedWeight = Math.round(latestWeight * 1000) / 1000;
      const displayedWeight =
        unit === "g" ? Math.round(roundedWeight * 1000) : roundedWeight;
      const kgDecimals = String(roundedWeight).split(".")[1]?.length || 0;
      const decimals = unit === "g" ? 0 : kgDecimals;
      const inputWeight = formatNumber(
        displayedWeight,
        decimals,
        false,
      );
      field.value = inputWeight === null ? "" : inputWeight.replace(",", ".");
      setReadOnly(true);
      const displayedUnit = unit === "g" ? "г" : "кг";
      sourceNote.textContent = `Береться з останнього запису журналу (День ${formatChartNumber(latestEntry.day)}: ${formatNumber(displayedWeight, decimals, false)} ${displayedUnit})`;
      unlockButton.classList.remove("hidden");
      lockButton.classList.add("hidden");
      return;
    }

    setReadOnly(false);
    sourceNote.textContent =
      "Введіть вагу вручну або поверніть значення з журналу.";
    unlockButton.classList.add("hidden");
    lockButton.classList.remove("hidden");
  }

  function validate(inputs) {
    const prevError = weightError(inputs.prev);
    const currError = weightError(inputs.curr);
    const daysError =
      !inputs.weighingDate
        ? "Оберіть дату зважування."
        : !inputs.weighingDateIsValid
          ? "Оберіть коректну дату зважування."
          : !Number.isFinite(inputs.days) ||
              !Number.isInteger(inputs.days) ||
              inputs.days < 1 ||
              inputs.days > 90
            ? "Дата має бути через 1–90 днів після останнього запису."
            : "";
    const minError = weightError(inputs.min);
    const maxError = weightError(inputs.max);
    const orderError =
      !minError &&
      !maxError &&
      inputs.min.grams >= inputs.max.grams
        ? "Мінімум має бути меншим за максимум."
        : "";
    const rangeError = minError || maxError || orderError;
    const sensitivityError =
      Number.isFinite(inputs.sensitivity) &&
      [2, 3, 5].includes(inputs.sensitivity)
        ? ""
        : "Оберіть рівень чутливості.";

    updateFieldError(
      elements["prev-weight"],
      elements["error-prev-weight"],
      prevError,
      touched.has("prev-weight"),
    );
    updateFieldError(
      elements["curr-weight"],
      elements["error-curr-weight"],
      currError,
      touched.has("curr-weight"),
    );
    updateFieldError(
      elements["weighing-date"],
      elements["error-days"],
      daysError,
      touched.has("weighing-date"),
    );

    const rangeTouched = touched.has("range-min") || touched.has("range-max");
    const minInvalid = Boolean(minError || orderError);
    const maxInvalid = Boolean(maxError || orderError);
    if (rangeError && rangeTouched) {
      elements["range-min"].setAttribute("aria-invalid", String(minInvalid));
      elements["range-max"].setAttribute("aria-invalid", String(maxInvalid));
      showError(
        minInvalid ? elements["range-min"] : elements["range-max"],
        elements["error-range"],
        rangeError,
      );
    } else {
      clearError(elements["range-min"], elements["error-range"]);
      elements["range-max"].setAttribute("aria-invalid", "false");
    }

    updateFieldError(
      elements.sensitivity,
      elements["error-sensitivity"],
      sensitivityError,
      touched.has("sensitivity"),
    );

    for (const [id, weight, message] of [
      ["prev-weight", inputs.prev, prevError],
      ["curr-weight", inputs.curr, currError],
      ["range-min", inputs.min, minError],
      ["range-max", inputs.max, maxError],
    ]) {
      updateRoundingNote(id, weight, message, touched.has(id));
    }

    const valid =
      !prevError &&
      !currError &&
      !daysError &&
      !rangeError &&
      !sensitivityError;
    if (!valid) {
      return null;
    }

    // Повертаємо нормалізовані значення для повторного використання графіком.
    return {
      prevKg: inputs.prev.roundedKg,
      currKg: inputs.curr.roundedKg,
      weighingDate: inputs.weighingDate,
      days: inputs.days,
      minKg: inputs.min.roundedKg,
      maxKg: inputs.max.roundedKg,
      thresholdPct: inputs.sensitivity,
      prevGrams: inputs.prev.grams,
      currGrams: inputs.curr.grams,
      minGrams: inputs.min.grams,
      maxGrams: inputs.max.grams,
    };
  }

  function getValidatedValues() {
    return validate(readInputs());
  }

  function calculate(values) {
    const changeGrams = Number(values.currGrams) - Number(values.prevGrams);
    const changeKg = changeGrams / 1000;
    const changePct = (changeGrams * 100) / Number(values.prevGrams);
    const perWeekKg = (changeKg / Number(values.days)) * 7;
    const status =
      values.currGrams < values.minGrams
        ? "below"
        : values.currGrams > values.maxGrams
          ? "above"
          : "within";
    const alert = Math.abs(changePct) >= Number(values.thresholdPct);

    if (![changeKg, changePct, perWeekKg].every(Number.isFinite)) {
      return null;
    }

    return { changeKg, changePct, perWeekKg, status, alert };
  }

  function formatNumber(value, decimals, signed = true) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return null;
    }

    const sign = signed
      ? numeric > 0
        ? "+"
        : numeric < 0
          ? "−"
          : ""
      : "";
    return `${sign}${Math.abs(numeric).toFixed(decimals).replace(".", ",")}`;
  }

  function setIcon(useElement, href) {
    useElement.setAttribute("href", href);
  }

  function renderStatus(status) {
    const statusText = {
      within: "У межах здорової межі",
      below: "Нижче здорової межі",
      above: "Вище здорової межі",
    };
    const isWithin = status === "within";

    elements["result-status"].classList.toggle("badge--success", isWithin);
    elements["result-status"].classList.toggle("badge--warning", !isWithin);
    elements["result-status-text"].textContent = statusText[status];
    setIcon(statusIcon, isWithin ? "#icon-circle-check" : "#icon-scale");
  }

  function renderAlert(isAlert) {
    elements["result-alert-text"].textContent = isAlert
      ? "Різка зміна ваги. Якщо вона повторюється, зверніться до ветеринара."
      : "Різких змін немає.";
    setIcon(alertIcon, isAlert ? "#icon-clock" : "#icon-circle-check");
  }

  function updateDaysOutput() {
    const inputs = readInputs();
    elements["days-output"].textContent =
      Number.isFinite(inputs.days) &&
      Number.isInteger(inputs.days) &&
      inputs.days >= 1 &&
      inputs.days <= 90
        ? String(inputs.days)
        : "";
  }

  function updateWeighingDateBounds() {
    const dateInput = elements["weighing-date"];
    if (log.length === 0) {
      dateInput.removeAttribute("min");
      dateInput.removeAttribute("max");
      return;
    }

    const lastDate = log[log.length - 1].date;
    const minDate = addDaysToDate(lastDate, 1);
    const maxDate = addDaysToDate(lastDate, 90);
    if (minDate && maxDate) {
      dateInput.min = minDate;
      dateInput.max = maxDate;
    } else {
      dateInput.removeAttribute("min");
      dateInput.removeAttribute("max");
    }
  }

  function updateSameTimeHint() {
    elements["hint-same-time"].classList.toggle(
      "hidden",
      elements["same-time"].checked,
    );
  }

  function setAddLogDisabled(disabled) {
    if (!chartFeatureAvailable) {
      return;
    }

    const button = chartElements["add-log-btn"];
    button.disabled = disabled;
    button.classList.toggle("btn--primary", !disabled);
    button.classList.toggle("btn--outline", disabled);
  }

  function createSvgElement(name, className) {
    const element = document.createElementNS(
      "http://www.w3.org/2000/svg",
      name,
    );
    if (className) {
      element.setAttribute("class", className);
    }
    return element;
  }

  function setSvgNumber(element, name, value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return false;
    }
    element.setAttribute(name, String(numeric));
    return true;
  }

  function formatChartNumber(value) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) {
      return "";
    }
    if (Number.isInteger(numeric)) {
      return String(numeric);
    }
    const formatted = Math.abs(numeric)
      .toFixed(3)
      .replace(/0+$/, "")
      .replace(/\.$/, "")
      .replace(".", ",");
    return numeric < 0 ? `−${formatted}` : formatted;
  }

  function formatChartDate(dateString) {
    const epochDay = dateEpochDay(dateString);
    if (epochDay === null) {
      return "";
    }

    const date = new Date(epochDay * millisecondsPerDay);
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return `${day}.${month}.${date.getUTCFullYear()}`;
  }

  function formatWeighingCount(count) {
    const remainder = count % 10;
    const lastTwoDigits = count % 100;
    const noun =
      remainder === 1 && lastTwoDigits !== 11
        ? "зважування"
        : remainder >= 2 &&
            remainder <= 4 &&
            (lastTwoDigits < 12 || lastTwoDigits > 14)
          ? "зважування"
          : "зважувань";
    return `${count} ${noun}`;
  }

  function renderChartPlaceholder() {
    chartElements["weight-chart"].replaceChildren();
    chartElements["weight-chart"].textContent =
      "Введіть коректні дані, щоб побачити графік.";
    chartElements["chart-summary"].textContent =
      "Введіть коректні дані, щоб побачити графік.";
  }

  function renderChart(values) {
    if (!chartFeatureAvailable) {
      return;
    }
    let points;
    let minKg;
    let maxKg;

    if (values) {
      points =
        log.length > 0
          ? log.map((entry) => ({
              day: Number(entry.day),
              weightKg: Number(entry.weightKg),
              date: entry.date,
            }))
          : [
              {
                day: 0,
                weightKg: Number(values.prevKg),
                date: addDaysToDate(values.weighingDate, -values.days),
              },
              {
                day: Number(values.days),
                weightKg: Number(values.currKg),
                date: values.weighingDate,
              },
            ];
      minKg = Number(values.minKg);
      maxKg = Number(values.maxKg);
    } else if (log.length > 0) {
      points = log.map((entry) => ({
        day: Number(entry.day),
        weightKg: Number(entry.weightKg),
        date: entry.date,
      }));
      minKg = readWeight(elements["range-min"]).roundedKg;
      maxKg = readWeight(elements["range-max"]).roundedKg;
    } else {
      renderChartPlaceholder();
      return;
    }
    const hasValidData =
      points.length > 0 &&
      points.every(
        (point) =>
          Number.isFinite(point.day) &&
          Number.isFinite(point.weightKg) &&
          dateEpochDay(point.date) !== null,
      ) &&
      Number.isFinite(minKg) &&
      Number.isFinite(maxKg);

    if (!hasValidData) {
      renderChartPlaceholder();
      return;
    }

    const dataMinDay = Math.min(...points.map((point) => point.day));
    const dataMaxDay = Math.max(...points.map((point) => point.day));
    const daySpan = dataMaxDay - dataMinDay;
    const dayPadding = daySpan === 0 ? 1 : Math.max(daySpan * 0.05, 0.5);
    const xMin = dataMinDay - dayPadding;
    const xMax = dataMaxDay + dayPadding;

    const dataMinKg = Math.min(
      minKg,
      maxKg,
      ...points.map((point) => point.weightKg),
    );
    const dataMaxKg = Math.max(
      minKg,
      maxKg,
      ...points.map((point) => point.weightKg),
    );
    const weightSpan = dataMaxKg - dataMinKg;
    const weightPadding =
      weightSpan === 0
        ? Math.max(Math.abs(dataMinKg) * 0.05, 0.1)
        : weightSpan * 0.05;
    const yMin = dataMinKg - weightPadding;
    const yMax = dataMaxKg + weightPadding;

    const plot = { left: 64, right: 550, top: 24, bottom: 258 };
    const plotWidth = plot.right - plot.left;
    const plotHeight = plot.bottom - plot.top;
    const scaleX = (day) =>
      plot.left + ((day - xMin) / (xMax - xMin)) * plotWidth;
    const scaleY = (weight) =>
      plot.bottom - ((weight - yMin) / (yMax - yMin)) * plotHeight;

    const svg = createSvgElement("svg", "h-auto w-full");
    svg.setAttribute("viewBox", "0 0 600 320");
    svg.setAttribute("width", "100%");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("role", "img");

    const latestPoint = points[points.length - 1];
    const latestStatus =
      latestPoint.weightKg < minKg
        ? "нижче здорової межі"
        : latestPoint.weightKg > maxKg
          ? "вище здорової межі"
          : "у межах здорової межі";
    const countLabel = formatWeighingCount(points.length);
    const latestDate = formatChartDate(latestPoint.date);
    const rangeLabel = `${formatChartNumber(minKg)}–${formatChartNumber(maxKg)} кг`;
    const summary =
      log.length > 0
        ? `Журнал містить ${countLabel}. Останнє зважування ${latestDate}: ${formatChartNumber(latestPoint.weightKg)} кг, ${latestStatus} ${rangeLabel}.`
        : `Показано ${countLabel}. Останнє зважування ${latestDate}: ${formatChartNumber(latestPoint.weightKg)} кг, ${latestStatus} ${rangeLabel}.`;
    svg.setAttribute("aria-label", `Динаміка ваги ${activePetName}. ${summary}`);

    const band = createSvgElement("rect", "fill-secondary-soft");
    const bandTop = scaleY(maxKg);
    const bandBottom = scaleY(minKg);
    if (
      !setSvgNumber(band, "x", plot.left) ||
      !setSvgNumber(band, "y", bandTop) ||
      !setSvgNumber(band, "width", plotWidth) ||
      !setSvgNumber(band, "height", bandBottom - bandTop) ||
      !setSvgNumber(band, "fill-opacity", 0.5)
    ) {
      renderChartPlaceholder();
      return;
    }
    svg.append(band);

    const xTickIntervals = Math.min(4, Math.max(1, Math.ceil(daySpan)));
    for (let index = 0; index <= xTickIntervals; index += 1) {
      const ratio = index / xTickIntervals;
      const day = xMin + (xMax - xMin) * ratio;
      const x = plot.left + plotWidth * ratio;
      const weight = yMin + (yMax - yMin) * ratio;
      const y = plot.bottom - plotHeight * ratio;
      const horizontalGridLine = createSvgElement("line", "stroke-border");

      if (
        !setSvgNumber(horizontalGridLine, "x1", plot.left) ||
        !setSvgNumber(horizontalGridLine, "y1", y) ||
        !setSvgNumber(horizontalGridLine, "x2", plot.right) ||
        !setSvgNumber(horizontalGridLine, "y2", y) ||
        !setSvgNumber(horizontalGridLine, "stroke-opacity", 0.25)
      ) {
        renderChartPlaceholder();
        return;
      }
      svg.append(horizontalGridLine);

      const yLabel = createSvgElement("text", "fill-muted text-axis");
      if (
        !setSvgNumber(yLabel, "x", plot.left - 10) ||
        !setSvgNumber(yLabel, "y", y + 4)
      ) {
        renderChartPlaceholder();
        return;
      }
      yLabel.setAttribute("text-anchor", "end");
      yLabel.textContent = formatChartNumber(weight);
      svg.append(yLabel);

      const tick = createSvgElement("line", "stroke-border-strong");
      if (
        !setSvgNumber(tick, "x1", x) ||
        !setSvgNumber(tick, "y1", plot.bottom) ||
        !setSvgNumber(tick, "x2", x) ||
        !setSvgNumber(tick, "y2", plot.bottom + 5)
      ) {
        renderChartPlaceholder();
        return;
      }
      svg.append(tick);

      const xLabel = createSvgElement("text", "fill-muted text-axis");
      if (
        !setSvgNumber(xLabel, "x", x) ||
        !setSvgNumber(xLabel, "y", plot.bottom + 20)
      ) {
        renderChartPlaceholder();
        return;
      }
      xLabel.setAttribute("text-anchor", "middle");
      const labelDay = Math.min(dataMaxDay, Math.max(dataMinDay, day));
      const labelDate = addDaysToDate(
        points[0].date,
        Math.round(labelDay - points[0].day),
      );
      xLabel.textContent = formatChartDate(labelDate);
      svg.append(xLabel);
    }

    const xAxis = createSvgElement("line", "stroke-border-strong");
    if (
      !setSvgNumber(xAxis, "x1", plot.left) ||
      !setSvgNumber(xAxis, "y1", plot.bottom) ||
      !setSvgNumber(xAxis, "x2", plot.right) ||
      !setSvgNumber(xAxis, "y2", plot.bottom)
    ) {
      renderChartPlaceholder();
      return;
    }
    svg.append(xAxis);

    const yAxis = createSvgElement("line", "stroke-border-strong");
    if (
      !setSvgNumber(yAxis, "x1", plot.left) ||
      !setSvgNumber(yAxis, "y1", plot.top) ||
      !setSvgNumber(yAxis, "x2", plot.left) ||
      !setSvgNumber(yAxis, "y2", plot.bottom)
    ) {
      renderChartPlaceholder();
      return;
    }
    svg.append(yAxis);

    const coordinates = points.map((point) => ({
      x: scaleX(point.day),
      y: scaleY(point.weightKg),
    }));
    if (
      coordinates.some(
        (coordinate) =>
          !Number.isFinite(coordinate.x) || !Number.isFinite(coordinate.y),
      )
    ) {
      renderChartPlaceholder();
      return;
    }

    const polyline = createSvgElement(
      "polyline",
      "fill-none stroke-secondary-strong stroke-3",
    );
    const polylinePoints = coordinates
      .map(
        (coordinate) =>
          `${Number(coordinate.x.toFixed(2))},${Number(coordinate.y.toFixed(2))}`,
      )
      .join(" ");
    polyline.setAttribute("points", polylinePoints);
    polyline.setAttribute("stroke-linecap", "round");
    svg.append(polyline);

    let markersValid = true;
    points.forEach((point, index) => {
      const coordinate = coordinates[index];
      const outsideRange =
        point.weightKg < minKg || point.weightKg > maxKg;
      const marker = outsideRange
        ? createSvgElement("rect", "fill-secondary-soft stroke-secondary-strong stroke-3")
        : createSvgElement("circle", "fill-muted stroke-secondary-strong stroke-3");

      if (outsideRange) {
        if (
          !setSvgNumber(marker, "x", coordinate.x - 5) ||
          !setSvgNumber(marker, "y", coordinate.y - 5) ||
          !setSvgNumber(marker, "width", 10) ||
          !setSvgNumber(marker, "height", 10)
        ) {
          markersValid = false;
          renderChartPlaceholder();
          return;
        }
      } else if (
        !setSvgNumber(marker, "cx", coordinate.x) ||
        !setSvgNumber(marker, "cy", coordinate.y) ||
        !setSvgNumber(marker, "r", 5)
      ) {
        markersValid = false;
        renderChartPlaceholder();
        return;
      }

      const title = createSvgElement("title");
      title.textContent = `Зважування ${formatChartDate(point.date)}: ${formatChartNumber(point.weightKg)} кг`;
      marker.append(title);
      svg.append(marker);
    });
    if (!markersValid) {
      return;
    }

    const xTitle = createSvgElement("text", "fill-muted text-axis");
    if (
      !setSvgNumber(xTitle, "x", plot.left + plotWidth / 2) ||
      !setSvgNumber(xTitle, "y", 308)
    ) {
      renderChartPlaceholder();
      return;
    }
    xTitle.setAttribute("text-anchor", "middle");
    xTitle.textContent = "Дата зважування";
    svg.append(xTitle);

    const yTitle = createSvgElement("text", "fill-muted text-axis");
    if (
      !setSvgNumber(yTitle, "x", 16) ||
      !setSvgNumber(yTitle, "y", plot.top + plotHeight / 2)
    ) {
      renderChartPlaceholder();
      return;
    }
    yTitle.setAttribute("text-anchor", "middle");
    yTitle.setAttribute("transform", "rotate(-90 16 141)");
    yTitle.textContent = "Вага, кг";
    svg.append(yTitle);

    chartElements["weight-chart"].replaceChildren(svg);
    chartElements["chart-summary"].textContent = summary;
  }

  function addLogEntry() {
    flushScheduledRender();
    const values = getValidatedValues();
    if (!values) {
      render();
      return;
    }

    const currentWeight = Number(values.currKg);
    const intervalDays = Number(values.days);
    if (!Number.isFinite(currentWeight) || !Number.isFinite(intervalDays)) {
      render();
      return;
    }

    if (log.length === 0) {
      const previousDate = addDaysToDate(values.weighingDate, -intervalDays);
      if (!previousDate) {
        render();
        return;
      }
      log.push({
        day: 0,
        weightKg: Number(values.prevKg),
        date: previousDate,
      });
      log.push({
        day: intervalDays,
        weightKg: currentWeight,
        date: values.weighingDate,
      });
    } else {
      const lastDay = Number(log[log.length - 1].day);
      const nextDay = lastDay + intervalDays;
      if (!Number.isFinite(nextDay)) {
        render();
        return;
      }
      log.push({
        day: nextDay,
        weightKg: currentWeight,
        date: values.weighingDate,
      });
    }

    if (sampleNote) {
      sampleNote.classList.add("hidden");
    }
    useDemoSampleLog = false;
    if (activeProfileId !== "demo-mars") {
      resetLog = log.map((entry) => ({ ...entry }));
      resetUsesDemoSampleLog = false;
    }
    dispatchWeightLogChanged();
    elements["weighing-date"].value = addDaysToDate(
      values.weighingDate,
      14,
    );
    previousWeightManual = false;
    syncPreviousWeight();
    elements["curr-weight"].value = "";
    touched.delete("curr-weight");
    clearError(elements["curr-weight"], elements["error-curr-weight"]);
    const currNote = notes.get("curr-weight");
    currNote.textContent = "";
    currNote.classList.add("hidden");
    render();
    elements["curr-weight"].focus();
  }

  function render() {
    updateWeighingDateBounds();
    updateDaysOutput();
    updateSameTimeHint();
    syncPreviousWeight();

    const values = getValidatedValues();
    if (!values) {
      if (!hasValidComparison) {
        elements.result.classList.add("hidden");
      } else {
        elements.result.classList.remove("hidden");
      }
      setAddLogDisabled(true);
      renderChart(null);
      return null;
    }

    const result = calculate(values);
    if (!result) {
      elements.result.classList.add("hidden");
      setAddLogDisabled(true);
      renderChart(null);
      return null;
    }

    const changeDecimals =
      Math.abs(result.changeKg * 10 - Math.round(result.changeKg * 10)) < 1e-9
        ? 1
        : 3;
    const rateDecimals =
      Math.abs(result.perWeekKg * 100 - Math.round(result.perWeekKg * 100)) < 1e-9
        ? 2
        : 3;
    const change = formatNumber(result.changeKg, changeDecimals);
    const percent = formatNumber(result.changePct, 1);
    const rate = formatNumber(result.perWeekKg, rateDecimals);
    if (change === null || percent === null || rate === null) {
      elements.result.classList.add("hidden");
      setAddLogDisabled(true);
      renderChart(null);
      return null;
    }

    elements["result-change"].textContent = `${change} кг`;
    elements["result-percent"].textContent = `${percent}%`;
    elements["result-rate"].textContent = `${rate} кг/тиждень`;
    renderStatus(result.status);
    renderAlert(result.alert);
    hasValidComparison = true;
    elements.result.classList.remove("hidden");
    setAddLogDisabled(false);
    renderChart(values);
    return values;
  }

  function dispatchWeightLogChanged() {
    const inputs = readInputs();
    window.dispatchEvent(
      new CustomEvent("pet-weight-log-changed", {
        detail: {
          profileId: activeProfileId,
          weightLog: useDemoSampleLog
            ? null
            : log.map((entry) => ({ ...entry })),
          latest: log.length > 0 ? { ...log[log.length - 1] } : null,
          minKg:
            !weightError(inputs.min) && Number.isFinite(inputs.min.roundedKg)
              ? inputs.min.roundedKg
              : null,
          maxKg:
            !weightError(inputs.max) && Number.isFinite(inputs.max.roundedKg)
              ? inputs.max.roundedKg
              : null,
        },
      }),
    );
  }

  function dispatchProfileRangeChanged() {
    const inputs = readInputs();
    if (
      weightError(inputs.min) ||
      weightError(inputs.max) ||
      inputs.min.grams >= inputs.max.grams
    ) {
      return;
    }
    initialHealthyMinKg = inputs.min.roundedKg;
    initialHealthyMaxKg = inputs.max.roundedKg;
    window.dispatchEvent(
      new CustomEvent("pet-weight-range-changed", {
        detail: {
          profileId: activeProfileId,
          minKg: inputs.min.roundedKg,
          maxKg: inputs.max.roundedKg,
        },
      }),
    );
  }

  function resetForm() {
    flushScheduledRender();
    log.splice(
      0,
      log.length,
      ...resetLog.map((entry) => ({ ...entry })),
    );
    useDemoSampleLog = resetUsesDemoSampleLog;
    if (sampleNote) {
      sampleNote.classList.toggle("hidden", !useDemoSampleLog);
    }
    previousWeightManual = false;
    elements["weight-form"].reset();
    unit = elements["weight-unit"].value;
    updateUnitControls();
    elements["prev-weight"].value = "";
    elements["curr-weight"].value =
      activeProfileId === "demo-mars" ? "11.5" : "";
    elements["weighing-date"].value =
      log.length > 0
        ? addDaysToDate(log[log.length - 1].date, 14)
        : localDateString(new Date());
    elements["range-min"].value =
      Number.isFinite(initialHealthyMinKg) ? String(initialHealthyMinKg) : "";
    elements["range-max"].value =
      Number.isFinite(initialHealthyMaxKg) ? String(initialHealthyMaxKg) : "";
    elements.sensitivity.value = "3";
    elements["same-time"].checked = true;
    touched.clear();

    clearError(elements["prev-weight"], elements["error-prev-weight"]);
    clearError(elements["curr-weight"], elements["error-curr-weight"]);
    clearError(elements["weighing-date"], elements["error-days"]);
    clearError(elements["range-min"], elements["error-range"]);
    elements["range-max"].setAttribute("aria-invalid", "false");
    clearError(elements.sensitivity, elements["error-sensitivity"]);
    clearError(elements["same-time"], elements["error-same-time"]);

    for (const note of notes.values()) {
      note.textContent = "";
      note.classList.add("hidden");
    }
    dispatchWeightLogChanged();
    render();
  }

  let renderFrame = null;

  function scheduleRender() {
    if (renderFrame !== null) {
      return;
    }
    renderFrame = requestAnimationFrame(() => {
      renderFrame = null;
      render();
    });
  }

  function flushScheduledRender() {
    if (renderFrame !== null) {
      cancelAnimationFrame(renderFrame);
      renderFrame = null;
    }
  }

  for (const id of [
    "prev-weight",
    "curr-weight",
    "weighing-date",
    "range-min",
    "range-max",
  ]) {
    fields[id].addEventListener("input", () => {
      scheduleRender();
    });
  }

  for (const [id, field] of Object.entries(fields)) {
    field.addEventListener("blur", () => {
      flushScheduledRender();
      touched.add(id);
      render();
      if (id === "range-min" || id === "range-max") {
        dispatchProfileRangeChanged();
      }
    });
  }

  elements.sensitivity.addEventListener("change", () => {
    touched.add("sensitivity");
    scheduleRender();
  });
  elements["same-time"].addEventListener("change", () => {
    touched.add("same-time");
    scheduleRender();
  });
  elements["weight-unit"].addEventListener("change", () => {
    flushScheduledRender();
    const nextUnit = elements["weight-unit"].value;
    convertWeightFields(nextUnit);
    unit = nextUnit;
    updateUnitControls();
    render();
  });
  window.addEventListener("pet-profile-changed", (event) => {
    const profile = event.detail || {};
    if (
      typeof profile.id !== "string" ||
      typeof profile.name !== "string" ||
      !(
        profile.weightLog === null ||
        (Array.isArray(profile.weightLog) &&
          profile.weightLog.every(
            (entry) =>
              entry &&
              Number.isFinite(entry.day) &&
              Number.isFinite(entry.weightKg) &&
              dateEpochDay(entry.date) !== null,
          ))
      )
    ) {
      console.error("Weight widget received invalid pet profile data.");
      return;
    }

    flushScheduledRender();
    activeProfileId = profile.id;
    activePetName = profile.name;
    elements["weight-check-title"].textContent =
      `Перевірте динаміку ваги ${activePetName}`;
    elements["weight-chart-caption"].textContent =
      `Динаміка ваги ${activePetName}`;

    useDemoSampleLog =
      activeProfileId === "demo-mars" && profile.weightLog === null;
    const selectedLog =
      useDemoSampleLog ? sampleLog : profile.weightLog || [];
    log.splice(0, log.length, ...selectedLog.map((entry) => ({ ...entry })));
    resetLog = log.map((entry) => ({ ...entry }));
    resetUsesDemoSampleLog = useDemoSampleLog;
    hasValidComparison = false;
    initialHealthyMinKg = Number.isFinite(profile.healthyMinKg)
      ? profile.healthyMinKg
      : null;
    initialHealthyMaxKg = Number.isFinite(profile.healthyMaxKg)
      ? profile.healthyMaxKg
      : null;

    elements["weight-unit"].value = "kg";
    unit = "kg";
    updateUnitControls();
    elements["prev-weight"].value = "";
    elements["curr-weight"].value =
      activeProfileId === "demo-mars" ? "11.5" : "";
    elements["weighing-date"].value =
      log.length > 0
        ? addDaysToDate(log[log.length - 1].date, 14)
        : localDateString(new Date());
    elements["range-min"].value =
      initialHealthyMinKg === null ? "" : String(initialHealthyMinKg);
    elements["range-max"].value =
      initialHealthyMaxKg === null ? "" : String(initialHealthyMaxKg);
    elements.sensitivity.value = "3";
    elements["same-time"].checked = true;
    previousWeightManual = false;
    touched.clear();

    clearError(elements["prev-weight"], elements["error-prev-weight"]);
    clearError(elements["curr-weight"], elements["error-curr-weight"]);
    clearError(elements["weighing-date"], elements["error-days"]);
    clearError(elements["range-min"], elements["error-range"]);
    elements["range-max"].setAttribute("aria-invalid", "false");
    clearError(elements.sensitivity, elements["error-sensitivity"]);
    clearError(elements["same-time"], elements["error-same-time"]);
    for (const note of notes.values()) {
      note.textContent = "";
      note.classList.add("hidden");
    }
    if (sampleNote) {
      sampleNote.classList.toggle("hidden", !useDemoSampleLog);
    }
    render();
  });
  elements["prev-unlock-btn"].addEventListener("click", () => {
    previousWeightManual = true;
    syncPreviousWeight();
    elements["prev-weight"].focus();
  });
  elements["prev-lock-btn"].addEventListener("click", () => {
    flushScheduledRender();
    previousWeightManual = false;
    syncPreviousWeight();
    touched.delete("prev-weight");
    clearError(elements["prev-weight"], elements["error-prev-weight"]);
    const prevNote = notes.get("prev-weight");
    prevNote.textContent = "";
    prevNote.classList.add("hidden");
    render();
  });
  elements["weight-form"].addEventListener("submit", (event) => {
    event.preventDefault();
    flushScheduledRender();
    for (const id of validationFieldIds) {
      touched.add(id);
    }
    const values = render();
    if (!values) {
      const firstInvalidId = validationFieldIds.find(
        (id) => fields[id].getAttribute("aria-invalid") === "true",
      );
      if (firstInvalidId) {
        fields[firstInvalidId].focus();
      }
    }
  });
  elements["reset-btn"].addEventListener("click", resetForm);

  if (chartFeatureAvailable) {
    chartElements["add-log-btn"].addEventListener("click", addLogEntry);
    chartElements["clear-log-btn"].addEventListener("click", () => {
      flushScheduledRender();
      log.length = 0;
      useDemoSampleLog = false;
      if (activeProfileId !== "demo-mars") {
        resetLog = [];
        resetUsesDemoSampleLog = false;
      }
      elements["weighing-date"].value = localDateString(new Date());
      previousWeightManual = false;
      elements["prev-weight"].value = "";
      touched.delete("prev-weight");
      clearError(elements["prev-weight"], elements["error-prev-weight"]);
      const prevNote = notes.get("prev-weight");
      prevNote.textContent = "";
      prevNote.classList.add("hidden");
      if (sampleNote) {
        sampleNote.classList.add("hidden");
      }
      dispatchWeightLogChanged();
      render();
    });
  } else {
    const addLogButton = widgetRoot.querySelector("#add-log-btn");
    if (addLogButton) {
      addLogButton.disabled = true;
      addLogButton.classList.add("opacity-50", "cursor-not-allowed");
    }
  }

  clearError(elements["same-time"], elements["error-same-time"]);
  render();
})();
