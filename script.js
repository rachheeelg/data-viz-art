// ================================================================
//  The Disparity between the art and the artist — scrollytelling
//  D3 v7 + IntersectionObserver
// ================================================================

// ---------- Colours (match the summary circles) ----------
const COLORS = {
  exceeded: "#e8501a", // orange
  met:      "#bfdb8a", // green
  notMet:   "#bde3ea", // blue
};
const TEXT_ON = { exceeded: "#111", met: "#111", notMet: "#111" };
const KEYS = ["exceeded", "met", "notMet"];
const KEY_NAMES = { exceeded: "Exceeded", met: "Met only", notMet: "Did not meet" };

// ---------- WAGE data (% of payment records) ----------
const barData = [
  { label: "Solo Exhibition",                                   exceeded: 55, met: 24, notMet: 21 },
  { label: "Solo Project",                                      exceeded: 72, met: 6,  notMet: 22 },
  { label: "2-Person Exhibit",                                  exceeded: 35, met: 37, notMet: 28 },
  { label: "Group Exhibition, 3-5 Artists",                     exceeded: 70, met: 16, notMet: 14 },
  { label: "Group Exhibition, 6+ Artists",                      exceeded: 64, met: 23, notMet: 13 },
  { label: "Performance of Existing Work",                      exceeded: 79, met: 12, notMet: 9  },
  { label: "Performance, Commission of New Work",               exceeded: 76, met: 9,  notMet: 15 },
  { label: "Solo Screening with In-Person Appearance",          exceeded: 92, met: 6,  notMet: 2  },
  { label: "Event with Performances by 2 or more Participants", exceeded: 71, met: 12, notMet: 17 },
  { label: "Talk, Discussion or Workshop with 2+ Participants", exceeded: 79, met: 8,  notMet: 13 },
  { label: "Existing Talk, Presentation or Reading",            exceeded: 81, met: 9,  notMet: 10 },
  { label: "Commissioned Talk or Presentation",                 exceeded: 84, met: 5,  notMet: 11 },
  { label: "Commissioned Text for Publication",                 exceeded: 37, met: 55, notMet: 8  },
  { label: "Existing Text for Publication",                     exceeded: 98, met: 2,  notMet: 0  },
  { label: "Day Rate for Performers",                           exceeded: 62, met: 21, notMet: 17 },
];

// Sizes + label positions measured from the Figma wireframe (1512px wide frame)
const FRAME_W = 1512;
const circleData = [
  { key: "exceeded", value: 69, r: 462, lines: ["Exceeded minimum wage"], pctY: -97, labelY: -42 },
  { key: "met",      value: 16, r: 152, lines: ["Exactly", "minimum wage"], pctY: -74, labelY: -36 },
  { key: "notMet",   value: 15, r: 141, lines: ["Underpaid"],               pctY: -74, labelY: -22 },
];

// ================================================================
//  1. Title: centre → top once you start scrolling
// ================================================================
const onScroll = () =>
  document.body.classList.toggle("is-scrolled", window.scrollY > 40);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ================================================================
//  2. Stacked bar chart
// ================================================================
const tooltip = d3.select("body").append("div").attr("class", "tooltip");

