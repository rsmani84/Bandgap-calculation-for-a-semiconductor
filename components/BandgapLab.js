 "use client";

import { useMemo, useState } from "react";

const MATERIALS = {
  ZnO: { label: "Zinc oxide (ZnO)", eg: 3.30, type: "direct", note: "Commonly treated as a direct-gap semiconductor." },
  TiO2: { label: "Titanium dioxide (TiO₂, anatase model)", eg: 3.20, type: "indirect", note: "Anatase is commonly discussed as an indirect-gap material; reported optical edges vary." },
  SnO2: { label: "Tin dioxide (SnO₂)", eg: 3.60, type: "direct", note: "Often modelled as a direct optical transition in introductory exercises." },
  CdS: { label: "Cadmium sulfide (CdS)", eg: 2.42, type: "direct", note: "A visible-light-absorbing semiconductor. Real CdS requires appropriate hazardous-material controls." }
};

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

function makeData(material, transition, run) {
  const eg = MATERIALS[material].eg;
  const points = [];
  // Deterministic small variation: the same run gives reproducible data.
  for (let i = 0; i <= 110; i++) {
    const wavelength = 800 - i * 5; // 800 to 250 nm
    const energy = 1240 / wavelength;
    const excess = Math.max(0, energy - eg);
    const noise = 1 + 0.018 * Math.sin(i * 1.71 + run * 0.73) + 0.009 * Math.cos(i * 0.47 + run);
    let alpha;
    if (transition === "direct") {
      alpha = (excess > 0 ? Math.sqrt(excess) * 95000 : 0) / Math.max(energy, 0.1);
    } else {
      alpha = (excess > 0 ? excess * excess * 95000 : 0) / Math.max(energy, 0.1);
    }
    alpha = Math.max(0, alpha * noise + 110);
    const tauc = transition === "direct"
      ? Math.pow(alpha * energy, 2)
      : Math.sqrt(alpha * energy);
    points.push({ wavelength, energy, alpha, tauc });
  }
  return points.sort((a, b) => a.energy - b.energy);
}

function linearFit(points, transition, egReference) {
  // Fit the rising edge, avoiding the immediate onset and high-energy curvature.
  const lo = egReference + 0.12;
  const hi = egReference + 0.62;
  const selected = points.filter(p => p.energy >= lo && p.energy <= hi);
  if (selected.length < 3) return { slope: 0, intercept: 0, eg: egReference, selected };
  const xs = selected.map(p => p.energy);
  const ys = selected.map(p => p.tauc);
  const mx = xs.reduce((a,b)=>a+b,0)/xs.length;
  const my = ys.reduce((a,b)=>a+b,0)/ys.length;
  const slope = xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0) / xs.reduce((s,x)=>s+(x-mx)**2,0);
  const intercept = my - slope * mx;
  return { slope, intercept, eg: -intercept / slope, selected };
}

function Graph({ points, fit, title, yLabel }) {
  const W = 760, H = 330, L = 66, R = 18, T = 24, B = 52;
  const xs = points.map(p => p.energy);
  const ys = points.map(p => p.tauc);
  const xmin = Math.min(...xs), xmax = Math.max(...xs);
  const ymax = Math.max(...ys) * 1.08 || 1;
  const X = x => L + (x - xmin) / (xmax - xmin) * (W - L - R);
  const Y = y => H - B - y / ymax * (H - T - B);
  const path = points.map((p,i)=>`${i===0?"M":"L"} ${X(p.energy).toFixed(2)} ${Y(p.tauc).toFixed(2)}`).join(" ");
  const fitStart = fit.selected.length ? fit.selected[0].energy : xmin;
  const fitEnd = fit.selected.length ? fit.selected[fit.selected.length-1].energy : xmax;
  const fitY = x => fit.slope*x + fit.intercept;
  return (
    <div className="graph-wrap">
      <div className="graph-heading"><strong>{title}</strong><span>{yLabel}</span></div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="graph">
        {[0,1,2,3,4].map(i => {
          const y = T + i*(H-T-B)/4;
          return <g key={i}><line x1={L} x2={W-R} y1={y} y2={y} className="gridline"/><text x={L-10} y={y+4} textAnchor="end" className="tick">{(ymax*(4-i)/4).toExponential(1)}</text></g>;
        })}
        {[0,1,2,3,4,5].map(i => {
          const x = L + i*(W-L-R)/5;
          const val = xmin + i*(xmax-xmin)/5;
          return <g key={i}><line x1={x} x2={x} y1={T} y2={H-B} className="gridline"/><text x={x} y={H-B+22} textAnchor="middle" className="tick">{val.toFixed(1)}</text></g>;
        })}
        <path d={path} className="data-line"/>
        {fit.selected.length > 1 && <line x1={X(fitStart)} y1={Y(fitY(fitStart))} x2={X(fitEnd)} y2={Y(fitY(fitEnd))} className="fit-line"/>}
        <line x1={L} x2={W-R} y1={H-B} y2={H-B} className="axis"/>
        <line x1={L} x2={L} y1={T} y2={H-B} className="axis"/>
        <text x={(L+W-R)/2} y={H-8} textAnchor="middle" className="axis-label">Photon energy, hν (eV)</text>
        <text transform={`translate(17 ${(T+H-B)/2}) rotate(-90)`} textAnchor="middle" className="axis-label">Tauc function (a.u.)</text>
      </svg>
      <div className="legend"><span><i className="legend-data"/>Simulated data</span><span><i className="legend-fit"/>Linear fit region</span></div>
    </div>
  );
}

