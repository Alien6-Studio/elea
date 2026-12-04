import{t as e}from"./react-dUUHd22H.js";import{t}from"./CodeBlock-YEvAmXq3.js";import{t as n}from"./jsx-runtime-VKQTiEoD.js";var r=e(),i=`import type { ReactNode } from "react";

/** Icons an application brings from its own icon set. */
function Icon({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function TrashIcon() {
  return (
    <Icon>
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </Icon>
  );
}

export function CheckIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </Icon>
  );
}

export function PlusIcon() {
  return (
    <Icon>
      <path d="M12 5v14M5 12h14" />
    </Icon>
  );
}

export function InfoIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.5v.5" />
    </Icon>
  );
}

export function ArchiveIcon() {
  return (
    <Icon>
      <path d="M4 4h16v5H4zM6 9v11h12V9m-8 4h4" />
    </Icon>
  );
}
`,a=n(),o=(0,r.createContext)(``);function s(e){return e.toLowerCase().replaceAll(/[^a-z0-9]+/g,`-`).replaceAll(/(?:^-)|(?:-$)/g,``)}function c(e,t){let[n,r]=e.split(`?`);return`${n}/${t}${r?`?`+r:``}`}function l(e){e.tagName===`SUMMARY`&&e.parentElement instanceof HTMLDetailsElement&&(e.parentElement.open=!0),e.focus({preventScroll:!0}),e.scrollIntoView({block:`start`})}var u={copy:`Copy code`,copied:`Copied`,selected:`Code selected. Use your copy shortcut.`,failed:`Select the code and copy it manually.`};function d({title:e,id:n,description:d,children:f,code:p,files:m=[]}){let h=(0,r.useContext)(o),g=n??(e&&s(e)),[_,v]=(0,r.useState)(0),y=`from "../icons"`,b=p.includes(y),x=b?p.replace(y,`from "./icons"`):p,S=b?[...m,{name:`icons.tsx`,code:i,language:`tsx`}]:m,C=(0,a.jsxs)(`details`,{className:`catalog-source`,onToggle:e=>{e.currentTarget.open||v(e=>e+1)},children:[(0,a.jsx)(`summary`,{children:`View code`}),(0,a.jsx)(t,{code:x.trim(),"aria-label":`${e??`Example`} source`,copyLabels:u},_),S.map(e=>(0,a.jsxs)(`div`,{className:`catalog-source__file`,children:[(0,a.jsx)(`h3`,{children:e.name}),(0,a.jsx)(t,{code:e.code.trim(),language:e.language,"aria-label":e.name,copyLabels:{...u,copy:`Copy ${e.name}`}})]},`${_}-${e.name}`))]});return(0,a.jsxs)(`section`,{className:`demo`,children:[e&&(0,a.jsx)(`h2`,{className:`demo__title`,id:g,tabIndex:-1,children:h&&g?(0,a.jsx)(`a`,{href:c(h,g),onClick:e=>{e.currentTarget.hash===location.hash&&l(e.currentTarget.parentElement)},children:e}):e}),d&&(0,a.jsx)(`p`,{className:`demo__description`,children:d}),(0,a.jsx)(`div`,{className:`demo__stage`,children:typeof f==`function`?f(C):f}),typeof f!=`function`&&C]})}function f({rows:e,parts:t=!1}){return(0,a.jsx)(`div`,{className:`catalog-props`,role:`region`,"aria-label":t?`Component parts`:`Component props`,tabIndex:0,children:(0,a.jsxs)(`table`,{className:`props`,children:[(0,a.jsx)(`thead`,{children:(0,a.jsxs)(`tr`,{children:[(0,a.jsx)(`th`,{scope:`col`,children:t?`Part`:`Prop`}),(0,a.jsx)(`th`,{scope:`col`,children:t?`Props`:`Type`}),(0,a.jsx)(`th`,{scope:`col`,children:`Default`}),(0,a.jsx)(`th`,{scope:`col`,children:`Description`})]})}),(0,a.jsx)(`tbody`,{children:e.map(e=>(0,a.jsxs)(`tr`,{children:[(0,a.jsx)(`th`,{scope:`row`,children:(0,a.jsx)(`code`,{children:e.name})}),(0,a.jsx)(`td`,{children:(0,a.jsx)(`code`,{children:e.type})}),(0,a.jsx)(`td`,{children:e.defaultValue?(0,a.jsx)(`code`,{children:e.defaultValue}):`—`}),(0,a.jsx)(`td`,{children:e.description})]},e.name))})]})})}export{c as a,u as i,o as n,s as o,f as r,l as s,d as t};