const bars = (() => {
  const W = 960;
  const rowH = 34;
  const barH = 26;
  const margin = { top: 0, right: 0, bottom: 0, left: 380 }; // left = space for the row labels
  const H = margin.top + margin.bottom + barData.length * rowH;

  const svg = d3.select("#bar-chart")
    .append("svg")
    .attr("viewBox", `0 0 ${W} ${H}`)
    .attr("role", "img")
    .attr("aria-label", "Stacked bar chart of WAGE payment records by category");

  const x = d3.scaleLinear().domain([0, 100]).range([margin.left, W - margin.right]);
  const y = d3.scaleBand()
    .domain(barData.map(d => d.label))
    .range([margin.top, H - margin.bottom])
    .paddingInner((rowH - barH) / rowH);

  // Row labels (flush left)
  svg.append("g")
    .selectAll("text")
    .data(barData)
    .join("text")
    .attr("class", "row-label")
    .attr("x", 0)
    .attr("y", d => y(d.label) + y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "start")
    .text(d => d.label);

  const series = d3.stack().keys(KEYS)(barData);

  const layers = svg.append("g")
    .selectAll("g")
    .data(series)
    .join("g")
    .attr("fill", s => COLORS[s.key]);

  // Segments start at width 0 and grow when the section scrolls in
  const rects = layers.selectAll("rect")
    .data(s => s.map(d => ({ ...d, key: s.key, label: d.data.label, value: d.data[s.key] })))
    .join("rect")
    .attr("x", d => x(d[0]))
    .attr("y", d => y(d.label))
    .attr("height", y.bandwidth())
    .attr("width", 0)
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .style("left", event.clientX + 12 + "px")
        .style("top", event.clientY - 28 + "px")
        .html(`<strong>${d.label}</strong><br>${KEY_NAMES[d.key]}: ${d.value}%`);
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

  // Percentage labels (hidden when the segment is too thin)
  const labels = layers.selectAll("text")
    .data(s => s.map(d => ({ ...d, key: s.key, label: d.data.label, value: d.data[s.key] }))
                .filter(d => d.value >= 5))
    .join("text")
    .attr("class", "seg-label")
    .attr("x", d => x(d[0]) + 6)
    .attr("y", d => y(d.label) + y.bandwidth() / 2)
    .attr("dy", "0.35em")
    .attr("fill", d => TEXT_ON[d.key])
    .style("opacity", 0)
    .text(d => `${d.value}%`);

  let played = false;

  function play() {
    if (played) return;
    played = true;
    // Each colour layer grows in turn; rows ripple top → bottom
    rects.transition()
      .duration(700)
      .delay((d, i, nodes) => {
        const layer = KEYS.indexOf(d.key);
        const row = barData.findIndex(r => r.label === d.label);
        return layer * 550 + row * 45;
      })
      .ease(d3.easeCubicOut)
      .attr("width", d => x(d[1]) - x(d[0]));

    labels.transition()
      .duration(400)
      .delay(d => {
        const layer = KEYS.indexOf(d.key);
        const row = barData.findIndex(r => r.label === d.label);
        return layer * 550 + row * 45 + 500;
      })
      .style("opacity", 1);
  }

  function reset() {
    played = false;
    rects.interrupt().attr("width", 0);
    labels.interrupt().style("opacity", 0);
  }

  return { play, reset };
})();

