import { sanitizeHexColor } from "../common/palettes.js";

const bound = (value, min, max, fallback) =>
  value !== undefined &&
  value !== null &&
  value !== "" &&
  Number.isFinite(Number(value))
    ? Math.max(min, Math.min(max, Number(value)))
    : fallback;
const fixed = (n) => Number(n.toFixed(2));
const level = (count, max) =>
  count > 0 ? Math.min(4, Math.ceil((4 * count) / Math.max(1, max))) : 0;
const maxCount = (days) => Math.max(1, ...days.map((d) => d.contributionCount));
const dateIndex = (date, first, weekStart) =>
  Math.round(
    (Date.parse(date + "T00:00:00Z") - Date.parse(first + "T00:00:00Z")) /
      86400000,
  ) +
  ((new Date(first + "T00:00:00Z").getUTCDay() +
    (weekStart === "mon" ? 6 : 0)) %
    7);
const graphGrid = (data, weekStart) => {
  const days = data.days
    .map((day) => {
      const i = dateIndex(day.date, data.fromDate, weekStart);
      return { ...day, col: Math.floor(i / 7), row: i % 7 };
    })
    .filter((d) => d.col >= 0 && d.row >= 0);
  const cols = Math.max(
    1,
    Math.floor(dateIndex(data.toDate, data.fromDate, weekStart) / 7) + 1,
    ...days.map((d) => d.col + 1),
  );
  return { days, cols };
};
const snakePath = (cols) => {
  const width = Math.max(2, cols + (cols % 2));
  const points = [[0, 0]];
  for (let y = 1; y < 7; y++) {
    points.push([0, y]);
  }
  for (let x = 1; x < width; x++) {
    if (x % 2) {
      for (let y = 6; y >= 1; y--) {
        points.push([x, y]);
      }
    } else {
      for (let y = 1; y < 7; y++) {
        points.push([x, y]);
      }
    }
  }
  for (let x = width - 1; x > 0; x--) {
    points.push([x, 0]);
  }
  return { points, width };
};
const anim = (attribute, values, duration) =>
  `<animate attributeName="${attribute}" values="${values.join(";")}" dur="${duration}s" repeatCount="indefinite"/>`;
const layers = (staticSvg, motionSvg, animate) =>
  animate
    ? `<g class="contribution-static" style="display:none">${staticSvg}</g><g class="contribution-motion">${motionSvg}</g>`
    : staticSvg;
