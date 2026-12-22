"use client";

import { useMemo, useState } from "react";

// Approximate bulk optical-gap values and size coefficients are teaching-model
// parameters only. They are not a substitute for material-specific measurements.
const MATERIALS = [
  ["ZnO","Zinc oxide (ZnO)",3.30,"direct",1.8,"Common direct-gap oxide semiconductor."],
  ["TiO2","Titanium dioxide (TiO₂, anatase)",3.20,"indirect",1.2,"Anatase teaching model; optical edge depends on phase and method."],
  ["SnO2","Tin dioxide (SnO₂)",3.60,"direct",1.0,"Transparent conducting oxide."],
  ["CdS","Cadmium sulfide (CdS)",2.42,"direct",2.0,"Visible-light semiconductor; data-only simulation, no chemical handling."],
  ["CdSe","Cadmium selenide (CdSe)",1.74,"direct",2.4,"Visible/near-IR semiconductor; data-only simulation."],
  ["ZnS","Zinc sulfide (ZnS)",3.68,"direct",1.5,"Wide-gap II–VI semiconductor."],
  ["ZnSe","Zinc selenide (ZnSe)",2.70,"direct",1.8,"II–VI semiconductor."],
  ["GaN","Gallium nitride (GaN)",3.40,"direct",1.1,"Wide-gap III–V semiconductor."],
  ["GaAs","Gallium arsenide (GaAs)",1.42,"direct",2.2,"III–V semiconductor; illustrative optical-gap value."],
  ["InP","Indium phosphide (InP)",1.35,"direct",2.0,"III–V semiconductor."],
  ["In2O3","Indium oxide (In₂O₃)",2.90,"direct",1.0,"Transparent conducting oxide; reported values vary."],
  ["WO3","Tungsten trioxide (WO₃)",2.70,"indirect",1.1,"Transition-metal oxide; phase-dependent optical response."],
  ["Fe2O3","Hematite (α-Fe₂O₃)",2.10,"indirect",0.8,"Iron oxide; optical transitions can be complex."],
  ["CuO","Copper(II) oxide (CuO)",1.50,"indirect",0.9,"Narrow-gap transition-metal oxide."],
  ["Cu2O","Copper(I) oxide (Cu₂O)",2.10,"direct",1.3,"Cuprous oxide semiconductor."],
  ["NiO","Nickel oxide (NiO)",3.60,"indirect",0.7,"Wide-gap oxide; defect and charge-transfer effects matter."],
  ["Co3O4","Cobalt oxide (Co₃O₄)",1.60,"indirect",0.8,"Mixed-valence oxide; optical response is complex."],
  ["MoS2","Molybdenum disulfide (MoS₂)",1.80,"direct",2.5,"Layer number strongly affects the optical gap; size model is illustrative."],
  ["WS2","Tungsten disulfide (WS₂)",2.00,"direct",2.3,"Layer number strongly affects the optical gap; size model is illustrative."],
  ["MoSe2","Molybdenum diselenide (MoSe₂)",1.55,"direct",2.2,"Layer number strongly affects the optical gap; size model is illustrative."],
  ["WSe2","Tungsten diselenide (WSe₂)",1.65,"direct",2.1,"Layer number strongly affects the optical gap; size model is illustrative."],
  ["ZnTe","Zinc telluride (ZnTe)",2.26,"direct",1.8,"II–VI semiconductor."],
  ["CdTe","Cadmium telluride (CdTe)",1.50,"direct",2.2,"II–VI semiconductor; data-only simulation."],
  ["PbS","Lead sulfide (PbS)",0.41,"direct",3.2,"Narrow-gap semiconductor; size effects can be strong."],
  ["PbSe","Lead selenide (PbSe)",0.27,"direct",3.0,"Narrow-gap semiconductor; size effects can be strong."],
  ["Si","Silicon (Si)",1.12,"indirect",1.4,"Indirect-gap elemental semiconductor."],
  ["Ge","Germanium (Ge)",0.66,"indirect",1.6,"Indirect-gap elemental semiconductor."],
  ["Al2O3","Aluminium oxide (Al₂O₃; wide-gap reference)",8.80,"indirect",0.2,"Included as a wide-gap reference; simulated spectrum is schematic."],
  ["CeO2","Cerium dioxide (CeO₂)",3.10,"indirect",0.8,"Oxide semiconductor; defect chemistry affects measured values."],
  ["Bi2S3","Bismuth sulfide (Bi₂S₃)",1.30,"indirect",1.7,"Narrow-gap chalcogenide semiconductor."]
].map(([id,label,eg,type,sizeCoeff,note])=>({id,label,eg,type,sizeCoeff,note}));
const SIZES = [5, 10, 20, 30, 40, 60, 80, 100];
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const getMaterial = id => MATERIALS.find(m => m.id === id) || MATERIALS[0];
function sizeAdjustedGap(m, size) { return m.eg + m.sizeCoeff / (size * size); }