// ================================================================
//  3. Summary circles — sized by AREA, fade up from the bottom
// ================================================================
const circles = (() => {
  const container = document.getElementById("circles");
  let played = false;
  let nodes = null;
  let H = 0, cy = 0;

  function draw() {
    container.innerHTML = "";
    const W = container.clientWidth;
    const scale = W / FRAME_W;          // everything scales with the page width
    const lift = 30 * scale;            // circle centres sit a little above the bottom edge

    let cursor = 0;
    const placed = circleData.map(d => {
      const r = d.r * scale;
      const cx = cursor + r;
      cursor += 2 * r;                  // circles touch, like the wireframe
      return { ...d, r, cx };
    });

    const rMax = d3.max(placed, d => d.r);
    H = rMax + lift;
    cy = rMax;

    const svg = d3.select(container).append("svg")
      .attr("width", W)
      .attr("height", H)
      .attr("viewBox", `0 0 ${W} ${H}`)
      .style("overflow", "visible");

    nodes = svg.selectAll("g")
      .data(placed)
      .join("g")
      .attr("transform", d => `translate(${d.cx}, ${cy + (played ? 0 : d.r * 0.6)})`)
      .style("opacity", played ? 1 : 0);

    nodes.append("circle")
      .attr("r", d => d.r)
      .attr("fill", d => COLORS[d.key]);

    const fs = Math.max(16, 28 * scale); // 28px in the wireframe

    nodes.append("text")
      .attr("class", "pct")
      .attr("text-anchor", "middle")
      .attr("y", d => d.pctY * scale)
      .attr("dy", "0.35em")
      .style("font-size", fs + "px")
      .text(d => (played ? d.value : 0) + "%");

    nodes.each(function (d) {
      const t = d3.select(this).append("text")
        .attr("text-anchor", "middle")
        .attr("y", d.labelY * scale)
        .attr("dy", "0.35em")
        .style("font-size", fs + "px");
      d.lines.forEach((line, i) =>
        t.append("tspan").attr("x", 0).attr("dy", i === 0 ? "0.35em" : "1.05em").text(line));
    });
  }

  function play() {
    if (played || !nodes) return;
    played = true;

    nodes.transition()
      .duration(1100)
      .delay((d, i) => i * 250)
      .ease(d3.easeCubicOut)
      .attr("transform", d => `translate(${d.cx}, ${cy})`)
      .style("opacity", 1);

    // Count the percentages up
    nodes.select(".pct")
      .transition()
      .duration(1100)
      .delay((d, i) => i * 250)
      .tween("text", function (d) {
        const interp = d3.interpolateRound(0, d.value);
        return t => (this.textContent = interp(t) + "%");
      });
  }

  function reset() {
    played = false;
    draw();
  }

  draw();
  window.addEventListener("resize", () => draw());
  return { play, reset };
})();

// ================================================================
//  4. Buyers by generation — reveals left → right
// ================================================================
const genData = [
  { label: "Millennials", value: 44, color: COLORS.exceeded },
  { label: "Gen X",       value: 25, color: COLORS.notMet },
  { label: "Boomers",     value: 22, color: "#fbcfe2" },   // pink
  { label: "Gen Z",       value: 9,  color: COLORS.met },
];

const gens = (() => {
  const container = document.getElementById("gen-chart");
  const clipId = "gen-clip";
  let shown = false;
  let clipRect = null, W = 0;

  function draw() {
    container.innerHTML = "";
    W = container.clientWidth;
    const H = container.clientHeight;

    const pad = Math.max(12, W * 0.02);
    const labelSize = Math.max(16, W * 0.021);
    const pctSize = Math.min(110, W * 0.068);

    const svg = d3.select(container).append("svg")
      .attr("viewBox", `0 0 ${W} ${H}`);

    // 1) Measure how wide each bar must be for its text to fit at full size
    const measure = (text, size, spacing) => {
      const t = svg.append("text").style("font-size", size + "px")
        .style("letter-spacing", spacing || null).text(text);
      const len = t.node().getComputedTextLength();
      t.remove();
      return len;
    };
    const needed = genData.map(d => Math.max(
      measure(d.value + "%", pctSize, "-0.02em"),
      measure(d.label, labelSize)
    ) + pad * 2);

    // 2) Bars follow the data, but a bar never gets narrower than its text.
    //    Any bar that needs extra room is fixed at its minimum; the rest of
    //    the width is shared out by value among the other bars.
    const widths = genData.map(d => (d.value / 100) * W);
    let fixed = new Set();
    for (let pass = 0; pass < genData.length; pass++) {
      const fixedW = d3.sum([...fixed], i => needed[i]);
      const freeTotal = d3.sum(genData.filter((d, i) => !fixed.has(i)), d => d.value);
      let changed = false;
      genData.forEach((d, i) => {
        widths[i] = fixed.has(i) ? needed[i] : (d.value / freeTotal) * (W - fixedW);
        if (!fixed.has(i) && widths[i] < needed[i]) { fixed.add(i); changed = true; }
      });
      if (!changed) break;
    }

    let cursor = 0;
    const placed = genData.map((d, i) => {
      const out = { ...d, x0: cursor, w: widths[i] };
      cursor += widths[i];
      return out;
    });

    // One clipping rectangle that grows from left to right = the reveal
    clipRect = svg.append("clipPath").attr("id", clipId)
      .append("rect")
      .attr("height", H)
      .attr("width", shown ? W : 0);

    const g = svg.append("g").attr("clip-path", `url(#${clipId})`)
      .selectAll("g").data(placed).join("g")
      .attr("transform", d => `translate(${d.x0},0)`);

    g.append("rect").attr("width", d => d.w).attr("height", H).attr("fill", d => d.color);

    g.append("text")
      .attr("x", pad).attr("y", pad + labelSize * 0.8)
      .style("font-size", labelSize + "px")
      .text(d => d.label);

    g.append("text")
      .attr("x", pad).attr("y", H - pad)
      .style("font-size", pctSize + "px")
      .style("letter-spacing", "-0.02em")
      .text(d => d.value + "%");
  }

  function show() {
    if (shown) return;
    shown = true;
    clipRect.interrupt().transition().duration(1600).ease(d3.easeCubicInOut).attr("width", W);
  }
  function hide() {
    if (!shown) return;
    shown = false;
    clipRect.interrupt().transition().duration(500).ease(d3.easeCubicIn).attr("width", 0);
  }

  draw();
  window.addEventListener("resize", draw);
  return { show, hide };
})();

