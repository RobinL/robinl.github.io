import React, {useState} from 'react';
import './guide.css';

const fmt = (x,dp=1)=>x.toLocaleString('en-GB',{maximumFractionDigits:dp});
const ms = x=>fmt(x,x<1?3:x<10?2:x<100?1:0);
const seconds = x=>fmt(x/1000,x<10?4:x<1000?3:2);
const byThreads = (a,b)=>a.threads-b.threads;
const bestOf = (rows,key='ms')=>rows.reduce((a,b)=>a[key]<=b[key]?a:b);
function Select({name,opts,value,set}) {
  return <div className="fg-select" role="group" aria-label={name}>
    {Object.entries(opts).map(([k,v])=>
      <button key={k} type="button" aria-pressed={k===String(value)} onClick={()=>set(k)}>{v}</button>
    )}
  </div>;
}

export {Select, fmt, ms, seconds, bestOf, byThreads};

const timeScale=(best,worst)=>[
  [1,best,'#116353'],[1.10,'Within 10%','#afe3d2'],[1.25,'10–25%','#deeee7'],
  [1.5,'25–50%','#f6e6c7'],[2,'50–100%','#fac48e'],[Infinity,worst,'#e99067']
];
const scale=timeScale('Fastest','Over 100% slower');
const cpuTimeScale=timeScale('Least CPU time','Over 100% more');
const efficiencyScale=[
  [90,'90% or more','#116353'],[75,'75–89%','#afe3d2'],[60,'60–74%','#f6e6c7'],
  [40,'40–59%','#fac48e'],[20,'20–39%','#e99067'],[0,'Below 20%','#ad3835']
];

export default function ScalingMatrix({grid, label, column, metric, versioned=false, singlePass=false, download}) {
  const [cell,select]=useState([grid[0][0].query,64]);
  const selected=grid.find(line=>line[0].query===cell[0]) ?? grid[0];
  const point=selected.find(c=>c.threads===cell[1]) ?? selected.find(c=>c.threads===64) ?? selected[0];
  const baselineThreads=grid[0][0].threads;
  const isCpuTime=metric==='cpuTime';
  const comparison=isCpuTime?'cpuSeconds':'ms';
  const winner=bestOf(selected,comparison);
  const time=versioned?seconds:ms;
  const unit=versioned?'s':'ms';
  const isEfficiency=metric==='efficiency';
  const legend=isEfficiency?efficiencyScale:isCpuTime?cpuTimeScale:scale;
  return <>
    <div className="fg-caption">DuckDB threads</div>
    <div className="fg-line fg-head"><span>{column}</span>{grid[0].map(c=><span key={c.threads}>{c.threads}</span>)}</div>
    {grid.map(line=>{
      const best=bestOf(line,comparison)[comparison];
      const baseline=line[0].ms;
      const control=String(line[0].query).startsWith('native_');
      return <div key={line[0].query} className={'fg-line'+(control?' fg-control':'')}>
        <span>{label(line[0].query)}</span>
        {line.map(c=>{
          const ratio=c[comparison]/best;
          const speed=baseline/c.ms;
          const efficiency=Math.round(100*speed*baselineThreads/c.threads);
          const band=legend.findIndex(([limit])=>isEfficiency?efficiency>=limit:ratio<=limit);
          const colour=legend[band][2];
          const dark=band===0 || (isEfficiency && band===legend.length-1);
          const value=isCpuTime?fmt(c.cpuSeconds,c.cpuSeconds<1?3:c.cpuSeconds<100?2:c.cpuSeconds<1000?1:0):{
            ms:time(c.ms).replaceAll(',',''),
            cpu:fmt(c.cpus),
            ratio:ratio.toFixed(2)+'×',
            speed:speed.toFixed(2)+'×',
            efficiency:efficiency+'%'
          }[metric];
          return <button key={c.threads} type="button" aria-pressed={point===c}
            aria-label={label(line[0].query)+', '+c.threads+(c.threads===1?' thread, ':' threads, ')+time(c.ms)+' '+unit+', '+value+(isCpuTime?' CPU seconds':'')}
            style={{backgroundColor:colour,color:dark?'white':'#17344b'}}
            onClick={()=>select([c.query,c.threads])}>{value}</button>;
        })}
      </div>;
    })}
    <div className="fg-key">{legend.map(([,name,colour])=><span key={name}><i style={{backgroundColor:colour}}/>{name}</span>)}</div>
    <div className="fg-detail" aria-live="polite">
      <b>{label(point.query)} · {point.threads} {point.threads===1?'thread':'threads'} · {isCpuTime?fmt(point.cpuSeconds,3)+' CPU seconds':time(point.ms)+' '+unit}</b> · {fmt(point.cpus)} CPUs on average<br/>
      {isCpuTime && <>Median wall time of {time(point.ms)} {unit}. </>}
      {singlePass?'Individual times':'Pass medians'} of {point.passes.map(time).join(' and ')} {unit}.{' '}
      {isCpuTime
        ? <>Least CPU time at {winner.threads} {winner.threads===1?'thread':'threads'} ({fmt(winner.cpuSeconds,3)} CPU seconds).</>
        : <>Fastest at {winner.threads} {winner.threads===1?'thread':'threads'} ({time(winner.ms)} {unit}).</>}
    </div>
    <div className="fg-note">
      {isEfficiency?'Colour shows efficiency relative to '+baselineThreads+(baselineThreads===1?' thread.':' threads.'):isCpuTime
        ? 'Colour compares CPU time with the lowest value in each row.'
        : 'Colour shows the difference from the fastest median in each row.'}
      {' '}Select a cell to inspect {singlePass?'both timings':'both passes'}. {download}
    </div>
  </>;
}
