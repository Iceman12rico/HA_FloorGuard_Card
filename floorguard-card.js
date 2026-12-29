// FloorGuard • standalone Home Assistant dashboard module
// All circuits share the room air, so there is one dew point. Each circuit shows its margin to it.
const climate = ["temperature", "humidity", "pressure", "dew_point"];
const readings = ["supply", "return", "dew_point_margin"];
const labels = {
  en: ["Room temperature", "Humidity", "Pressure", "Dew point", "Supply", "Return", "Dew point margin", "Circuits", "Name", "Circuit"],
  de: ["Raumtemperatur", "Luftfeuchte", "Luftdruck", "Taupunkt", "Vorlauf", "Rücklauf", "Taupunktabstand", "Heizkreise", "Name", "Heizkreis"]
};
const language = hass => hass?.language?.startsWith("de") ? "de" : "en";
const number = i => String(i + 1).padStart(2, "0");
const defaults = () => ({ type: "custom:floorguard-card", circuits: Array.from({length: 5}, () => ({})) });
function validate(config) {
  if (config && typeof config === "object" && config.circuits === undefined) {
    return { ...config, circuits: defaults().circuits };
  }
  const list = config?.circuits;
  if (!Array.isArray(list) || list.length < 2 || list.length > 12 ||
      list.some(c => !c || typeof c !== "object" || Array.isArray(c))) {
    throw Error("FloorGuard requires 2–12 circuit objects.");
  }
  return config;
}
// Numeric literals are local display values only. Never write to HA states.
function fixedValue(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string" || !/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(value.trim())) return null;
  const n = Number(value.trim().replace(",", "."));
  return Number.isFinite(n) ? n : null;
}
function format(hass, id, index) {
  const fixed = fixedValue(id);
  if (fixed !== null) {
    const unit = index === 1 ? "%" : index === 2 ? "hPa" : index === 6 ? "K" : "°C";
    return fixed.toLocaleString(language(hass), {useGrouping:false}) + " " + unit + "*";
  }
  const entity = hass?.states?.[id];
  const value = entity?.state;
  if (!value?.trim() || !Number.isFinite(Number(value))) return "—";
  if (hass.formatEntityState) return hass.formatEntityState(entity);
  return [value, entity.attributes?.unit_of_measurement].filter(Boolean).join(" ");
}