// ---------- Gender bar — also reveals left → right ----------
const genderData = [
  { label: "Men",   value: 59, color: COLORS.exceeded },
  { label: "Women", value: 41, color: COLORS.met },
];

const gender = (() => {
  const container = document.getElementById("gender-chart");
  let shown = false;
  let clipRect = null, labels = null, W = 0;

  function draw() {
    container.innerHTML = "";
    W = container.clientWidth;
    const H = container.clientHeight;
    const barH = H - 70;
    const x = d3.scaleLinear().domain([0, 100]).range([0, W]);

    const svg = d3.select(container).append("svg").attr("viewBox", `0 0 ${W} ${H}`);
    clipRect = svg.append("clipPath").attr("id", "gender-clip")
      .append("rect").attr("height", barH).attr("width", shown ? W : 0);

    const bar = svg.append("g").attr("clip-path", "url(#gender-clip)");
    const pctSize = Math.max(40, Math.min(100, barH * 0.72));
    const pad = Math.max(12, W * 0.013);

    // Men on the left, Women on the right
    const men = genderData[0], women = genderData[1];
    bar.append("rect").attr("width", x(men.value)).attr("height", barH).attr("fill", men.color);
    bar.append("rect").attr("x", x(men.value)).attr("width", x(women.value)).attr("height", barH).attr("fill", women.color);

    bar.append("text").attr("x", pad).attr("y", barH / 2).attr("dy", "0.35em")
      .style("font-size", pctSize + "px").style("letter-spacing", "-0.02em").text(men.value + "%");
    bar.append("text").attr("x", W - pad).attr("y", barH / 2).attr("dy", "0.35em")
      .attr("text-anchor", "end")
      .style("font-size", pctSize + "px").style("letter-spacing", "-0.02em").text(women.value + "%");

    // Labels under the bar
    labels = svg.append("g").style("opacity", shown ? 1 : 0);
    const labelSize = Math.max(16, W * 0.022);
    labels.append("text").attr("x", 0).attr("y", barH + 30 + labelSize * 0.5)
      .style("font-size", labelSize + "px").text(men.label);
    labels.append("text").attr("x", W).attr("y", barH + 30 + labelSize * 0.5)
      .attr("text-anchor", "end").style("font-size", labelSize + "px").text(women.label);
  }

  function show() {
    if (shown) return;
    shown = true;
    clipRect.interrupt().transition().duration(1400).ease(d3.easeCubicInOut).attr("width", W);
    labels.interrupt().transition().delay(900).duration(500).style("opacity", 1);
  }
  function hide() {
    if (!shown) return;
    shown = false;
    clipRect.interrupt().transition().duration(400).ease(d3.easeCubicIn).attr("width", 0);
    labels.interrupt().transition().duration(300).style("opacity", 0);
  }

  draw();
  window.addEventListener("resize", draw);
  return { show, hide };
})();