function makeData(material, transition, run, size) {
  const eg = sizeAdjustedGap(material, size);
  const points = [];
  for (let i = 0; i <= 150; i++) {
    const wavelength = 1200 - i * 6; // 1200 to 300 nm
    const energy = 1240 / wavelength;
    const excess = Math.max(0, energy - eg);
    const noise = 1 + 0.012 * Math.sin(i * 1.71 + run * 0.73) + 0.006 * Math.cos(i * 0.47 + run);
    let alpha = transition === "direct"
      ? (excess > 0 ? Math.sqrt(excess) * 95000 : 0) / Math.max(energy, 0.1)
      : (excess > 0 ? excess * excess * 95000 : 0) / Math.max(energy, 0.1);
    alpha = Math.max(0, alpha * noise + 110);
    const tauc = transition === "direct" ? Math.pow(alpha * energy, 2) : Math.sqrt(alpha * energy);
    points.push({ wavelength, energy, alpha, tauc });
  }
  return points.sort((a,b)=>a.energy-b.energy);
}
function linearFit(points, egReference) {
  const selected = points.filter(p => p.energy >= egReference + 0.12 && p.energy <= egReference + 0.62);
  if (selected.length < 3) return { slope: 0, intercept: 0, eg: egReference, selected };
  const xs=selected.map(p=>p.energy), ys=selected.map(p=>p.tauc);
  const mx=xs.reduce((a,b)=>a+b,0)/xs.length, my=ys.reduce((a,b)=>a+b,0)/ys.length;
  const slope=xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0)/xs.reduce((s,x)=>s+(x-mx)**2,0);
  const intercept=my-slope*mx;
  return {slope,intercept,eg:-intercept/slope,selected};
}
function Graph({points,fit,title,yLabel}) {
  const W=760,H=330,L=66,R=18,T=24,B=52;
  const xs=points.map(p=>p.energy), ys=points.map(p=>p.tauc);
  const xmin=Math.min(...xs),xmax=Math.max(...xs),ymax=Math.max(...ys)*1.08||1;
  const X=x=>L+(x-xmin)/(xmax-xmin)*(W-L-R),Y=y=>H-B-y/ymax*(H-T-B);
  const path=points.map((p,i)=>`${i===0?"M":"L"} ${X(p.energy).toFixed(2)} ${Y(p.tauc).toFixed(2)}`).join(" ");
  const fitStart=fit.selected.length?fit.selected[0].energy:xmin,fitEnd=fit.selected.length?fit.selected[fit.selected.length-1].energy:xmax;
  const fitY=x=>fit.slope*x+fit.intercept;
  return <div className="graph-wrap"><div className="graph-heading"><strong>{title}</strong><span>{yLabel}</span></div><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="graph">
    {[0,1,2,3,4].map(i=>{const y=T+i*(H-T-B)/4;return <g key={i}><line x1={L} x2={W-R} y1={y} y2={y} className="gridline"/><text x={L-10} y={y+4} textAnchor="end" className="tick">{(ymax*(4-i)/4).toExponential(1)}</text></g>;})}
    {[0,1,2,3,4,5].map(i=>{const x=L+i*(W-L-R)/5,val=xmin+i*(xmax-xmin)/5;return <g key={i}><line x1={x} x2={x} y1={T} y2={H-B} className="gridline"/><text x={x} y={H-B+22} textAnchor="middle" className="tick">{val.toFixed(1)}</text></g>;})}
    <path d={path} className="data-line"/>{fit.selected.length>1&&<line x1={X(fitStart)} y1={Y(fitY(fitStart))} x2={X(fitEnd)} y2={Y(fitY(fitEnd))} className="fit-line"/>}
    <line x1={L} x2={W-R} y1={H-B} y2={H-B} className="axis"/><line x1={L} x2={L} y1={T} y2={H-B} className="axis"/>
    <text x={(L+W-R)/2} y={H-8} textAnchor="middle" className="axis-label">Photon energy, hν (eV)</text><text transform={`translate(17 ${(T+H-B)/2}) rotate(-90)`} textAnchor="middle" className="axis-label">Tauc function (a.u.)</text>
  </svg><div className="legend"><span><i className="legend-data"/>Simulated data</span><span><i className="legend-fit"/>Linear fit region</span></div></div>;
}