const style = `
:host {display:block; min-width:0; color:var(--primary-text-color, #edf5ff)}
ha-card {display:block; background:transparent; box-shadow:none; border:none; padding:8px; container-type:inline-size}
header,.metric {display:flex; align-items:center; gap:5px}
header {justify-content:space-between; flex-wrap:wrap; padding:6px 0 15px;
 border-bottom:1px solid var(--divider-color,#788797); margin-bottom:16px;
 font-size:clamp(12px,3.2cqw,20px)}
strong {font-size:1.35em; font-weight:500}
ha-icon {--mdc-icon-size:1.12em}
.metric:nth-child(3) ha-icon {color:#64bafa}
.metric:nth-child(5) ha-icon {color:#82ddc9}
.scroll {overflow-x:auto}
.grid {box-sizing:border-box; position:relative; isolation:isolate; display:grid; grid-template-columns:repeat(var(--n),1fr);
 font-variant-numeric:tabular-nums; font-size:clamp(13px,2.6cqw,20px); padding:0 10px}
.grid:before {content:""; position:absolute; inset:0 0 4.8em; background:linear-gradient(180deg,#1c3043,#101f30 42%,#0d1928);
 border:1px solid #52687d; box-shadow:inset 0 2px 0 #7990a533,inset 0 0 12px #02091688; border-bottom:none; border-radius:4px 4px 12px 12px; z-index:-3}
.grid:after {content:""; position:absolute; inset:auto 0 0; height:2.55em; background:linear-gradient(110deg,#11343e,#10292f); border-radius:10px; z-index:-1}
section {min-width:0; grid-template-columns:minmax(0,1fr); display:grid; text-align:center; grid-template-rows:3em 2em 3.6em 2em 3.6em 3em 2.55em}
.name {align-self:center; color:#c0d0dd; font-size:.9em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; padding:0 3px}
/* Each rail is one continuous run. The two vertical branches per loop
   sit behind the rails, so a supply crossing never tees into the return. */
.bar {position:relative; align-self:center; height:1.25em}
.hot {--tone:#ff9979; --water:#ff614d; --x:30%}
.cold {--tone:#78c8ff; --water:#42baff; --x:70%; --pipe:7.7em}
.rail {position:absolute; left:0; width:calc(100% * var(--n) + 10px); height:100%;
 z-index:1; pointer-events:none; border-radius:.63em 0 0 .63em;
 background:linear-gradient(#455c72,#d1dfed 15%,#8096ab 32%,#25364a 38% 62%,#6f859c 85%,#263849);
 box-shadow:inset 2px 0 2px #d4e4f7,0 2px 4px #07111f}
.rail:before {content:""; position:absolute; inset:37% 0 37% .45em; border-radius:1em 0 0 1em;
 background:linear-gradient(90deg,transparent 65%,#ffffffcc 84%,transparent 100%) 0 0 / 4em 100% repeat-x,var(--water)}
.rail:after {content:""; position:absolute; left:1.1em; top:-5%; height:110%; width:.34em;
 border-inline:1px solid #26384a; background:linear-gradient(#628199,#d3e2ef,#42566a)}
.bar:before,.bar:after {content:""; position:absolute; left:var(--x); transform:translateX(-50%)}
.bar:before {width:1.12em; height:.72em; bottom:100%; border-radius:4px 4px 0 0; background:var(--water); box-shadow:inset 0 -.3em #9db1c1}
.bar:after {width:.78em; top:50%; height:calc(var(--pipe,13.3em) + .625em); z-index:-2;
 background:linear-gradient(90deg,#415567,#95adbf 12%,transparent 25% 75%,#586e86 88%,#25354a),
 linear-gradient(transparent 62%,#ffffffdb 83%,transparent) 0 0 / 100% 3em repeat-y,var(--water);
 box-shadow:0 0 .55em color-mix(in srgb,var(--water) 22%,transparent)}
.joint {position:absolute; left:var(--x); top:100%; transform:translateX(-50%); height:.55em; width:1.08em;
 border-radius:2px; background:linear-gradient(90deg,#52697d,#d1dfed 24%,#697f94 33% 67%,#bccbd7 80%,#45596a)}
@keyframes along {to {background-position:-4em 0}}
@keyframes down {to {background-position:0 0,0 3em}}
@media (prefers-reduced-motion:no-preference) {
 .rail:before {animation:along 2.8s linear infinite}
 .bar:after {animation:down 2.1s linear infinite}
 .cold .rail:before,.cold.bar:after {animation-direction:reverse}
}
.value {place-self:center; color:var(--tone); background:#122133; border:1px solid color-mix(in srgb,var(--tone) 50%,transparent);
 box-shadow:0 0 1em color-mix(in srgb,var(--tone) 12%,transparent),inset 0 0 .8em color-mix(in srgb,var(--tone) 9%,transparent);
 font-weight:600; position:relative; border-radius:7px; padding:.3em .35em;
 max-width:100%; box-sizing:border-box; overflow-wrap:anywhere}
.dew {grid-row:7; align-self:center; color:#82ddc9; font-size:.92em}
strong:before {content:""; display:inline-block; width:.18em; height:.85em; border-radius:1em;
 background:linear-gradient(#ff9979 46%,transparent 46% 54%,#78c8ff 54%); margin-right:.35em}
section:is(:hover,:focus-visible) {background:#9cdcff0c; outline:1px solid #8fcfff55; outline-offset:-1px; border-radius:9px}
section:is(:hover,:focus-visible) .name {color:white}
@container(max-width:430px){strong {width:100%; margin-bottom:5px}}
`;
class FloorGuard extends HTMLElement {
  static getStubConfig() { return defaults(); }
  static getConfigElement() { return document.createElement("floorguard-editor"); }
  constructor() { super(); this.attachShadow({mode:"open"}); }
  getCardSize() { return 7; }
  setConfig(config) {
    config = validate(config);
    this.config = config;
    this.shadowRoot.innerHTML = `<style>${style}</style><ha-card>
      <header><strong>FloorGuard</strong>${["thermometer","water-percent","gauge","water-thermometer-outline"].map(icon =>
        `<span class="metric"><ha-icon icon="mdi:${icon}"></ha-icon><span></span></span>`).join("")}</header>
      <div class="scroll"><div class="grid"></div></div></ha-card>`;
    const grid = this.shadowRoot.querySelector(".grid");
    grid.style.setProperty("--n",config.circuits.length);
    grid.style.minWidth = config.circuits.length * 82 + 20 + "px";
    this.fields = climate.map((k,i) => [this.shadowRoot.querySelectorAll(".metric span")[i],config[k],i]);
    config.circuits.forEach((c,i) => {
      const col = document.createElement("section");
      const fittings = '<i class="joint"></i>' + (i === 0 ? '<i class="rail"></i>' : '');
      col.innerHTML = `<div class="name"></div><div class="bar hot">${fittings}</div><div class="value hot"></div>
        <div class="bar cold">${fittings}</div><div class="value cold"></div><div class="dew"><ha-icon icon="mdi:delta"></ha-icon> <span></span></div>`;
      const title = col.querySelector(".name");
      title.textContent = title.title = String(c.name ?? "").trim() || number(i);
      col.tabIndex = 0;
      col.setAttribute("aria-label", title.textContent);
      grid.append(col);
      col.querySelectorAll(".value,.dew span").forEach((el,j) => this.fields.push([el,c[readings[j]],j+climate.length]));
    });
    this.refresh();
  }
  set hass(hass) { this._hass = hass; this.refresh(); }
  refresh() {
    const words = labels[language(this._hass)];
    for (const [el,id,index] of this.fields || []) {
      const text = format(this._hass,id,index);
      if (text !== el.textContent) {
        const changed = el.textContent && el.textContent !== "—" && text !== "—";
        el.textContent = text;
        if (changed && el.animate && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
          el.animate([{filter:"brightness(1.55)"}, {filter:"brightness(1)"}], {duration:650});
        }
      }
      el.title = words[index] + (fixedValue(id) === null ? "" :
        language(this._hass) === "de" ? " · Testwert" : " · Test value");
      el.setAttribute("aria-label", el.title + " " + text);
    }
  }
}