// ---------- Wealth profile — columns, last one split in two ----------
const wealthData = [
  { label: ["Work/Business"],          value: 41, color: COLORS.exceeded },
  { label: ["Financial", "Investments"], value: 32, color: COLORS.notMet },
  { value: 15, stack: [                 // family-related wealth, split by source
      { label: ["Family", "Inheritance"], value: 12, color: COLORS.met },
      { label: ["Marriage"],              value: 3,  color: "#fbcfe2", compact: true },
  ]},
];

// Share `total` space by value, but never give an item less than it needs[i].
function shareSpace(values, needs, total) {
  const out = values.slice();
  const fixed = new Set();
  for (let pass = 0; pass < values.length; pass++) {
    const fixedSum = d3.sum([...fixed], i => needs[i]);
    const freeVal = d3.sum(values.filter((v, i) => !fixed.has(i)));
    let changed = false;
    values.forEach((v, i) => {
      out[i] = fixed.has(i) ? needs[i] : (v / freeVal) * (total - fixedSum);
      if (!fixed.has(i) && out[i] < needs[i]) { fixed.add(i); changed = true; }
    });
    if (!changed) break;
  }
  return out;
}

const wealth = (() => {
  const container = document.getElementById("wealth-chart");
  let shown = false, clipRect = null, W = 0;

  function draw() {
    container.innerHTML = "";
    W = container.clientWidth;
    const H = container.clientHeight;
    const vw = window.innerWidth;
    const pad = Math.max(12, vw * 0.018);
    const labelSize = Math.max(16, vw * 0.0188);   // same sizes as the generation chart
    const pctSize = Math.min(110, vw * 0.061);
    const lineH = labelSize * 1.2;

    const svg = d3.select(container).append("svg").attr("viewBox", `0 0 ${W} ${H}`);

    const measure = (txt, size, spacing) => {
      const t = svg.append("text").style("font-size", size + "px")
        .style("letter-spacing", spacing || null).text(txt);
      const len = t.node().getComputedTextLength(); t.remove(); return len;
    };
    const textWidth = d => Math.max(
      measure(d.value + "%", pctSize, "-0.02em"),
      ...d.label.map(l => measure(l, labelSize))
    ) + pad * 2;

    // Column widths (by value, with a minimum so text always fits at full size)
    const colNeeds = wealthData.map(d => d.stack ? d3.max(d.stack, textWidth) : textWidth(d));
    const colW = shareSpace(wealthData.map(d => d.value), colNeeds, W);

    clipRect = svg.append("clipPath").attr("id", "wealth-clip")
      .append("rect").attr("height", H).attr("width", shown ? W : 0);
    const root = svg.append("g").attr("clip-path", "url(#wealth-clip)");

    // Draws one coloured block with its label at the top and % at the bottom
    function block(x, y, w, h, d) {
      const g = root.append("g").attr("transform", `translate(${x},${y})`);
      g.append("rect").attr("width", w).attr("height", h).attr("fill", d.color);
      const label = g.append("text").attr("x", pad).attr("y", pad + labelSize * 0.8)
        .style("font-size", labelSize + "px");
      d.label.forEach((l, i) => label.append("tspan").attr("x", pad).attr("dy", i ? lineH : 0).text(l));
      g.append("text")
        .attr("x", pad)
        .attr("y", d.compact ? pad + lineH * d.label.length + pctSize * 0.72 : h - pad)
        .style("font-size", pctSize + "px").style("letter-spacing", "-0.02em")
        .text(d.value + "%");
    }

    let x = 0;
    wealthData.forEach((d, i) => {
      if (!d.stack) { block(x, 0, colW[i], H, d); }
      else {
        // Stacked column: heights by value, with a minimum so text fits
        const hNeeds = d.stack.map(s => pad * 2 + lineH * s.label.length + pctSize * (s.compact ? 0.8 : 1.2));
        const hs = shareSpace(d.stack.map(s => s.value), hNeeds, H);
        let y = 0;
        d.stack.forEach((s, k) => { block(x, y, colW[i], hs[k], s); y += hs[k]; });
      }
      x += colW[i];
    });
  }

  function show() {
    if (shown) return; shown = true;
    clipRect.interrupt().transition().duration(1600).ease(d3.easeCubicInOut).attr("width", W);
  }
  function hide() {
    if (!shown) return; shown = false;
    clipRect.interrupt().transition().duration(500).ease(d3.easeCubicIn).attr("width", 0);
  }

  draw();
  window.addEventListener("resize", draw);
  return { show, hide };
})();