export default function BandgapLab() {
  const [materialId,setMaterialId]=useState("ZnO"),[size,setSize]=useState(10),[transition,setTransition]=useState("direct");
  const [run,setRun]=useState(1),[student,setStudent]=useState(""),[roll,setRoll]=useState(""),[quiz,setQuiz]=useState(["","",""]),[submitted,setSubmitted]=useState(false);
  const material=getMaterial(materialId), referenceEg=sizeAdjustedGap(material,size);
  const points=useMemo(()=>makeData(material,transition,run,size),[material,transition,run,size]);
  const fit=useMemo(()=>linearFit(points,referenceEg),[points,referenceEg]);
  const observedEg=clamp(fit.eg,0,12);
  const questions=[
    {q:"What does the optical band gap represent?",opts:["Minimum energy for the relevant optical transition","Mass of an electron","Sample thickness"],correct:0},
    {q:"Which expression gives photon energy in eV when wavelength is in nm?",opts:["1240 × wavelength","1240 ÷ wavelength","Wavelength ÷ 1240"],correct:1},
    {q:"How is Eg estimated from a Tauc plot?",opts:["Read the highest y-value","Take average wavelength","Extrapolate a suitable linear region to the energy axis"],correct:2}
  ];
  const score=questions.reduce((s,q,i)=>s+(Number(quiz[i])===q.correct?1:0),0);
  function downloadCSV(){const rows=[["Wavelength_nm","Photon_energy_eV","Simulated_absorption_coefficient_a.u.","Tauc_value"],...points.map(p=>[p.wavelength.toFixed(1),p.energy.toFixed(4),p.alpha.toFixed(4),p.tauc.toFixed(4)])];const blob=new Blob([rows.map(r=>r.join(",")).join("\n")],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`${material.id}_${size}nm_${transition}_simulated_data.csv`;a.click();URL.revokeObjectURL(url);}
  function startExperiment(){document.getElementById("experiment")?.scrollIntoView({behavior:"smooth"});}
  return <main className="shell" id="home">
    <header className="hero">
      <div className="institution-row"><div className="logo-placeholder" aria-label="SRM Institute of Science and Technology logo placeholder">SRM</div><div><strong>SRM Institute of Science and Technology</strong><span>Tiruchirappalli • Division of Chemistry</span></div></div>
      <div className="eyebrow">CHEMISTRY • VIRTUAL PRACTICAL</div><h1>Semiconductor<br/><span>Band Gap Laboratory</span></h1>
      <p>Computer-based practical for understanding optical band-gap estimation using simulated spectral data and the Tauc plot method.</p>
      <div className="hero-tags"><span>iPad ready</span><span>No UV–Visible instrument required</span><span>No student login</span></div>
      <button className="hero-button" onClick={startExperiment}>Go to experiment ↓</button>
    </header>

    <section className="panel home-intro"><div className="section-title"><span className="step">01</span><div><h2>About this virtual experiment</h2><p>Read the practical outline before beginning the simulation.</p></div></div>
      <div className="info-grid">
        <article><h3>Aim</h3><p>To estimate the optical band gap of selected semiconductor nanomaterials by analysing simulated absorption data and constructing a Tauc plot.</p></article>
        <article><h3>Scope</h3><p>Explore at least 30 semiconductor and metal-oxide materials at different nominal particle sizes. Compare direct and indirect transition models, observe the illustrative size-dependent shift, export data, and prepare a practical record.</p></article>
        <article><h3>Principle</h3><p>Photon energy is calculated using <b>hν = 1240/λ</b>, where hν is in eV and wavelength λ is in nm. The Tauc relation is used to estimate the optical absorption edge by extrapolating the suitable linear region to the photon-energy axis.</p><div className="formula">Direct: (αhν)² vs hν<br/>Indirect: (αhν)¹ᐟ² vs hν</div></article>
        <article><h3>Experimental procedure</h3><ol><li>Read the aim, scope and principle.</li><li>Open the experiment and enter optional student details.</li><li>Select one material, nominal particle size and transition model.</li><li>Generate the simulated spectral dataset and inspect the Tauc plot.</li><li>Identify the linear region and note the estimated band gap.</li><li>Download the CSV, complete the knowledge check and save the practical record as PDF.</li></ol></article>
      </div>
      <div className="notice inline-notice"><b>Important:</b> This is a teaching simulation. The generated data and size-dependent band-gap shifts are illustrative model outputs, not experimental measurements or certified literature values. Use measured UV–Visible/DRS data and material-specific models for research conclusions.</div>
      <button className="primary" onClick={startExperiment}>Start the experiment →</button>
    </section>

    <div className="experiment-heading" id="experiment"><div><div className="eyebrow dark">VIRTUAL EXPERIMENT</div><h2>Band-gap calculation workspace</h2><p>Follow the steps below to complete the practical.</p></div><a href="#home" className="home-link">↑ Back to home</a></div>
    <section className="panel"><div className="section-title"><span className="step">02</span><div><h2>Student details</h2><p>Optional details for your practical record.</p></div></div><div className="two-col"><label>Student name<input value={student} onChange={e=>setStudent(e.target.value)} placeholder="Enter your name"/></label><label>Register / roll number<input value={roll} onChange={e=>setRoll(e.target.value)} placeholder="Enter roll number"/></label></div></section>
    <section className="panel"><div className="section-title"><span className="step">03</span><div><h2>Material and experiment setup</h2><p>Select from 30 nanomaterial options and vary nominal particle size.</p></div></div>
      <div className="two-col"><label>Semiconductor / nanomaterial<select value={materialId} onChange={e=>setMaterialId(e.target.value)}>{MATERIALS.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}</select></label><label>Nominal particle size<select value={size} onChange={e=>setSize(Number(e.target.value))}>{SIZES.map(s=><option key={s} value={s}>{s} nm</option>)}</select></label><label>Optical transition model<select value={transition} onChange={e=>setTransition(e.target.value)}><option value="direct">Direct allowed</option><option value="indirect">Indirect allowed</option></select></label></div>
      <div className="material-note"><b>Material note:</b> {material.note}<br/><b>Illustrative bulk reference Eg:</b> {material.eg.toFixed(2)} eV &nbsp; | &nbsp;<b>Size-adjusted model Eg at {size} nm:</b> {referenceEg.toFixed(3)} eV. The size adjustment follows a simplified teaching expression and is not a validated quantum-confinement calculation.</div>
      <button className="primary" onClick={()=>{setRun(r=>r+1);setSubmitted(false);}}>Generate new simulated dataset ↻</button><p className="small muted">Dataset run {run}. Current selection: {material.label}, {size} nm, {transition} allowed.</p>
    </section>
    <section className="panel"><div className="section-title"><span className="step">04</span><div><h2>Principle and calculations</h2><p>Convert wavelength to photon energy and apply the selected Tauc relation.</p></div></div><div className="formula">hν (eV) = 1240 / λ (nm)</div><p>For a direct allowed transition, plot (αhν)² against hν. For an indirect allowed transition, plot (αhν)<sup>1/2</sup> against hν.</p><div className="formula">{transition==="direct"?"(αhν)² = A(hν − Eg)":"(αhν)¹ᐟ² = A(hν − Eg)"}</div><div className="callout">The simulated absorption coefficient α is expressed in arbitrary model units. The straight-line extrapolation is automated to demonstrate the method; in real analysis, the fit interval must be selected from the measured spectrum.</div></section>
    <section className="panel"><div className="section-title"><span className="step">05</span><div><h2>Simulated spectrum and Tauc plot</h2><p>Use the graph to estimate the optical band gap.</p></div></div><div className="toolbar"><button className="secondary" onClick={downloadCSV}>Download simulated data (CSV) ↓</button></div><Graph points={points} fit={fit} title={`${material.id} • ${size} nm • Tauc plot`} yLabel={transition==="direct"?"(αhν)²":"(αhν)¹ᐟ²"}/><div className="result-grid"><div><span>Estimated band gap</span><strong>{observedEg.toFixed(3)} eV</strong></div><div><span>Size-adjusted model reference</span><strong>{referenceEg.toFixed(3)} eV</strong></div><div><span>Photon energy at 400 nm</span><strong>{(1240/400).toFixed(3)} eV</strong></div></div><p className="small muted">Compare the graph estimate with the model reference. Do not report simulated values as experimental results.</p></section>
    <section className="panel"><div className="section-title"><span className="step">06</span><div><h2>Knowledge check</h2><p>Answer all three questions.</p></div></div>{questions.map((q,i)=><fieldset className="question" key={i}><legend>{i+1}. {q.q}</legend>{q.opts.map((o,j)=><label className="radio" key={j}><input type="radio" name={`q${i}`} checked={quiz[i]===String(j)} onChange={()=>{setQuiz(old=>old.map((v,k)=>k===i?String(j):v));setSubmitted(false);}}/>{o}</label>)}</fieldset>)}<button className="primary" onClick={()=>setSubmitted(true)} disabled={quiz.some(v=>v==="")}>Submit answers</button>{submitted&&<div className="score">Your score: <strong>{score} / 3</strong></div>}</section>
    <section className="panel record"><div className="section-title"><span className="step">07</span><div><h2>Practical record</h2><p>Print or save this page as PDF from your browser.</p></div></div><div className="record-lines"><p><b>Experiment:</b> Determination of optical band gap using a simulated Tauc plot.</p><p><b>Student:</b> {student||"Not entered"} &nbsp; <b>Roll no.:</b> {roll||"Not entered"}</p><p><b>Material:</b> {material.label}</p><p><b>Nominal particle size:</b> {size} nm</p><p><b>Transition:</b> {transition==="direct"?"Direct allowed":"Indirect allowed"}</p><p><b>Estimated band gap:</b> {observedEg.toFixed(3)} eV</p><p><b>Size-adjusted model reference:</b> {referenceEg.toFixed(3)} eV</p><p><b>Conclusion:</b> The estimated optical band gap from the simulated Tauc plot is {observedEg.toFixed(3)} eV.</p></div><button className="primary" onClick={()=>window.print()}>Print / Save practical record as PDF</button></section>
    <footer>Semiconductor Virtual Laboratory • SRM Institute of Science and Technology, Tiruchirappalli • Educational simulation only.</footer>
  </main>;
}
