// Minimal DOM test doubles for the standalone module. Run with node test.cjs.
const assert = require("node:assert/strict");
const registry = new Map();
global.window = {};
global.customElements = {define:(k,v)=>registry.set(k,v),get:k=>registry.get(k)};
global.CustomEvent = class {constructor(type,opts){Object.assign(this,opts)}};
global.Option = class {};
class Element {
  children = [];
  style = {setProperty(){}};
  setAttribute(){}
  attachShadow(){this.shadowRoot=new Element()}
  set innerHTML(html){this.children=[]; this.html=html}
  append(el){this.children.push(el)}
  add(el){this.append(el)}
  querySelector(k){return this[k] ||= new Element()}
  querySelectorAll(k){return Array.from({length:k===".metric span"?4:3},()=>new Element())}
  dispatchEvent(e){this.result=e.detail.config}
}
global.HTMLElement=Element;
global.document={createElement:k=>new (registry.get(k)||Element)()};
require("./floorguard-card.js");
const Card=registry.get("floorguard-card");
const hass={language:"de",states:{"sensor.a":{state:"32.7",attributes:{unit_of_measurement:"°C"}}}};
const card=new Card();
card.hass=hass;
const editor=Card.getConfigElement();
editor.setConfig(Card.getStubConfig());
editor.hass=hass;
const controls=()=>editor.shadowRoot.children;
const input=(el,v)=>{el.value=v;el.onchange()};
const edit=(index,v)=>input(controls()[6].children[index].children[0],v);
edit(1,"Kitchen");
edit(2,"sensor.a");
edit(4,"sensor.missing");
for (const n of [5,8,12,2]) {
  input(controls()[1].children[0],String(n));
  card.setConfig(editor.result);
  assert.equal(card.fields.length,4+3*n);
  assert.equal(card.fields[4][0].textContent,"32.7 °C");
  assert.equal(card.fields[6][0].textContent,"—");
  const cols=card.shadowRoot.querySelector(".grid").children.slice(-n);
  assert.equal(cols[0][".name"].textContent,"Kitchen");
  assert.equal(cols[1][".name"].textContent,"02");
}
edit(1,"");
card.setConfig(editor.result);
assert.equal(card.shadowRoot.querySelector(".grid").children.at(-2)[".name"].textContent,"01");
hass.states["sensor.a"].state="unavailable";
card.hass=hass;
assert.equal(card.fields[4][0].textContent,"—");
for(const n of [1,13]) assert.throws(()=>card.setConfig({circuits:Array(n).fill({})}));
console.log("Passed editor and sensor checks");
const auto=Card.getConfigElement();
auto.setConfig(Card.getStubConfig());
const states={}, entities={};
function add(key,device_id="A"){
  states["sensor."+key]={state:"20",attributes:{}};
  entities["sensor."+key]={device_id};
}
for(let n=1;n<=8;n++) for(const role of ["supply","return","dew_point","dew_point_margin"]) add("fg_circuit_"+n+"_"+role);
for(const k of ["temperature","humidity","pressure"]) add("fg_room_"+k);
add("fg_dew_point");
add("other_return_1","B");
add("duplicate_supply_2");
auto.hass={entities,states};
const choose=id=>input(auto.shadowRoot.children[0].children[0],id);
choose("A");
assert.equal(auto.result.circuits.length,8);
assert.equal(auto.result.circuits[1].supply,undefined);
assert.equal(auto.result.circuits[0].return,"sensor.fg_circuit_1_return");
assert.equal(auto.result.circuits[7].dew_point_margin,"sensor.fg_circuit_8_dew_point_margin");
assert.equal(auto.result.circuits[7].dew_point,undefined);
assert.equal(auto.result.dew_point,"sensor.fg_dew_point");
assert.equal(auto.result.pressure,"sensor.fg_room_pressure");
assert.equal(Object.keys(auto.result.auto).length,27);
input(auto.shadowRoot.children[7].children[2].children[0],"sensor.custom");
choose("B");
assert.equal(auto.result.circuits[0].supply,"sensor.custom");
assert.equal(auto.result.circuits[0].return,"sensor.other_return_1");
assert.equal(auto.result.pressure,undefined);
console.log("Passed device discovery, ambiguity and override checks");

// Picker and manual YAML must work even before any device is available.
assert.equal(window.customCards.length,1);
assert.equal(window.customCards[0].name,"FloorGuard");
assert.equal(window.customCards[0].preview,false);
const bare = { type: "custom:floorguard-card" };
const blank = new Card();
blank.setConfig(Object.freeze(bare));
assert.equal(blank.fields.length,19);
assert.equal(blank.fields[0][0].textContent,"—");
const blankEditor = Card.getConfigElement();
blankEditor.hass = hass;
blankEditor.setConfig(bare);
assert.equal(blankEditor.config.circuits.length,5);
assert.notEqual(blankEditor.config.circuits[0],blankEditor.config.circuits[1]);
function reloadModule(){
  delete require.cache[require.resolve("./floorguard-card.js")];
  require("./floorguard-card.js");
}
customElements.define = (key,value) => {
  assert.ok(!registry.has(key), "Duplicate definition: "+key);
  registry.set(key,value);
};
window.customCards = [];
reloadModule();
assert.equal(window.customCards[0].type,"floorguard-card");
registry.delete("floorguard-card");
reloadModule();
assert.ok(registry.has("floorguard-card"));
assert.equal(window.customCards.length,1);
console.log("Passed registration, picker and bare YAML checks");

const demo = new Card();
demo.setConfig({temperature:"21,5",humidity:0,pressure:1013,dew_point:10.6,
  circuits:[{supply:32.5, return:"sensor.a", dew_point_margin:-2.1},{}]});
demo.hass={language:"de",states:{"sensor.a":{state:"28",attributes:{unit_of_measurement:"°C"}}}};
assert.deepEqual(demo.fields.slice(0,7).map(([el])=>el.textContent),
  ["21,5 °C*","0 %*","1013 hPa*","10,6 °C*","32,5 °C*","28 °C","-2,1 K*"]);
edit(2,"0");
assert.equal(editor.result.circuits[0].supply,0);
edit(2,"33,4");
assert.equal(editor.result.circuits[0].supply,33.4);
edit(2,"sensor.a");
assert.equal(editor.result.circuits[0].supply,"sensor.a");
edit(2,"");
assert.equal(editor.result.circuits[0].supply,undefined);
// A card saved with version 0.2 loses its old per-circuit dew points when the device is chosen again
const old = Card.getConfigElement();
old.setConfig({type:"custom:floorguard-card",device_id:"A",
  auto:{"1.dew_point":"sensor.fg_circuit_1_dew_point"},
  circuits:[{dew_point:"sensor.fg_circuit_1_dew_point"},{}]});
old.hass={entities,states};
input(old.shadowRoot.children[0].children[0],"");
input(old.shadowRoot.children[0].children[0],"A");
assert.equal(old.result.circuits[0].dew_point,undefined);
assert.equal(old.result.circuits[0].dew_point_margin,"sensor.fg_circuit_1_dew_point_margin");
assert.equal(old.result.dew_point,"sensor.fg_dew_point");
console.log("Passed mixed test readings and live entity checks");