export default function BandgapLab() {
  const [material, setMaterial] = useState("ZnO");
  const [transition, setTransition] = useState("direct");
  const [run, setRun] = useState(1);
  const [student, setStudent] = useState("");
  const [roll, setRoll] = useState("");
  const [quiz, setQuiz] = useState(["","",""]);
  const [submitted, setSubmitted] = useState(false);
  const points = useMemo(() => makeData(material, transition, run), [material, transition, run]);
  const fit = useMemo(() => linearFit(points, transition, MATERIALS[material].eg), [points, transition, material]);
  const observedEg = clamp(fit.eg, 0, 10);
  const answers = ["The minimum energy needed for the relevant optical transition", "1240 divided by wavelength in nm", "An appropriate linear region extrapolated to the photon-energy axis"];
  const questions = [
    { q: "What does the optical band gap represent?", opts: ["The minimum energy needed for the relevant optical transition", "The mass of an electron", "The sample thickness"], correct: 0 },
    { q: "Which expression gives photon energy in eV when wavelength is in nm?", opts: ["1240 × wavelength", "1240 ÷ wavelength", "Wavelength ÷ 1240"], correct: 1 },
    { q: "How is Eg estimated from a Tauc plot?", opts: ["Read the highest y-value", "Take the average wavelength", "Extrapolate an appropriate linear region to the photon-energy axis"], correct: 2 }
  ];
  const score = questions.reduce((s,q,i)=>s+(Number(quiz[i])===q.correct?1:0),0);

  function downloadCSV() {
    const rows = [["Wavelength_nm","Photon_energy_eV","Simulated_absorption_coefficient_a.u.","Tauc_value"], ...points.map(p=>[p.wavelength.toFixed(1),p.energy.toFixed(4),p.alpha.toFixed(4),p.tauc.toFixed(4)])];
    const csv = rows.map(r=>r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=`${material}_${transition}_simulated_data.csv`; a.click(); URL.revokeObjectURL(url);
  }

  return (
    <main className="shell">
      <header className="hero">
        <div className="eyebrow">CHEMISTRY • VIRTUAL PRACTICAL</div>
        <h1>Semiconductor<br/><span>Band Gap Laboratory</span></h1>
        <p>Optical band gap determination using simulated spectral data and the Tauc plot method.</p>
        <div className="hero-tags"><span>iPad ready</span><span>No instrument required</span><span>No student login</span></div>
      </header>

      <section className="notice"><strong>Teaching simulation:</strong> This practical uses generated data, not an actual UV–Visible or diffuse-reflectance measurement. The fitted value is an estimate from this model dataset.</section>

      <section className="panel">
        <div className="section-title"><span className="step">01</span><div><h2>Student details</h2><p>Optional details for the practical record.</p></div></div>
        <div className="two-col">
          <label>Student name<input value={student} onChange={e=>setStudent(e.target.value)} placeholder="Enter your name"/></label>
          <label>Register / roll number<input value={roll} onChange={e=>setRoll(e.target.value)} placeholder="Enter roll number"/></label>
        </div>
      </section>

      <section className="panel">
        <div className="section-title"><span className="step">02</span><div><h2>Experiment setup</h2><p>Select a model semiconductor and transition type.</p></div></div>
        <div className="two-col">
          <label>Semiconductor material
            <select value={material} onChange={e=>setMaterial(e.target.value)}>
              {Object.entries(MATERIALS).map(([key,m])=><option key={key} value={key}>{m.label}</option>)}
            </select>
          </label>
          <label>Optical transition model
            <select value={transition} onChange={e=>setTransition(e.target.value)}>
              <option value="direct">Direct allowed</option>
              <option value="indirect">Indirect allowed</option>
            </select>
          </label>
        </div>
        <div className="material-note"><strong>Model note:</strong> {MATERIALS[material].note} Reference Eg built into this teaching dataset: {MATERIALS[material].eg.toFixed(2)} eV. The student should estimate the value from the graph rather than copy the reference.</div>
        <button className="primary" onClick={()=>{setRun(r=>r+1);setSubmitted(false);}}>Generate new simulated dataset ↻</button>
        <p className="small muted">Dataset run {run}. The generated dataset is reproducible during this page session.</p>
      </section>

      <section className="panel">
        <div className="section-title"><span className="step">03</span><div><h2>Principle and calculations</h2><p>Use the wavelength to calculate photon energy.</p></div></div>
        <div className="formula">hν (eV) = 1240 / λ (nm)</div>
        <p>For a direct allowed transition, plot (αhν)² against hν. For an indirect allowed transition, plot (αhν)<sup>1/2</sup> against hν.</p>
        <div className="formula">{transition==="direct" ? "(αhν)² = A(hν − Eg)" : "(αhν)¹ᐟ² = A(hν − Eg)"}</div>
        <div className="callout">The absorption coefficient α in this simulation is in arbitrary model units. The graph is intended to teach the Tauc procedure; it is not calibrated experimental spectroscopy data.</div>
        <button className="secondary" onClick={downloadCSV}>Download simulated data (CSV)</button>
      </section>

      <section className="panel">
        <div className="section-title"><span className="step">04</span><div><h2>Interactive Tauc plot</h2><p>Inspect the simulated data and fitted linear region.</p></div></div>
        <Graph points={points} fit={fit} title={`${material} — ${transition} Tauc plot`} yLabel={transition==="direct" ? "(αhν)²" : "(αhν)¹ᐟ²"}/>
        <div className="result-grid">
          <div><span>Estimated band gap</span><strong>{observedEg.toFixed(3)} eV</strong></div>
          <div><span>Model reference value</span><strong>{MATERIALS[material].eg.toFixed(2)} eV</strong></div>
          <div><span>Photon energy at 400 nm</span><strong>{(1240/400).toFixed(3)} eV</strong></div>
        </div>
        <p className="small muted">For teaching, compare the fitted estimate with the model reference. In research, the fit interval must be justified from the measured spectrum and transition physics.</p>
      </section>

      <section className="panel">
        <div className="section-title"><span className="step">05</span><div><h2>Knowledge check</h2><p>Answer these three questions.</p></div></div>
        {questions.map((q,i)=><fieldset className="question" key={i}><legend>{i+1}. {q.q}</legend>{q.opts.map((o,j)=><label className="radio" key={j}><input type="radio" name={`q${i}`} checked={quiz[i]===String(j)} onChange={()=>{setQuiz(old=>old.map((v,k)=>k===i?String(j):v));setSubmitted(false);}}/>{o}</label>)}</fieldset>)}
        <button className="primary" onClick={()=>setSubmitted(true)} disabled={quiz.some(v=>v==="")}>Submit answers</button>
        {submitted && <div className="score">Your score: <strong>{score} / 3</strong></div>}
      </section>

      <section className="panel record">
        <div className="section-title"><span className="step">06</span><div><h2>Practical record</h2><p>Print or save this page as PDF from your browser.</p></div></div>
        <div className="record-lines">
          <p><strong>Experiment:</strong> Determination of optical band gap using a simulated Tauc plot.</p>
          <p><strong>Student:</strong> {student || "Not entered"} &nbsp; <strong>Roll no.:</strong> {roll || "Not entered"}</p>
          <p><strong>Material:</strong> {MATERIALS[material].label}</p>
          <p><strong>Transition:</strong> {transition==="direct"?"Direct allowed":"Indirect allowed"}</p>
          <p><strong>Estimated band gap:</strong> {observedEg.toFixed(3)} eV</p>
          <p><strong>Model reference:</strong> {MATERIALS[material].eg.toFixed(2)} eV</p>
          <p><strong>Conclusion:</strong> The estimated optical band gap from the simulated Tauc plot is {observedEg.toFixed(3)} eV.</p>
        </div>
        <button className="primary" onClick={()=>window.print()}>Print / Save practical record as PDF</button>
      </section>

      <footer>Semiconductor Virtual Laboratory • Educational simulation • Verify all scientific interpretations against experimental data.</footer>
    </main>
  );
}