const renderSnake = (data, opts, palette, settings) => {
  const { chartTop, chartWidth, chartLeft, weekStart, animate } = opts;
  const { days, cols } = graphGrid(data, weekStart);
  const { points, width } = snakePath(cols);
  const stride = Math.min(16, chartWidth / width);
  const size = Math.max(2, stride - 2);
  const left = chartLeft + (chartWidth - width * stride) / 2;
  const center = ([x, y]) => [
    fixed(left + x * stride + stride / 2),
    fixed(chartTop + y * stride + stride / 2),
  ];
  const duration = bound(
    points.length / 14 / bound(settings.snake_speed, 0.25, 4, 1),
    15,
    40,
    25,
  );
  const count = maxCount(days);
  const indexes = new Map(points.map((p, i) => [p.join(","), i]));
  const byCell = new Map(days.map((d) => [[d.col, d.row].join(","), d]));
  const positions = new Map();
  const grid = (motion) =>
    points
      .map(([x, y], i) => {
        const day = byCell.get([x, y].join(","));
        const c = day?.contributionCount || 0;
        const [cx, cy] = center([x, y]);
        const fill = palette[level(c, count)];
        if (day) {
          positions.set(day.date, {
            x: cx - size / 2,
            y: cy - size / 2,
            width: size,
            height: size,
          });
        }
        const t = Math.max(0.00001, i / points.length),
          end = Math.min(0.99999, t + 0.35 / duration);
        const eat =
          motion && c > 0
            ? `<animate attributeName="fill" values="${fill};${fill};${palette[0]};${palette[0]}" keyTimes="0;${t};${end};1" dur="${duration}s" repeatCount="indefinite"/>`
            : "";
        return `<rect class="snake-cell" data-count="${c}" data-step="${i}" x="${fixed(cx - size / 2)}" y="${fixed(cy - size / 2)}" width="${fixed(size)}" height="${fixed(size)}" rx="${Math.min(3, size / 3)}" fill="${fill}">${eat}</rect>`;
      })
      .join("");
  const path =
    points.map((p, i) => `${i ? "L" : "M"}${center(p).join(" ")}`).join(" ") +
    " Z";
  const length = Math.round(bound(settings.snake_length, 2, 32, 12));
  const body = sanitizeHexColor(settings.snake_color) || palette[3];
  const head = sanitizeHexColor(settings.snake_head_color) || palette[4];
  const activeSteps = days
    .filter((d) => d.contributionCount > 0)
    .map((d) => indexes.get([d.col, d.row].join(",")))
    .sort((a, b) => a - b);
  const segments = Array.from({ length }, (_, i) => {
    const grow = activeSteps[i - 1];
    if (i > 0 && grow === undefined) {
      return "";
    }
    const phase = (i * duration) / points.length;
    const visibility =
      i && grow > 0
        ? `<animate attributeName="opacity" values="0;0;1;1" keyTimes="0;${(grow / points.length).toFixed(6)};${Math.min(0.99999, (grow + 1) / points.length).toFixed(6)};1" dur="${duration}s" repeatCount="indefinite"/>`
        : "";
    return `<circle r="${fixed(size * (i === 0 ? 0.53 : 0.43))}" fill="${i === 0 ? head : body}"><animateMotion dur="${duration}s" begin="${i === 0 ? 0 : phase - duration}s" repeatCount="indefinite" calcMode="paced"><mpath href="#snakeRoute"/></animateMotion>${visibility}</circle>`;
  })
    .reverse()
    .join("");
  const motion = animate
    ? `${grid(true)}<path id="snakeRoute" d="${path}" fill="none" stroke="none"/>${segments}`
    : "";
  return {
    svg: layers(grid(false), motion, animate),
    chartBottom: chartTop + 7 * stride,
    cellPositions: positions,
  };
};
const renderHelix = (data, opts, palette, settings) => {
  const { chartTop, chartWidth, chartLeft, weekStart, animate } = opts;
  const { days, cols } = graphGrid(data, weekStart);
  const turns = bound(settings.helix_turns, 1, 8, 3);
  const radius = bound(settings.helix_radius, 24, 100, 58);
  const duration = bound(
    12 / bound(settings.rotation_speed, 0.25, 4, 1),
    3,
    48,
    12,
  );
  const direction = settings.helix_direction === "reverse" ? -1 : 1;
  const mid = chartTop + radius + 17;
  const step = chartWidth / Math.max(1, cols);
  const max = maxCount(days);
  const frames = Array.from(
    { length: 17 },
    (_, i) => (i / 16) * 2 * Math.PI * direction,
  );
  const phase = (col, row, frame) =>
    (col / Math.max(1, cols - 1)) * turns * 2 * Math.PI +
    (row / 7) * 2 * Math.PI +
    frame;
  const pos = (col, row, frame) => {
    const a = phase(col, row, frame),
      depth = (Math.cos(a) + 1) / 2;
    return {
      x: fixed(chartLeft + (col + 0.5) * step),
      y: fixed(mid + Math.sin(a) * radius),
      depth,
    };
  };
  const backbones = (motion) =>
    [0, 3.5]
      .map((row) => {
        const paths = frames.map((frame) =>
          Array.from({ length: Math.max(cols * 3, 2) }, (_, i) => {
            const col = (i * (cols - 1)) / Math.max(1, cols * 3 - 1);
            const p = pos(col, row, frame);
            return `${i ? "L" : "M"}${p.x} ${p.y}`;
          }).join(" "),
        );
        return `<path d="${paths[0]}" fill="none" stroke="${palette[row === 0 ? 3 : 2]}" stroke-opacity=".55" stroke-width="1.2">${motion ? anim("d", paths, duration) : ""}</path>`;
      })
      .join("");
  const positions = new Map();
  const nodes = (motion) =>
    days
      .slice()
      .sort((a, b) => pos(a.col, a.row, 0).depth - pos(b.col, b.row, 0).depth)
      .map((day) => {
        const p = frames.map((f) => pos(day.col, day.row, f));
        const radii = p.map((v) =>
          fixed(
            (1.8 + 4.8 * Math.sqrt(day.contributionCount / max)) *
              (0.55 + 0.65 * v.depth),
          ),
        );
        const opacity = p.map((v) => fixed(0.25 + 0.75 * v.depth));
        positions.set(day.date, {
          x: p[0].x - radii[0],
          y: p[0].y - radii[0],
          width: radii[0] * 2,
          height: radii[0] * 2,
        });
        return `<circle class="helix-node" cx="${p[0].x}" cy="${p[0].y}" r="${radii[0]}" opacity="${opacity[0]}" fill="${palette[level(day.contributionCount, max)]}"${day.contributionCount / max > 0.75 ? ' filter="url(#helixGlow)"' : ""}>${
          motion
            ? anim(
                "cy",
                p.map((v) => v.y),
                duration,
              ) +
              anim("r", radii, duration) +
              anim("opacity", opacity, duration)
            : ""
        }</circle>`;
      })
      .join("");
  const defs =
    '<defs><filter id="helixGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6" result="glow"/><feMerge><feMergeNode in="glow"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  return {
    svg:
      defs +
      layers(
        backbones(false) + nodes(false),
        animate ? backbones(true) + nodes(true) : "",
        animate,
      ),
    chartBottom: mid + radius + 17,
    cellPositions: positions,
  };
};
export { graphGrid, snakePath, renderSnake, renderHelix };