// Device discovery is editor-only. Store explicit entity IDs for dashboard use.
function discover(hass, device) {

  const candidates = new Map();
  const roles = {supply:"supply",vorlauf:"supply",return:"return",ruecklauf:"return",
    rucklauf:"return",dew_point:"dew_point",dewpoint:"dew_point",taupunkt:"dew_point",
    dew_point_margin:"dew_point_margin",dewpoint_margin:"dew_point_margin",
    taupunkt_abstand:"dew_point_margin",taupunktabstand:"dew_point_margin",
    temperature:"temperature",temperatur:"temperature",humidity:"humidity",
    luftfeuchte:"humidity",luftfeuchtigkeit:"humidity",pressure:"pressure",luftdruck:"pressure"};
  for (const [id,entry] of Object.entries(hass.entities || {})) {
    if (!id.startsWith("sensor.") || entry.device_id !== device || !hass.states[id]) continue;

    const matches = new Set();
    for (const raw of [id.slice(7),hass.states[id].attributes?.friendly_name]) {
      if (!raw) continue;
      const key = raw.toLowerCase().replaceAll("ü","ue").replace(/[^a-z0-9]+/g,"_").replace(/_+$/,"");
      const room = key.match(/(?:^|_)(?:room|ambient|raum)_?(temperature|temperatur|humidity|luftfeuchte|luftfeuchtigkeit|pressure|luftdruck)$/);
      if (room) matches.add(roles[room[1]]);
      const role = "(supply|return|vorlauf|ruecklauf|rucklauf|dew_point_margin|dewpoint_margin|taupunkt_?abstand)";
      const prefix = "(?:^|_)(?:(?:circuit|kreis|heizkreis|loop)_?)?";
      // The room dew point has no circuit number, readings of single circuits are ignored
      const dew = "(?:dew_point|dewpoint|taupunkt)$";
      if (new RegExp("(?:^|_)"+dew).test(key) &&
          !new RegExp(prefix+"(?:0?[1-9]|1[0-2])_"+dew).test(key)) matches.add("dew_point");
      const left = key.match(new RegExp(prefix+"(0?[1-9]|1[0-2])_"+role+"(?:_temperature)?$"));
      const right = key.match(new RegExp(prefix+role+"(?:_temperature)?_(0?[1-9]|1[0-2])$"));
      if (left) matches.add(Number(left[1])+"."+roles[left[2]]);
      if (right) matches.add(Number(right[2])+"."+roles[right[1]]);
    }
    for (const key of matches) {
      const ids = candidates.get(key) || [];
      ids.push(matches.size === 1 ? id : null);
      candidates.set(key,ids);
    }
  }
  const result = {};
  for (const [key,ids] of candidates) if (ids.length === 1 && ids[0]) result[key]=ids[0];
  return result;
}