// ---------- Spending comparison — average vs Gen Z ----------
const spendData = [
  { label: "Average Spending", value: 124265, color: "#fbcfe2" },
  { label: "Gen Z’s spending", value: 347460, color: COLORS.exceeded },
];

const spend = (() => {
  const container = document.getElementById("spend-chart");
  let shown = false, clipRect = null, W = 0;

  function draw() {
    container.innerHTML = "";
    W = container.clientWidth;
    const H = container.clientHeight;
    const vw = window.innerWidth;
    const pad = Math.max(12, vw * 0.012);
    const labelSize = Math.max(16, vw * 0.0188);
    const pctSize = Math.min(110, vw * 0.061);
    const gap = vw * 0.0165;

    const svg = d3.select(container).append("svg").attr("viewBox", `0 0 ${W} ${H}`);

    // Heights follow the amounts; widths follow the wireframe (46% / 54%)
    const y = d3.scaleLinear().domain([0, d3.max(spendData, d => d.value)]).range([0, H]);
    const minH = pad * 2 + labelSize * 1.2 + pctSize * 1.1;
    const widths = [(W - gap) * 0.46, (W - gap) * 0.54];
    const fmt = d3.format("$,");

    clipRect = svg.append("clipPath").attr("id", "spend-clip")
      .append("rect").attr("height", H).attr("width", shown ? W : 0);
    const root = svg.append("g").attr("clip-path", "url(#spend-clip)");

    let x = 0;
    spendData.forEach((d, i) => {
      const h = Math.max(minH, y(d.value));
      const g = root.append("g").attr("transform", `translate(${x},${H - h})`);
      g.append("rect").attr("width", widths[i]).attr("height", h).attr("fill", d.color);
      g.append("text").attr("x", pad).attr("y", pad + labelSize * 0.8)
        .style("font-size", labelSize + "px").text(d.label);
      g.append("text").attr("x", pad).attr("y", h - pad)
        .style("font-size", pctSize + "px").style("letter-spacing", "-0.02em")
        .text(fmt(d.value));
      x += widths[i] + gap;
    });
  }

  function show() {
    if (shown) return; shown = true;
    clipRect.interrupt().transition().duration(1600).ease(d3.easeCubicInOut).attr("width", W);
  }
  function hide() {
    if (!shown) return; shown = false;
    clipRect.interrupt().transition().duration(500).ease(d3.easeCubicIn).attr("width", 0);
  }

  draw();
  window.addEventListener("resize", draw);
  return { show, hide };
})();

// ---------- Stages of the pinned buyers section ----------
// Each stage says which chart is on and which statement shows (and where).
// To add a frame: add a chart/statement in index.html, then a line here.
const STAGES = [
  { chart: null,     text: "st-buyers",  pos: "center" },
  { chart: gens,     id: "gen-chart",    text: "st-buyers",  pos: "bottom" },
  { chart: gender,   id: "gender-chart", text: "st-buyers",  pos: "bottom" },
  { chart: wealth,   id: "wealth-chart", text: "st-wealth",  pos: "bottom" },
  { chart: null,     text: "st-inherit", pos: "center" },
  { chart: spend,    id: "spend-chart",  text: "st-spend",   pos: "bottom" },
];
const allCharts = [
  { chart: gens, id: "gen-chart" }, { chart: gender, id: "gender-chart" },
  { chart: wealth, id: "wealth-chart" }, { chart: spend, id: "spend-chart" },
];

