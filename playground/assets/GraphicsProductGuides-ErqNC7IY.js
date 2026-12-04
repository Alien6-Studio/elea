import{n as e}from"./rolldown-runtime-DRW34idl.js";import{t}from"./react-dUUHd22H.js";import{a as n,c as r,i,l as a,n as o,o as s,r as c,s as l,t as u,u as d}from"./charts-BVRUQMgm.js";import{t as f}from"./Checkbox-C0fqEFWt.js";import{r as p}from"./Select-Dzh2S-G-.js";import{r as m,t as h}from"./Demo-3pfPmdzz.js";import{t as g}from"./useGraphicPaper-DBBs9SWz.js";import{t as _}from"./graphics-samples-R_WZc-Vc.js";import{t as v}from"./jsx-runtime-VKQTiEoD.js";import{t as y}from"./graphic-figure-CqLYKcuo.js";import{t as b}from"./figure-root-CCIizgt0.js";import{a as x}from"./render-Cf_4vt-q.js";import{s as S}from"./model-BB5kMzV6.js";import{r as C}from"./fields-CC-tC7LE.js";import{a as w,n as T}from"./collection-BidNDKhM.js";import{n as E,t as D}from"./graphicsGuides-eekA9ThZ.js";import{t as ee}from"./DataTable-fiWr61WZ.js";import{t as te}from"./Slider-B-h20349.js";var O=t(),k=v(),A=b(function(e,t){return(0,k.jsx)(o,{...e,figureRef:t,kind:`pie`,compiler:x})}),ne=b(function(e,t){return(0,k.jsx)(A,{...e,ref:t,innerRadius:e.innerRadius??.6})}),j=b(function(e,t){return(0,k.jsx)(o,{...e,figureRef:t,kind:`polar-area`,compiler:x})}),M=b(function(e,t){return(0,k.jsx)(o,{...e,figureRef:t,kind:`radar`,compiler:x})}),re=e({AreaChart:()=>u,BandChart:()=>i,BarChart:()=>l,DonutChart:()=>ne,GraphicFigure:()=>y,Heatmap:()=>c,Histogram:()=>s,IntervalPlot:()=>a,LineChart:()=>r,PieChart:()=>A,PolarAreaChart:()=>j,RadarChart:()=>M,ScatterPlot:()=>d,Sparkline:()=>n}),N={survey:{light:[`#176777`,`#99472e`,`#685290`,`#4b6a37`,`#865774`,`#816117`],dark:[`#6fc4d0`,`#f59f78`,`#b8a4ed`,`#a4c88a`,`#eaa4c6`,`#dec16a`]},estuary:[`#f3f5ef`,`#ced9d4`,`#a9bdba`,`#86a2a0`,`#638887`,`#406f6f`,`#185658`],balance:[`#8d482e`,`#af7d68`,`#cfb2a4`,`#eeeae2`,`#a9b6bb`,`#668595`,`#23556f`],isotherm:[`#23304e`,`#35455d`,`#495b6c`,`#5e727b`,`#738989`,`#8aa198`,`#a1baa7`,`#b9d3b6`,`#d1edc5`]};function P(e=`light`,t=`estuary`,n){let r=e===`dark`;return{...n??{paper:r?`#171e24`:`#ffffff`,ink:r?`#eff2f1`:`#202d31`,rule:r?`#829297`:`#667579`},series:N.survey[e],sequential:N[t],diverging:N.balance}}var F=[`Survey`,`Estuary`,`Balance`,`Isotherm`];function ie(){let[e,t]=(0,O.useState)(`Isotherm`),[n,i]=(0,O.useState)(!0),a=g(!1)?.appearance??`light`,o=e===`Isotherm`?`isotherm`:`estuary`,s=e===`Balance`?{colourScale:`diverging`,colourCentre:16}:{colourScale:`sequential`},l=e===`Survey`?r:c,u=e===`Survey`?`LineChart`:`Heatmap`,d=[`import { `+u+` } from "@alien6-studio/elea-graphics/react";`,`import { createDataInks } from "@alien6-studio/elea-graphics/data-inks";`,`import "@alien6-studio/elea-graphics/styles.css";`,``,`const readings = `+JSON.stringify(_)+`;`,``,`export function TemperatureFigure() {`,`  return <`+u+` id="data-ink-map" title="Water temperature" unit="°C"`,`    data={readings} x="hour" source="Synthetic bench readings"`,`    series={[{name:"Inlet", y:"inlet"}, {name:"Outlet", y:"outlet"}]}`,`    inks={createDataInks("`+a+`", "`+o+`")}`,...e===`Survey`?[]:[`    colourScale="`+s.colourScale+`"`+(e===`Balance`?` colourCentre={16}`:``)],`    compact={`+n+`} />;`,`}`].join(`
`);return(0,k.jsx)(h,{title:`ELEA Data Inks`,code:d,children:(0,k.jsxs)(`div`,{className:`catalog-stack`,children:[(0,k.jsx)(p,{label:`Ink ramp`,options:F.map(e=>({value:e,label:e})),value:e,onChange:e=>t(e)}),(0,k.jsx)(f,{label:`Compact presentation`,checked:n,onCheckedChange:i}),(0,k.jsx)(l,{id:`data-ink-map`,title:`Water temperature`,unit:`°C`,source:`Synthetic bench readings`,data:_,x:`hour`,series:[{name:`Inlet`,y:`inlet`},{name:`Outlet`,y:`outlet`}],inks:P(a,o),...e===`Survey`?{}:s,compact:n})]})})}function ae({field:e,resolution:t=48,id:n}){let r=(0,O.useMemo)(()=>{if(!Number.isInteger(t)||t<8||t>128)throw RangeError(`Field paint resolution must be 8–128`);let n=C(e,{width:t,height:t}),r=new Map;for(let e=0;e<t;e++)for(let i=0;i<t;i++){let a=(e*t+i)*4,o=`#`+[n[a],n[a+1],n[a+2]].map(e=>e.toString(16).padStart(2,`0`)).join(``),s=r.get(o)??[];s.push(`M${i} ${e}h1v1h-1z`),r.set(o,s)}return Array.from(r,([e,t])=>(0,k.jsx)(`path`,{fill:e,d:t.join(``)},e))},[e,t]);return(0,k.jsx)(`pattern`,{id:n,width:`1`,height:`1`,viewBox:`0 0 ${t} ${t}`,preserveAspectRatio:`none`,shapeRendering:`crispEdges`,children:r})}var oe=[`Jan`,`Feb`,`Mar`,`Apr`,`May`,`Jun`],I=[46,53,49,61,58,68].map((e,t)=>({month:oe[t],date:new Date(Date.UTC(2025,t,1)),sales:e,costs:[40,42,44,46,47,49][t]})),L=e=>`$`+e+`k`;function se(){let e=I[I.length-1];return(0,k.jsxs)(`section`,{"aria-label":`Financial dashboard`,children:[(0,k.jsx)(`h2`,{children:`Operating result`}),(0,k.jsxs)(`p`,{children:[`June revenue `,(0,k.jsx)(`strong`,{children:L(e.sales)}),` · Operating surplus`,` `,(0,k.jsx)(`strong`,{children:L(e.sales-e.costs)})]}),(0,k.jsx)(n,{title:`Monthly surplus`,data:I,y:e=>e.sales-e.costs,unit:`USD thousands`}),(0,k.jsx)(r,{title:`Revenue and costs`,source:`Synthetic monthly accounts`,data:I,x:`date`,series:[{name:`Revenue`,y:`sales`},{name:`Costs`,y:`costs`}],formatValue:L,unit:`USD thousands`}),(0,k.jsx)(ee,{label:`Monthly ledger`,rowId:e=>e.month,rows:I,columns:[{id:`month`,header:`Month`,value:e=>e.month,rowHeader:!0},{id:`sales`,header:`Revenue ($k)`,value:e=>e.sales,numeric:!0},{id:`costs`,header:`Costs ($k)`,value:e=>e.costs,numeric:!0}],labels:{status:e=>e+` months`,selectAll:`Select all months`,selectRow:e=>`Select `+e,toggleDetail:e=>`Details for `+e,exportTo:e=>`Export `+e,exportFailed:e=>`Could not export `+e}})]})}var ce=[{hour:0,mean:12.4,low:11,high:13.6},{hour:1,mean:14.2,low:13.1,high:15.8},{hour:2,mean:null,low:null,high:null},{hour:3,mean:17.1,low:14.8,high:18.9},{hour:4,mean:16.5,low:15.3,high:18.1},{hour:5,mean:15.2,low:14.2,high:16.7}];function le(){let e={data:ce,x:`hour`,y:`mean`,name:`Probe A`,low:`low`,high:`high`,xLabel:`Hours after exposure`,unit:`°C`,source:`Synthetic instrument readings`};return(0,k.jsxs)(`article`,{children:[(0,k.jsx)(`h2`,{children:`Temperature after exposure`}),(0,k.jsx)(i,{...e,title:`Thermal response`,expression:`Editorial`,annotations:[{x:3,y:17.1,label:`Vent opened`}]}),(0,k.jsx)(`p`,{children:`Each point is a sample mean. Bounds show an illustrative uncertainty interval. The missing second-hour reading interrupts the trace.`}),(0,k.jsx)(a,{...e,title:`Individual observations`,expression:`Precision`})]})}var R={"interaction.activated":[`source`,`modality`],"focus.changed":[`source`,`phase`],"exposure.qualified":[`source`,`rule`],"hover.qualified":[`source`,`rule`],"state.transitioned":[`source`,`fromState`],"task.outcome":[`source`,`task`,`outcome`,`duration`]},ue=new Set([`button`,`link`,`checkbox`,`switch`,`radio`,`tab`,`combobox`,`textbox`,`option`,`dialog`,`region`,`status`]),de=new Set([`under-1s`,`1-to-under-5s`,`5-to-under-30s`,`30s-or-more`]);function z(e){return typeof e==`string`&&Object.hasOwn(R,e)}function B(e){return typeof e==`string`&&/^[a-z0-9][a-z0-9._-]{0,63}$/.test(e)}function V(e){return e===null||B(e)}function H(e,t){if(typeof e!=`object`||!e)return null;let n=Object.getPrototypeOf(e);if(n!==null&&n!==Object.prototype||Reflect.ownKeys(e).length!==t.length)return null;let r={};for(let n of t){let t=Object.getOwnPropertyDescriptor(e,n);if(!t?.enumerable||!Object.hasOwn(t,`value`))return null;r[n]=t.value}return r}function U(e){let t=H(e,[`surface`,`component`,`slot`,`role`,`state`,`variant`]);return!t||!B(t.surface)||!B(t.component)||!B(t.slot)||typeof t.role!=`string`||!ue.has(t.role)||!V(t.state)||!V(t.variant)?null:t}function W(e){let t=H(e,[`theme`,`appearance`,`density`,`experiment`]);if(!t||!V(t.theme)||!V(t.density)||t.appearance!==null&&t.appearance!==`light`&&t.appearance!==`dark`)return null;if(t.experiment!==null){let e=H(t.experiment,[`key`,`revision`,`arm`]);if(!e||!B(e.key)||!B(e.revision)||!B(e.arm))return null;t.experiment=Object.freeze(e)}return t}function G(e,t){let{surface:n,component:r,slot:i,role:a,state:o,variant:s}=e,{theme:c,appearance:l,density:u,experiment:d}=t;return JSON.stringify([n,r,i,a,o,s,c,l,u,d&&[d.key,d.revision,d.arm]])}function fe(e,t,n,r){switch(e){case`interaction.activated`:return n.source===`browser-click`&&(n.modality===`pointer`||n.modality===`unknown`)||n.source===`application-command`&&(n.modality===`pointer`||n.modality===`keyboard`||n.modality===`unknown`);case`focus.changed`:return n.source===`browser-focus`&&(n.phase===`entered`||n.phase===`left`);case`exposure.qualified`:return n.source===`viewport-intersection`&&B(n.rule)&&r.exposureRules.has(n.rule);case`hover.qualified`:return n.source===`pointer-hover`&&B(n.rule)&&r.hoverRules.has(n.rule);case`state.transitioned`:return n.source===`application-state`&&t!==null&&B(n.fromState)&&t!==n.fromState&&r.fromStates.has(n.fromState);case`task.outcome`:return n.source===`application-task`&&B(n.task)&&r.tasks.has(n.task)&&(n.outcome===`succeeded`||n.outcome===`failed`||n.outcome===`cancelled`)&&(n.duration===null||typeof n.duration==`string`&&de.has(n.duration))}}function pe(e){if(!B(e.revision))throw TypeError(`Invalid Observe catalog revision`);let t=new Set;for(let[n,r]of Object.entries(e.exposureRules??{})){if(!B(n)||!(r.minimumIntersectionRatio>0&&r.minimumIntersectionRatio<=1)||!Number.isSafeInteger(r.minimumVisibleMs)||r.minimumVisibleMs<=0||r.minimumVisibleMs>6e4)throw TypeError(`Invalid Observe exposure rule`);t.add(n)}let n=new Set;for(let[t,r]of Object.entries(e.hoverRules??{})){if(!B(t)||!Number.isSafeInteger(r.minimumHoverMs)||r.minimumHoverMs<=0||r.minimumHoverMs>6e4)throw TypeError(`Invalid Observe hover rule`);n.add(t)}let r=new Map(e.entries.map(e=>{let r=U(e.target),i=W(e.context);if(!r||!i||!e.kinds.every(z)||!(e.exposureRules??[]).every(e=>t.has(e))||!(e.hoverRules??[]).every(e=>n.has(e))||!(e.fromStates??[]).every(B)||!(e.tasks??[]).every(B))throw TypeError(`Invalid Observe catalog entry`);return[G(r,i),{kinds:new Set(e.kinds),exposureRules:new Set(e.exposureRules),hoverRules:new Set(e.hoverRules),fromStates:new Set(e.fromStates),tasks:new Set(e.tasks)}]}));if(r.size!==e.entries.length)throw TypeError(`Duplicate Observe catalog entry`);return e=>{try{let t=H(e,[`schemaVersion`,`kind`,`target`,`context`,`detail`]);if(t?.schemaVersion!==1||!z(t.kind))return null;let{kind:n}=t,i=U(t.target),a=W(t.context);if(!i||!a)return null;let o=r.get(G(i,a));if(!o?.kinds.has(n))return null;let s=H(t.detail,R[n]);return!s||!fe(n,i.state,s,o)?null:Object.freeze({schemaVersion:1,kind:n,target:Object.freeze(i),context:Object.freeze(a),detail:Object.freeze(s)})}catch{return null}}}var K=Object.freeze([]);function me(e){let{purpose:t,capacity:n=128,now:r=()=>performance.now()}=e;if(!Number.isInteger(n)||n<1||n>1024)throw RangeError(`Observe capacity must be between 1 and 1024`);let i=pe(e.catalog),a=[...e.collectors??[]],o=[...e.filters??[]],s=new Set,c=[],l=null,u=0,d=!1,f=0,p=0,m=0,h=K;function g(){for(let e of s)try{e()}catch{}}function _(){l=null;let e=++u;h=K,p=0,m=0;let t=c.splice(0);for(let e of t)try{e()}catch{}return e}function v(e){if(!l)return!1;let t=u,a=i(e);if(!a||!l?.kinds.includes(a.kind))return!1;try{if(!o.every(e=>e(a)))return!1}catch{return!1}let s=r()-f;return t===u&&(Number.isFinite(s)&&(m=Math.max(m,Math.floor(s/10)*10)),h=Object.freeze([...h.slice(Math.max(0,h.length+1-n)),Object.freeze({index:++p,elapsedMs:m,event:a})]),g(),!0)}function y(e){if(d)return;let n=_();if(!(d||n!==u)){if(e?.destination===`memory`&&e.purpose===t&&e.kinds.length>0&&e.kinds.every(z)){l=Object.freeze({...e,kinds:Object.freeze([...new Set(e.kinds)])}),f=r();try{for(let e of a){let t=e.attach(l.kinds,e=>{n===u&&v(e)});if(n!==u){t();return}c.push(t)}}catch{n===u&&_()}}g()}}return{get active(){return l!==null},record:v,setGrant:y,dispose(){d||(d=!0,_(),g(),s.clear())},snapshot:()=>h,subscribe(e){return d||s.add(e),()=>{s.delete(e)}}}}var q=[32,38,72,46,35,29].map((e,t)=>({minute:t,edge:e,origin:[19,20,33,39,27,21][t]})),J=[{name:`Edge`,y:`edge`},{name:`Origin`,y:`origin`}],Y={surface:`console`,component:`chart`,slot:`latency.inspect`,role:`region`,state:`ready`,variant:null},X={theme:null,appearance:null,density:null,experiment:null};function he(){let[e,t]=(0,O.useState)(0);function n(){let e=me({purpose:`synthetic-replay`,collectors:[],catalog:{revision:`1`,entries:[{target:Y,context:X,kinds:[`interaction.activated`]}]}});e.setGrant({purpose:`synthetic-replay`,destination:`memory`,kinds:[`interaction.activated`]});for(let t of q)e.record({schemaVersion:1,kind:`interaction.activated`,target:Y,context:X,detail:{source:`application-command`,modality:`unknown`}});t(e.snapshot().length),e.dispose()}return(0,k.jsxs)(`section`,{"aria-label":`Monitoring console`,children:[(0,k.jsx)(`h2`,{children:`Request latency`}),(0,k.jsx)(r,{title:`Probe readings`,data:q,x:`minute`,series:J,expression:`Instrument`,xLabel:`Minute`,unit:`ms`,source:`Synthetic probes`}),(0,k.jsx)(c,{title:`Latency by service`,data:q,x:`minute`,series:J,unit:`ms`,xLabel:`Minute`}),(0,k.jsx)(`button`,{type:`button`,onClick:n,children:`Replay synthetic Observe events`}),(0,k.jsxs)(`output`,{"aria-live":`polite`,children:[` `,e,` in-memory events`]})]})}var ge=`"use client";
import { LineChart, Sparkline } from "@alien6-studio/elea-graphics/react";
import { DataTable } from "@alien6-studio/elea-ui/data-table";
import "@alien6-studio/elea-graphics/styles.css";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const ledger = [46, 53, 49, 61, 58, 68].map((sales, i) => ({
  month: months[i]!,
  date: new Date(Date.UTC(2025, i, 1)),
  sales,
  costs: [40, 42, 44, 46, 47, 49][i]!,
}));
const usd = (n: number) => "$" + n + "k";
export function FinanceDashboard() {
  const close = ledger[ledger.length - 1]!;
  return (
    <section aria-label="Financial dashboard">
      <h2>Operating result</h2>
      <p>
        June revenue <strong>{usd(close.sales)}</strong> · Operating surplus{" "}
        <strong>{usd(close.sales - close.costs)}</strong>
      </p>
      <Sparkline title="Monthly surplus" data={ledger} y={(r) => r.sales - r.costs} unit="USD thousands" />
      <LineChart
        title="Revenue and costs"
        source="Synthetic monthly accounts"
        data={ledger}
        x="date"
        series={[
          { name: "Revenue", y: "sales" },
          { name: "Costs", y: "costs" },
        ]}
        formatValue={usd}
        unit="USD thousands"
      />
      <DataTable
        label="Monthly ledger"
        rowId={(r) => r.month}
        rows={ledger}
        columns={[
          { id: "month", header: "Month", value: (r) => r.month, rowHeader: true },
          { id: "sales", header: "Revenue ($k)", value: (r) => r.sales, numeric: true },
          { id: "costs", header: "Costs ($k)", value: (r) => r.costs, numeric: true },
        ]}
        labels={{
          status: (n) => n + " months",
          selectAll: "Select all months",
          selectRow: (n) => "Select " + n,
          toggleDetail: (n) => "Details for " + n,
          exportTo: (f) => "Export " + f,
          exportFailed: (f) => "Could not export " + f,
        }}
      />
    </section>
  );
}
`,_e=`"use client";
import { BandChart, IntervalPlot } from "@alien6-studio/elea-graphics/react";
import "@alien6-studio/elea-graphics/styles.css";

const samples = [
  { hour: 0, mean: 12.4, low: 11.0, high: 13.6 },
  { hour: 1, mean: 14.2, low: 13.1, high: 15.8 },
  { hour: 2, mean: null, low: null, high: null },
  { hour: 3, mean: 17.1, low: 14.8, high: 18.9 },
  { hour: 4, mean: 16.5, low: 15.3, high: 18.1 },
  { hour: 5, mean: 15.2, low: 14.2, high: 16.7 },
];
export function ScientificPublication() {
  const common = {
    data: samples,
    x: "hour",
    y: "mean",
    name: "Probe A",
    low: "low",
    high: "high",
    xLabel: "Hours after exposure",
    unit: "°C",
    source: "Synthetic instrument readings",
  } as const;
  return (
    <article>
      <h2>Temperature after exposure</h2>
      <BandChart
        {...common}
        title="Thermal response"
        expression="Editorial"
        annotations={[{ x: 3, y: 17.1, label: "Vent opened" }]}
      />
      <p>
        Each point is a sample mean. Bounds show an illustrative uncertainty interval. The missing second-hour
        reading interrupts the trace.
      </p>
      <IntervalPlot {...common} title="Individual observations" expression="Precision" />
    </article>
  );
}
`,ve=`"use client";
import { useState } from "react";
import { Heatmap, LineChart } from "@alien6-studio/elea-graphics/react";
import { createLocalObserve } from "@alien6-studio/observe";
import "@alien6-studio/elea-graphics/styles.css";

const samples = [32, 38, 72, 46, 35, 29].map((edge, minute) => ({
  minute,
  edge,
  origin: [19, 20, 33, 39, 27, 21][minute]!,
}));
const series = [
  { name: "Edge", y: "edge" },
  { name: "Origin", y: "origin" },
] as const;
const target = {
  surface: "console",
  component: "chart",
  slot: "latency.inspect",
  role: "region",
  state: "ready",
  variant: null,
} as const;
const context = { theme: null, appearance: null, density: null, experiment: null };
export function MonitoringConsole() {
  const [events, setEvents] = useState(0);
  function replay() {
    const observe = createLocalObserve({
      purpose: "synthetic-replay",
      collectors: [],
      catalog: { revision: "1", entries: [{ target, context, kinds: ["interaction.activated"] }] },
    });
    observe.setGrant({
      purpose: "synthetic-replay",
      destination: "memory",
      kinds: ["interaction.activated"],
    });
    for (const _ of samples)
      observe.record({
        schemaVersion: 1,
        kind: "interaction.activated",
        target,
        context,
        detail: { source: "application-command", modality: "unknown" },
      });
    setEvents(observe.snapshot().length);
    observe.dispose();
  }
  return (
    <section aria-label="Monitoring console">
      <h2>Request latency</h2>
      <LineChart
        title="Probe readings"
        data={samples}
        x="minute"
        series={series}
        expression="Instrument"
        xLabel="Minute"
        unit="ms"
        source="Synthetic probes"
      />
      <Heatmap
        title="Latency by service"
        data={samples}
        x="minute"
        series={series}
        unit="ms"
        xLabel="Minute"
      />
      <button type="button" onClick={replay}>
        Replay synthetic Observe events
      </button>
      <output aria-live="polite"> {events} in-memory events</output>
    </section>
  );
}
`,ye={PieChart:{title:`Electricity supply`,dimension:`Source`,unit:`GWh`,description:`Read each source as a fraction of the electricity supplied over one day.`,rows:[[`Wind`,46],[`Solar`,27],[`Hydro`,18],[`Other`,9]]},RadarChart:{title:`Workshop profiles`,dimension:`Dimension`,unit:`/ 100`,description:`Compare two workshops on five dimensions scored from zero to one hundred. The axis order is fixed.`,rows:[[`Precision`,91,68],[`Speed`,66,89],[`Reliability`,80,72],[`Capacity`,55,92],[`Efficiency`,85,61]]},PolarAreaChart:{title:`Departures by bearing`,dimension:`Bearing`,unit:`departures`,description:`Compare eight equal bearing intervals clockwise from north. Twice the departures occupy twice the area.`,rows:[[`N–NE`,18],[`NE–E`,35],[`E–SE`,24],[`SE–S`,13],[`S–SW`,8],[`SW–W`,19],[`W–NW`,29],[`NW–N`,12]]}},Z=e=>e.map(e=>({value:e,label:e})),be=[{name:`Workshop A`,y:`value`},{name:`Workshop B`,y:`other`}];function xe(e,t){return t===`empty`?[]:t===`partial`?e.map((e,t)=>t===1?{...e,value:null}:e):e}var Q={PieChart:`Pie and donut`,RadarChart:`Compare profiles`,PolarAreaChart:`Circular distribution`};function Se({name:e}){let t=ye[e],n=e===`RadarChart`,r=e===`PieChart`,[i,a]=(0,O.useState)(60),[o,s]=(0,O.useState)(`Precision`),[c,l]=(0,O.useState)(`ready`),[u,d]=(0,O.useState)(null),f={PieChart:A,RadarChart:M,PolarAreaChart:j}[e],g=t.rows.map(e=>({category:e[0],value:e[1],other:e.length===3?e[2]:null})),_={title:t.title,source:`Synthetic example`,xLabel:t.dimension,unit:t.unit,x:`category`,data:g},v={..._,data:xe(g,c),status:c===`empty`?`ready`:c,selection:u,onSelectionChange:d,expression:o},y=a=>{let s=a?v.data:g,c=a&&n?`series={[{name:"Workshop A",y:"value"},{name:"Workshop B",y:"other"}]}`:`y="value"`;return[`"use client";`,...a?[`import { useState } from "react";`]:[],`import { `+e+(a?`, type GraphicSelection`:``)+` } from "@alien6-studio/elea-graphics/react";`,`import "@alien6-studio/elea-graphics/styles.css";`,``,`const data: {category:string; value:number|null; other:number|null}[] = `+JSON.stringify(s,null,2)+`;`,``,`export function Example() {`,...a?[`  const [selection, setSelection] = useState<GraphicSelection | null>(null);`]:[],`  return <`+e+` title="`+t.title+`" source="Synthetic example" unit="`+t.unit+`"`,`    data={data} x="category" xLabel="`+t.dimension+`" `+c,...n?[`    yDomain={[0,100]}`]:[],...a?[`    expression="`+o+`" status="`+v.status+`"`,...r?[`    innerRadius={`+i/100+`}`]:[],`    selection={selection} onSelectionChange={setSelection}`]:[],`  />;`,`}`].join(`
`)};return(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(`h1`,{children:e}),(0,k.jsx)(`p`,{className:`lead`,children:t.description}),(0,k.jsx)(h,{title:`Single series`,code:y(!1),children:(0,k.jsx)(f,{..._,y:`value`,...n&&{yDomain:[0,100]}})}),(0,k.jsx)(h,{title:Q[e],code:y(!0),children:(0,k.jsxs)(`div`,{className:`catalog-stack`,children:[(0,k.jsx)(p,{label:`Expression`,value:o,options:Z(S),onChange:e=>s(e)}),r&&(0,k.jsx)(te,{label:`Inner radius`,min:0,max:90,step:5,value:i,onChange:a,showValue:!0}),(0,k.jsx)(p,{label:`Data state`,value:c,options:Z([`ready`,`loading`,`partial`,`empty`,`error`]),onChange:e=>l(e)}),n&&(0,k.jsx)(M,{...v,series:be,yDomain:[0,100]}),r&&(0,k.jsx)(A,{...v,y:`value`,innerRadius:i/100}),e===`PolarAreaChart`&&(0,k.jsx)(j,{...v,y:`value`}),u&&(0,k.jsxs)(`output`,{children:[`Selected `,u.kind===`point`?g[u.index]?.category:u.series]})]})}),(0,k.jsx)(`h2`,{children:`Properties`}),(0,k.jsx)(m,{rows:[...D,{name:`data, x, y`,type:`readonly T[], Accessor<T, V>`,description:`Pass a unique category and a nonnegative quantity. The table keeps null measurements.`},...n?[{name:`series, yDomain`,type:`readonly ChartSeries<T>[], [0, maximum]`,description:`Use comparable units and one shared zero-based domain. Missing dimensions interrupt the outline.`}]:[],...r?[{name:`innerRadius`,type:`number (0–0.9)`,description:`Set the hole as a fraction of radius. DonutChart defaults to 0.6. Angles represent shares of known values.`}]:[],...!r&&!n?[{name:`yDomain`,type:`[0, maximum]`,description:`Set a common maximum across figures. Null and zero values have no painted sector, and keep their angular slot.`}]:[],{name:`selection, onSelectionChange, onActivate`,type:`GraphicSelection | null, callbacks`,description:`Inspect a sector or vertex by pointer or keyboard. Events carry the original row index.`}]}),(0,k.jsx)(`a`,{href:`/graphics-api/`,children:`Graphics API and installation`})]})}var Ce=w(T(`heat-shelf`).gradient,`halftone`),$=e=>e.map(e=>({label:e,value:e}));function we(e){return e===`BarChart`?{orientation:`horizontal`}:e===`Histogram`?{bins:5}:e===`Heatmap`?{colourScale:`diverging`}:{}}var Te={bins:`Requested bin count.`,orientation:`Vertical or horizontal bars.`,colourScale:`Sequential or diverging colour scale.`};function Ee({name:e}){let[t,n]=(0,O.useState)(`Precision`),[r,i]=(0,O.useState)(`ready`),[a,o]=(0,O.useState)(null),s=re[e],c=[`BarChart`,`Histogram`,`BandChart`,`AreaChart`].includes(e),[l,u]=(0,O.useState)(!1),d=e===`BandChart`||e===`IntervalPlot`,f=we(e),g=E.find(t=>t.name===e),v={title:`Water temperature`,source:`Synthetic bench readings`,data:_,x:`hour`,xLabel:`Hour`,unit:`°C`},y=d?{low:`low`,high:`high`}:{},b=[{name:`Inlet`,y:`inlet`,...y},{name:`Outlet`,y:`outlet`,...d&&{low:e=>e.outlet-1,high:e=>e.outlet+2}}],x=d?` low="low" high="high"`:``,C=d?`, low:"low", high:"high"`:``,w=d?`, low:r=>r.outlet-1, high:r=>r.outlet+2`:``,T=n=>{let i=n&&r===`empty`?[]:_,a=[`"use client";`,...n?[`import { useState } from "react";`,`import type { GraphicSelection } from "@alien6-studio/elea-graphics/react";`]:[],`import { ${e} } from "@alien6-studio/elea-graphics/react";`,...n&&l?[`import { FieldPaint } from "@alien6-studio/elea-graphics/fields";`,`import { getComposition } from "@alien6-studio/elea-tokens/fields/collection";`,`import { withPattern } from "@alien6-studio/elea-tokens/fields";`,`const material = withPattern(getComposition("heat-shelf")!.gradient, "halftone");`]:[],`import "@alien6-studio/elea-graphics/styles.css";`,``,`const data: { hour:number; inlet:number; outlet:number; low:number; high:number }[] = [`,...i.map(e=>`  `+JSON.stringify(e)+`,`),`];`,``,`export function Temperature() {`,...n?[`  const [selection, select] = useState<GraphicSelection | null>(null);`]:[],`  return <${e} title="Water temperature" source="Synthetic bench readings"`,`    data={data} x="hour" xLabel="Hour" unit="°C"`,n?`    series={[`:`    y="inlet"`+x];return n&&a.push(`      {name:"Inlet", y:"inlet"`+C+`},`,`      {name:"Outlet", y:"outlet"`+w+`},`,`    ]}`,`    expression="${t}" status="${r===`empty`?`ready`:r}"`,...Object.entries(f).map(([e,t])=>`    `+e+`={`+JSON.stringify(t)+`}`),...l?[`    fill={<FieldPaint field={material} resolution={32} />}`]:[],`    selection={selection} onSelectionChange={select}`),[...a,`  />;`,`}`].join(`
`)};return(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(`h1`,{children:e}),(0,k.jsx)(`p`,{className:`lead`,children:g.summary}),(0,k.jsx)(h,{title:`Single series`,code:T(!1),children:(0,k.jsx)(s,{...v,y:`inlet`,...y})}),(0,k.jsx)(h,{title:`Series and presentation`,code:T(!0),children:(0,k.jsxs)(`div`,{className:`catalog-stack`,children:[(0,k.jsx)(p,{label:`Expression`,value:t,options:$(S),onChange:e=>n(e)}),(0,k.jsx)(p,{label:`Data state`,value:r,options:$([`ready`,`loading`,`partial`,`empty`,`error`]),onChange:e=>i(e)}),c&&(0,k.jsxs)(`label`,{children:[(0,k.jsx)(`input`,{type:`checkbox`,checked:l,onChange:e=>u(e.currentTarget.checked)}),` `,`Use a printed field`]}),(0,k.jsx)(s,{...v,data:r===`empty`?[]:_,series:b,...f,...l&&{fill:(0,k.jsx)(ae,{field:Ce,resolution:32})},expression:t,status:r===`empty`?`ready`:r,selection:a,onSelectionChange:o}),a&&(0,k.jsxs)(`output`,{children:[`Selected `,a.series,a.kind===`point`&&` · row `+(a.index+1)]})]})}),e===`Heatmap`&&(0,k.jsx)(ie,{}),(0,k.jsx)(`h2`,{children:`Properties`}),(0,k.jsx)(m,{rows:[...D,{name:`data, x, y`,type:`readonly T[], Accessor<T, V>`,description:`Pass property names or typed (row, index) functions. A Date selects a UTC scale.`},{name:`series`,type:`readonly ChartSeries<T>[]`,description:`Give each measure a unique name and a y accessor. Interval series also take low and high.`},{name:`title, source, unit`,type:`string`,description:`Name the graphic and its units. Source identifies the data provenance.`},{name:`expression`,type:`Precision | Editorial | Instrument`,description:`Change axis rules and mark treatment. Data and scales are shared.`},{name:`formatX, formatValue`,type:`(value) => string`,description:`Control tick and tooltip formatting. Values exposes exact observations.`},{name:`selection, onSelectionChange, onActivate`,type:`GraphicSelection | null, callbacks`,description:`Control the chosen point, bin or series. Enter activates and Space selects.`},{name:`hiddenSeries, onHiddenSeriesChange`,type:`readonly string[], callback`,description:`Keep legend visibility in application state.`},{name:`annotations, status, message`,type:`Annotation[], status, string`,description:`Label a coordinate, announce pending or partial data, or display an error.`},...Object.keys(f).map(e=>({name:e,type:e===`bins`?`number`:`string`,description:Te[e]}))]}),(0,k.jsxs)(`p`,{children:[(0,k.jsx)(`a`,{href:`/graphics-api/`,children:`Graphics API and installation`}),` ·`,` `,(0,k.jsx)(`a`,{href:`#/ui/graphics-products`,children:`Product examples`})]})]})}function De({slug:e}){if(e===`graphics-products`)return(0,k.jsxs)(k.Fragment,{children:[(0,k.jsx)(`h1`,{children:`Graphics in products`}),(0,k.jsx)(h,{title:`Financial dashboard`,code:ge,children:(0,k.jsx)(se,{})}),(0,k.jsx)(h,{title:`Scientific publication`,code:_e,children:(0,k.jsx)(le,{})}),(0,k.jsx)(h,{title:`Monitoring console`,code:ve,children:(0,k.jsx)(he,{})})]});let t=E.find(t=>t.slug===e).name;return t===`PieChart`||t===`RadarChart`||t===`PolarAreaChart`?(0,k.jsx)(Se,{name:t},e):(0,k.jsx)(Ee,{name:t},e)}export{De as default};