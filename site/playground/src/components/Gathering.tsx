"use client";

import { useEffect, useRef, useState } from "react";
import { path } from "@alien6-studio/elea-graphics";
import { EditorialPage, EditorialSection } from "@alien6-studio/elea-ui/editorial";
import { bindReaderSteps, bindReaderToggle } from "@alien6-studio/elea-ui/editorial/reader";

const stocks = ["#f3c683", "#ffddd1", "#c5e0ac", "#efe8cf"];
const sheetAxis = { min: 1, max: stocks.length, step: 1, initial: 1 };
const graphite = "#282535";

function pagePair(sheet: number, reverse: boolean) {
  const first = 2 * sheet - 1;
  return reverse ? [first + 1, 16 - first] : [17 - first, first];
}

/** Seen end-on, all four folds meet at the spine. Open space separates their fore-edges. */
export function SpinePlate() {
  return <svg viewBox="0 0 640 420" role="img" aria-label="Four coloured bifolia fan out from a single stitched spine">
    {stocks.map((stock, i) => {
      const left = 41 + i * 36, top = 151 - i * 34, right = 599 - i * 25;
      const front = 94;
      const contour = `M${left} ${top} Q${148 + i * 15} ${top + 8} 314 255 Q450 ${106 - i * 22} ${right} ${top - 25}`;
      const returnEdge = `q-103 10 -${right - 314} ${280 - top} Q${148 + i * 15} ${top + front + 8} ${left} ${top + front}Z`;
      return <g key={stock} fill={stock} stroke={graphite} strokeWidth="2" strokeLinejoin="round">
        <path d={contour + "v" + front + returnEdge}/>
        <path d={contour} fill="none"/>
        <path d={path([[314,255],[314,349]])} fill="none"/>
      </g>;
    })}
    {[0, 1, 2].map(i => <path key={i} d={`M304 ${275 + 22*i}q8 11 20 -3`} fill="none" stroke="#b53a1a" strokeWidth="5" strokeLinecap="round"/>)}
  </svg>;
}

/** Imposition on the two faces of one sheet. Each spread is numbered in printing order. */
export function ImposedPlate({ sheet, reverse }: Readonly<{ sheet: number; reverse: boolean }>) {
  const [left, right] = pagePair(sheet, reverse);
  return <svg viewBox="0 0 640 350" role="img" aria-label={`Sheet ${sheet}, ${reverse ? "reverse" : "outer"} face, pages ${left} and ${right}`}>
    {stocks.slice(sheet).map((paper, i) =>
      <rect key={paper} x={32 + i * 9} y={31 + i * 9} width="556" height="252" fill={paper} stroke={graphite}/>)}
    <rect x="48" y="52" width="556" height="252" fill={stocks[sheet - 1]} stroke={graphite} strokeWidth="2"/>
    <path d={path([[326,52],[326,304]])} stroke={graphite} strokeDasharray="4 5"/>
    <rect x="319" y={64 + 53 * (sheet - 1)} width="14" height="47" fill="#993319"/>
    {[left, right].map((page, i) => <text key={i} x={187 + 278*i} y="222" textAnchor="middle" fill={graphite}
      fontFamily="Georgia, serif" fontSize="134" fontStyle="italic">{page}</text>)}
  </svg>;
}

export function Gathering() {
  const [sheet, setSheet] = useState(sheetAxis.initial);
  const [reverse, setReverse] = useState(false);
  const [ready, setReady] = useState(false);
  const previous = useRef<HTMLButtonElement>(null), next = useRef<HTMLButtonElement>(null), turn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const stopSteps = bindReaderSteps(previous.current!, next.current!, sheetAxis, setSheet);
    const stopTurn = bindReaderToggle(turn.current!, false, setReverse);
    setReady(true);
    return () => { stopSteps(); stopTurn(); };
  }, []);
  const [left, right] = pagePair(sheet, reverse);
  return <EditorialPage edition="gathering" aria-label="Gathering">
    <EditorialSection kind="opening" className="gathering-cover">
      <div><p className="gathering-note">Bindery / A section in four sheets</p>
        <h1>Gathering<i>.</i></h1></div>
      <SpinePlate/>
      <p className="gathering-intro">The first and last pages touch before anyone reads a word.</p>
    </EditorialSection>
    <EditorialSection kind="case-study" className="gathering-bench" id="pull-a-sheet">
      <figure><ImposedPlate sheet={sheet} reverse={reverse}/>
        <figcaption aria-live="polite">Sheet {sheet} of 4 · {reverse ? "reverse" : "outer"} face · pages {left} and {right}</figcaption></figure>
      <div><h2>Pull a sheet.</h2><p>Start at the wrapper and work towards the thread. Turn a sheet over to read the other face. The red register moves one place down the fold each time you change sheets.</p>
        <fieldset disabled={!ready}><legend>Read the gathering</legend>
          <button type="button" ref={previous} disabled={sheet === 1}>Previous sheet</button>
          <button type="button" ref={next} disabled={sheet === 4}>Next sheet</button>
          <button type="button" ref={turn} aria-pressed={reverse}>Turn the sheet</button>
        </fieldset></div>
    </EditorialSection>
    <EditorialSection kind="credits" className="gathering-close"><h2>At the stitch.</h2>
      <div><p>On the innermost sheet, pages 8 and 9 finally meet in reading order. Fold four sheets in half, nest them, number the pages, then pull the sheets apart to check the pairings.</p>
      <p className="gathering-note">Original diagrams · ELEA Studio. Folding reference · <a href="https://www.folger.edu/explore/shakespeare-in-print/diy-first-folio/">Folger Shakespeare Library</a>.</p></div>
    </EditorialSection>
  </EditorialPage>;
}
