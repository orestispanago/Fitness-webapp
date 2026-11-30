// Chart helpers shared by every page; loaded from base.html after ECharts.

// Colour theme (see SPEC.md): Okabe–Ito throughout. Series take
// SERIES_COLORS in order, the first being the accent for trends
const SERIES_COLORS = ["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#56B4E9", "#D55E00"];
const ACCENT_COLOR = SERIES_COLORS[0];

// Raw values under a trend (daily dots, all runs)
const RAW_DATA_COLOR = "#b0b0b0";

// Status colours (bands, highlighted points, bars), one set for every chart
const STATUS_COLORS = {
  green: "0, 158, 115",
  yellow: "240, 228, 66",
  orange: "230, 159, 0",
  red: "213, 94, 0",
  blue: "86, 180, 233",
  purple: "204, 121, 167",
};

function getStatusColor(name, alpha = 1) {
  return `rgba(${STATUS_COLORS[name]}, ${alpha})`;
}

// Grey for background edges (HRV baseline)
const GUIDE_COLOR = "rgba(0, 0, 0, 0.25)";

// Small filled dots on a thinner line, for trend lines (see SPEC.md)
const DOTTED_LINE_STYLE = { symbol: "circle", symbolSize: 3, lineStyle: { width: 1.5 } };

// The last point with a value at key, or null if there is none
function findLatestPoint(points, key) {
  let latest = null;
  for (const point of points) {
    if (point[key] !== null && point[key] !== undefined) {
      latest = point;
    }
  }
  return latest;
}

// "YYYY-MM-DD" as a local date (new Date() on the string would parse it
// as UTC midnight)
function parseLocalDate(dateText) {
  const parts = dateText.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

// Whole days from "YYYY-MM-DD" to today, both as local dates
function countDaysAgo(dateText) {
  const date = parseLocalDate(dateText);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Rounded, as a day across a DST change isn't 24 h
  return Math.round((today - date) / 86400000);
}

function formatDaysAgo(days) {
  let text = `${days} days ago`;
  if (days <= 0) {
    text = "today";
  } else if (days === 1) {
    text = "yesterday";
  }
  return text;
}

// 448 -> "7:28" (pace in s/km), 419 -> "6:59" (sleep in minutes)
function formatClock(value) {
  const rounded = Math.round(value);
  const whole = Math.floor(rounded / 60);
  const rest = String(rounded % 60).padStart(2, "0");
  return `${whole}:${rest}`;
}

// "Sat, Nov 7", for tooltips
function formatDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// 75.9, "kg" -> "75.9 kg"; no unit (e.g. ACWR) -> "75.9"
function formatWithUnit(value, unit) {
  let text = String(value);
  if (unit !== undefined) {
    text = `${value} ${unit}`;
  }
  return text;
}

// Subtitle "<formatPoint(point)> · today"; empty if point is null
function buildDatedSubtitle(point, formatPoint) {
  let subtitle = "";
  if (point !== null) {
    subtitle = `${formatPoint(point)} · ${formatDaysAgo(countDaysAgo(point.x))}`;
  }
  return subtitle;
}

// "75.9 kg · today" from the element's data-points and data-unit;
// formatValue(value, unit) can replace formatWithUnit (e.g. for pace)
function buildSubtitle(element, formatValue = formatWithUnit) {
  const latest = findLatestPoint(JSON.parse(element.dataset.points), "y");
  const unit = element.dataset.unit;
  return buildDatedSubtitle(latest, (point) => formatValue(point.y, unit));
}

// The first band whose label matches, e.g. "HIGH" in ACWR_BANDS
function findBand(bands, label) {
  for (const band of bands) {
    if (band.label === label) {
      return band;
    }
  }
  return null;
}

// The first band value falls in, e.g. OPTIMAL for 0.9 in ACWR_BANDS
function findBandForValue(bands, value) {
  for (const band of bands) {
    if (isInBand(value, band)) {
      return band;
    }
  }
  return null;
}

// Whether value falls in band ({ from, to }; null = open-ended)
function isInBand(value, band) {
  return value !== null && value !== undefined
    && (band.from === null || value >= band.from)
    && (band.to === null || value < band.to);
}

// [date, value] pairs from one key of each point ("y" by default)
function buildPairs(points, key = "y") {
  const pairs = [];
  for (const point of points) {
    pairs.push([point.x, point[key]]);
  }
  return pairs;
}

// A trend's rolling average as a line in the accent colour
function buildAverageSeries(name, points) {
  return {
    name: name,
    type: "line",
    data: buildPairs(points),
    symbol: "none",
    color: ACCENT_COLOR,
  };
}

// Date x-axis for every chart: at least a month between ticks, so day and
// month labels don't collide; tooltips show the date as formatDate. Ends
// 5% of the range past the last date, so it can be tapped (see SPEC.md)
function buildDateAxis() {
  return {
    type: "time",
    minInterval: 28 * 24 * 3600 * 1000,
    max: (extent) => extent.max + (extent.max - extent.min) * 0.05,
    axisPointer: { label: { formatter: (params) => formatDate(new Date(params.value)) } },
  };
}

function getTooltipTrigger() {
  let trigger = "mousemove|click";
  if (window.matchMedia("(pointer: coarse)").matches) {
    trigger = "click";
  }
  return trigger;
}

// The frame every chart starts from; pages add series and adjust the rest
function buildChartOption(element, subtitleText) {
  return {
    // Darker than ECharts' default subtitle grey (see SPEC.md)
    title: {
      text: element.dataset.title,
      subtext: subtitleText,
      subtextStyle: { color: "#54555a" },
    },
    color: SERIES_COLORS,
    // Axis tooltip: its crosshair hides with it on a phone. Kept inside
    // the chart, so it doesn't run off the screen. Tap-only on touch
    // screens, so a scroll doesn't open it (see SPEC.md)
    tooltip: { trigger: "axis", confine: true, triggerOn: getTooltipTrigger() },
    xAxis: buildDateAxis(),
    // Smaller margins than the default, for a taller and wider plot;
    // ECharts widens left to fit the y labels (see SPEC.md)
    grid: { top: 60, bottom: 30, left: 0, right: 10 },
    // About 3 intervals rather than 5, so labels don't crowd
    yAxis: { type: "value", scale: true, splitNumber: 3 },
  };
}

const CHARTS = [];

// Draws option into element and keeps the chart for resizing
function plotChart(element, option) {
  const chart = echarts.init(element);
  chart.setOption(option);
  CHARTS.push(chart);
}

// ECharts doesn't follow its container's size by itself
window.addEventListener("resize", () => {
  for (const chart of CHARTS) {
    chart.resize();
  }
});