const buyersSection = document.getElementById("buyers");
let currentStage = -1;

function updateBuyers() {
  const r = buyersSection.getBoundingClientRect();
  const inView = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
  const progress = -r.top / (r.height - window.innerHeight);
  const stage = inView
    ? Math.max(0, Math.min(STAGES.length - 1, Math.floor(progress * STAGES.length)))
    : -1;
  if (stage === currentStage) return;
  currentStage = stage;
  const s = STAGES[stage];

  // Statements
  buyersSection.querySelectorAll(".statement").forEach(el => {
    const on = s && el.id === s.text;
    el.classList.toggle("on", on);
    if (on) el.classList.toggle("bottom", s.pos === "bottom");
  });

  // Charts: only this stage's chart is visible; it sweeps in left → right
  allCharts.forEach(c => {
    const on = s && s.id === c.id;
    document.getElementById(c.id).classList.toggle("on", on);
    on ? c.chart.show() : c.chart.hide();
  });
}
window.addEventListener("scroll", updateBuyers, { passive: true });
window.addEventListener("resize", () => { currentStage = -1; updateBuyers(); });
updateBuyers();

// ================================================================
//  5. Artworks section — each work large, then small with its caption
// ================================================================
const ART_STAGES = [
  { text: "st-intro" },
  { art: "art-thaw",    size: "large" },
  { art: "art-thaw",    size: "small" },
  { art: "art-map",     size: "large" },
  { art: "art-map",     size: "small" },
  { art: "art-flowers", size: "large" },
  { art: "art-flowers", size: "small" },
];
const artSection = document.getElementById("artworks");
let artStage = -2;

function updateArtworks() {
  const r = artSection.getBoundingClientRect();
  const inView = r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4;
  const progress = -r.top / (r.height - window.innerHeight);
  const stage = inView
    ? Math.max(0, Math.min(ART_STAGES.length - 1, Math.floor(progress * ART_STAGES.length)))
    : -1;
  if (stage === artStage) return;
  artStage = stage;
  const s = ART_STAGES[stage] || {};

  artSection.querySelectorAll(".statement").forEach(el =>
    el.classList.toggle("on", el.id === s.text));
  artSection.querySelectorAll(".artwork").forEach(el => {
    const on = el.id === s.art;
    el.classList.toggle("on", on);
    el.classList.toggle("small", on && s.size === "small");
  });
}
window.addEventListener("scroll", updateArtworks, { passive: true });
updateArtworks();

// Closing frame: hide the fixed title while it's on screen
const closing = document.getElementById("closing");
new IntersectionObserver(([e]) => {
  document.body.classList.toggle("hide-title", e.isIntersecting);
}, { threshold: 0.6 }).observe(closing);

// ================================================================
//  6. Scroll triggers
// ================================================================
const actions = { bars, circles };

const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      const step = entry.target;
      const name = step.dataset.step;

      if (entry.isIntersecting) {
        step.querySelectorAll(".reveal").forEach(el => el.classList.add("is-visible"));
        if (name && actions[name]) actions[name].play();
      } else if (entry.boundingClientRect.top > 0) {
        // Scrolled back up past this step → reset so it replays next time
        step.querySelectorAll(".reveal").forEach(el => el.classList.remove("is-visible"));
        if (name && actions[name]) actions[name].reset();
      }
    });
  },
  { threshold: 0.35 }
);

// (the pinned buyers section handles its own reveals in updateBuyers)
document.querySelectorAll(".step:not(.step--pinned)").forEach(step => observer.observe(step));