class FloorGuardEditor extends HTMLElement {
  constructor() { super(); this.attachShadow({mode:"open"}); }
  setConfig(config) {
    config = validate(config);
    if (JSON.stringify(this.config) === JSON.stringify(config)) return;
    this.config = structuredClone(config);
    this.draw();
  }
  set hass(hass) {
    const redraw = !this._hass || (!this._hass.entities && hass.entities) || language(hass) !== language(this._hass);
    this._hass = hass;
    if (redraw) this.draw();
  }
  emit() {
    this.dispatchEvent(new CustomEvent("config-changed", {
      bubbles:true, composed:true, detail:{config:structuredClone(this.config)}
    }));
  }
  draw() {
    if (!this.config || !this._hass) return;
    const root = this.shadowRoot;
    const words = labels[language(this._hass)];
    root.innerHTML = `<style>
      label {display:grid; gap:4px; margin:10px 0}
      input,select {font:inherit; color:inherit; background:var(--card-background-color,white);
       border:1px solid var(--divider-color,#888); border-radius:6px; padding:10px; min-width:0}
      summary {cursor:pointer; padding:12px 0}
      details {border-top:1px solid var(--divider-color,#888)}
    </style><datalist id="entities"></datalist>`;
    const list = root.querySelector("datalist");
    Object.keys(this._hass.states).filter(k => k.startsWith("sensor.")).sort().forEach(id => {
      list.append(new Option(this._hass.states[id].attributes?.friendly_name || id,id));
    });
    const field = (parent,text,tag="input") => {
      const label = document.createElement("label");
      label.textContent = text;
      const input = document.createElement(tag);
      label.append(input);
      parent.append(label);
      return input;
    };
    const de = language(this._hass) === "de";
    const hint = document.createElement("small");
    hint.textContent = de ? "* Testwert statt Entität eingeben (°C, %, hPa, K). Zum Beenden ersetzen oder löschen." :
      "* Enter a test number instead of an entity (°C, %, hPa, K). Replace or clear to end the test.";

    const picker = field(root,de ? "Gerät" : "Device","select");
    picker.add(new Option(de ? "Manuell" : "Manual",""));
    const devices = this._hass.devices || {};
    const ids = new Set(Object.entries(this._hass.entities || {})
      .filter(([id,e]) => id.startsWith("sensor.") && e.device_id && this._hass.states[id])
      .map(([,e]) => e.device_id));
    if (this.config.device_id) ids.add(this.config.device_id);
    const display = id => devices[id]?.name_by_user || devices[id]?.name || id;
    for (const id of [...ids].sort((a,b)=>display(a).localeCompare(display(b)))) {
      picker.add(new Option(display(id)+" · "+id.slice(-6),id));
    }
    picker.parentElement?.append(hint);
    picker.value = this.config.device_id || "";
    picker.onchange = () => {
      const device = picker.value;
      const cfg = this.config;
      // Preserve manual overrides, even when changing device.
      for (const [path,id] of Object.entries(cfg.auto || {})) {
        const [n,k] = path.split(".");
        const obj = k ? cfg.circuits[Number(n)-1] : cfg;
        if (obj && [...climate,...readings].includes(k || n) && obj[k || n] === id) delete obj[k || n];
      }
      delete cfg.auto;
      delete cfg.device_id;
      if (device) {
        cfg.device_id = device;
        cfg.auto = {};
        const found = discover(this._hass,device);
        const max = Math.max(0,...Object.keys(found).map(p=>parseInt(p,10)||0));
        if (max >= 2 && cfg.circuits.every(c=>!Object.keys(c).length)) {
          cfg.circuits = Array.from({length:max},()=>({}));
        }
        while (cfg.circuits.length < max) cfg.circuits.push({});
        for (const [path,id] of Object.entries(found)) {
          const [n,k] = path.split(".");
          const obj = k ? cfg.circuits[Number(n)-1] : cfg;
          if (!obj[k || n]) cfg.auto[path] = obj[k || n] = id;
        }
      }
      this.draw();
      this.emit();
    };
    if (this.config.device_id) {
      const note = document.createElement("small");
      const assigned = Object.keys(this.config.auto || {}).length;
      note.textContent = de ? assigned+" automatisch zugeordnet. Bitte prüfen und ergänzen." :
        assigned+" automatically matched. Review assignments and fill any gaps.";
      root.append(note);
    }
    const count = field(root,words[7],"select");
    for (let i=2;i<=12;i++) count.add(new Option(String(i),String(i)));
    const circuits = this.config.circuits;
    count.value = circuits.length;
    count.onchange = () => {
      const n = Number(count.value);
      while (circuits.length < n) circuits.push({});
      circuits.length = n;
      for (const path of Object.keys(this.config.auto || {})) {
        if (parseInt(path,10)>n) delete this.config.auto[path];
      }
      this.draw();
      this.emit();
    };
    const bind = (parent,obj,key,text,placeholder) => {
      const input = field(parent,text);
      input.value = obj[key] ?? "";
      input.placeholder = placeholder || (de ? "sensor.… oder Testwert" : "sensor.… or test value");
      if (!placeholder) input.setAttribute("list","entities");
      input.onchange = () => {
        const path = obj === this.config ? key : (circuits.indexOf(obj)+1)+"."+key;
        if (this.config.auto) delete this.config.auto[path];
        if (input.value.trim()) obj[key] = placeholder ? input.value.trim() : (fixedValue(input.value) ?? input.value.trim());
        else delete obj[key];
        this.emit();
      };
    };
    climate.forEach((key,i) => bind(root,this.config,key,words[i]));
    circuits.forEach((c,i) => {
      const panel = document.createElement("details");
      const summary = document.createElement("summary");
      summary.textContent = words[9] + " " + number(i);
      panel.append(summary);
      root.append(panel);
      bind(panel,c,"name",words[8],number(i));
      readings.forEach((key,j) => bind(panel,c,key,words[j+climate.length]));
    });
  }
}
// The chooser can show a named entry before any sensors have been assigned.
const cardType = "floorguard-card";
if (!customElements.get(cardType)) customElements.define(cardType, FloorGuard);
if (!customElements.get("floorguard-editor")) {
  customElements.define("floorguard-editor", FloorGuardEditor);
}
const cards = window.customCards = window.customCards || [];
const metadata = {
  type: cardType,
  name: "FloorGuard",
  preview: false,
  description: "Underfloor heating manifold · 2–12 circuits"
};
const existing = cards.findIndex(item => item?.type === cardType);
if (existing < 0) cards.push(metadata);
else cards[existing] = metadata;
console.info("[FloorGuard 0.3.0] Card and editor registered");
