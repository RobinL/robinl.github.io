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
const costScale=timeScale('Cheapest','Over 100% more');
const dollars=x=>'$'+x.toFixed(x<0.1?4:3);
const columnKey=c=>c.instance ?? c.threads;
const describe=c=>c.instance ?? c.threads+(c.threads===1?' thread':' threads');
const scale=timeScale('Fastest','Over 100% slower');
const cpuTimeScale=timeScale('Least CPU time','Over 100% more');
const efficiencyScale=[
  [90,'90% or more','#116353'],[75,'75–89%','#afe3d2'],[60,'60–74%','#f6e6c7'],
  [40,'40–59%','#fac48e'],[20,'20–39%','#e99067'],[0,'Below 20%','#ad3835']
];

export default function ScalingMatrix({grid, label, metric, machines=false, rounds=false, singlePass=false, download}) {
  const [cell,select]=useState([grid[0][0].query,64]);
  const selected=grid.find(line=>line[0].query===cell[0]) ?? grid[0];
  const point=selected.find(c=>columnKey(c)===cell[1]) ?? selected.find(c=>c.threads===64) ?? selected[0];
  const baselineThreads=grid[0][0].threads;
  const isCpuTime=metric==='cpuTime';
  const isCost=metric==='cost'||metric==='costRatio';
  const comparison=isCost?'cost':isCpuTime?'cpuSeconds':'ms';
  const winner=bestOf(selected,comparison);
  const timingLabel=rounds?'Round timings':machines||singlePass?'Individual times':'Pass medians';
  const isEfficiency=metric==='efficiency';
  const legend=isCost?costScale:isEfficiency?efficiencyScale:isCpuTime?cpuTimeScale:scale;
  return <>
    <div className="fg-caption">{machines?'EC2 machine':'DuckDB threads'}</div>
    <div className="fg-line fg-head"><span>Query</span>{grid[0].map(c=><span key={columnKey(c)}>{c.host ?? c.threads}</span>)}</div>
    {grid.map(line=>{
      const best=bestOf(line,comparison)[comparison];
      const baseline=line[0].ms;
      const control=String(line[0].query).startsWith('native_');
      return <div key={line[0].query} className={'fg-line'+(control?' fg-control':'')}>
        <span>{label(line[0].query)}</span>
        {line.map(c=>{
          const ratio=c[comparison]/best;
          const speed=baseline/c.ms;
          const efficiency=machines?null:Math.round(100*speed*baselineThreads/c.threads);
          const band=legend.findIndex(([limit])=>isEfficiency?efficiency>=limit:ratio<=limit);
          const colour=legend[band][2];
          const dark=band===0 || (isEfficiency && band===legend.length-1);
          let value;
          switch(metric){
            case 'cpuTime': value=fmt(c.cpuSeconds,c.cpuSeconds<1?3:c.cpuSeconds<100?2:c.cpuSeconds<1000?1:0); break;
            case 'ms': value=seconds(c.ms).replaceAll(',',''); break;
            case 'cpu': value=fmt(c.cpus); break;
            case 'cost': value=dollars(c.cost); break;
            case 'ratio':
            case 'costRatio': value=ratio.toFixed(2)+'×'; break;
            case 'speed': value=speed.toFixed(2)+'×'; break;
            case 'efficiency': value=efficiency+'%'; break;
          }
          return <button key={columnKey(c)} type="button" aria-pressed={point===c}
            aria-label={label(c.query)+', '+describe(c)+', '+seconds(c.ms)+' s, '+value+(isCpuTime?' CPU seconds':'')}
            style={{backgroundColor:colour,color:dark?'white':'#17344b'}}
            onClick={()=>select([c.query,columnKey(c)])}>{value}</button>;
        })}
      </div>;
    })}
    <div className="fg-key">{legend.map(([,name,colour])=><span key={name}><i style={{backgroundColor:colour}}/>{name}</span>)}</div>
    <div className="fg-detail" aria-live="polite">
      <b>{label(point.query)} · {describe(point)} · {isCpuTime?fmt(point.cpuSeconds,3)+' CPU seconds':seconds(point.ms)+' s'}</b>
      {point.cpus!=null && <> · {fmt(point.cpus)} CPUs on average</>}
      {isCost && <> · {dollars(point.cost)} per 1,000 runs</>}<br/>
      {isCpuTime && <>Median wall time of {seconds(point.ms)} s. </>}
      {timingLabel} of {point.passes.map(seconds).join(point.passes.length===2?' and ':', ')} s.{' '}
      {isCost ? <>Cheapest on {winner.host} ({dollars(winner.cost)} per 1,000 runs).</>
        : isCpuTime ? <>Least CPU time at {describe(winner)} ({fmt(winner.cpuSeconds,3)} CPU seconds).</>
        : <>Fastest {machines?'on '+winner.host:'at '+describe(winner)} ({seconds(winner.ms)} s).</>}
    </div>
    <div className="fg-note">
      {isCost?'Colour compares cost with the cheapest machine in each row.':isEfficiency?'Colour shows efficiency relative to '+baselineThreads+(baselineThreads===1?' thread.':' threads.'):isCpuTime
        ? 'Colour compares CPU time with the lowest value in each row.'
        : 'Colour shows the difference from the fastest median in each row.'}
      {' '}Select a cell to inspect {rounds?'all five rounds':machines?'all four timings':singlePass?'both timings':'both passes'}. {download}
    </div>
  </>;
}
