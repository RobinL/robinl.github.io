import React, {useState} from 'react';
import ScalingMatrix, {Select, byThreads, fmt} from './ScalingMatrix.jsx';
import cpuCsv from './cpu-comparison.csv?raw';
import cpuUrl from './cpu-comparison.csv?url';
import archCsv from './tpch-architecture.csv?raw';
import archUrl from './tpch-architecture.csv?url';
import synthetic from './synthetic.json';
import syntheticUrl from './synthetic.csv?url';
import tpch from './tpch.json';
import tpchUrl from './tpch.csv?url';
import extra from './followup.json';
import parquetUrl from './parquet.csv?url';
import lowSyntheticUrl from './low-synthetic.csv?url';
import lowTpchUrl from './low-tpch.csv?url';

const queries = {
  sum: 'Simple SUM()',
  filter_amount: 'Filter by amount',
  filter_date: 'Filter by date',
  group_category: 'Group by 100 categories',
  group_product: 'Group by 1m products',
  group_account: 'Group by 10m accounts',
  group_customer: 'Group by 100m customers',
  join_store: 'Join 10k stores (dense keys)',
  join_external_store: 'Join 10k stores (sparse keys)',
  join_customer: 'Join 100m customers',
  distinct_category: 'Count distinct categories',
  distinct_customer: 'Count distinct customers',
  sort: 'Sort by amount',
  window: 'Row number by customer',
  jaro: 'Jaro–Winkler similarity',
};
const sizes = {
  100000000: '100 million',
  400000000: '400 million',
  1600000000: '1.6 billion',
  16000000000: '16 billion',
};
const machines = {
  large: 'Intel · 384 vCPUs · 32–384 threads',
  small: 'Intel · 64 vCPUs · 1–64 threads',
};
const archMachines = {
  'r8a.16xlarge': 'AMD · 64 vCPUs · 8–64 threads',
  'r8a.48xlarge': 'AMD · 192 vCPUs · 8–192 threads',
  'r8g.16xlarge': 'Graviton4 · 64 vCPUs · 8–64 threads',
  'r8g.48xlarge': 'Graviton4 · 192 vCPUs · 8–192 threads',
};
// Both exports contain only unquoted identifiers and numbers.
function readRows(csv) {
  const [header,...lines] = csv.trim().split(/\r?\n/);
  const keys = header.split(',');
  return lines.map(line=>{
    const values = line.split(',');
    return Object.fromEntries(keys.map((key,i)=>[key,values[i]]));
  });
}
// Vite adds a timestamp only to the server-rendered development URLs.
const downloadUrl = url => import.meta.env.DEV ? url.split('?t=')[0] : url;
const archResults = {};
for (const row of readRows(archCsv)) {
  const versions = archResults[row.instance_type] ??= {};
  const measurements = versions[row.duckdb_version] ??= [];
  measurements.push([
    +row.scale_factor, +row.query, +row.threads, +row.median_ms, null, null,
    ...[1,2,3,4,5].map(i=>+row['round_'+i+'_ms']),
  ]);
}
const hosts = {
  'm8a.16xlarge': 'AMD',
  'm8gd.16xlarge': 'Graviton4',
  'm9gd.16xlarge': 'Graviton5',
  'm8id.16xlarge': 'Intel',
};
const cpuRows = readRows(cpuCsv).map(r => ({
  study:r.suite, query:r.query, instance:r.instance, host:hosts[r.instance],
  ms:+r.median_ms, passes:[1,2,3,4].map(i=>+r['sample_'+i+'_ms']),
  // Compute cost of 1,000 calls at the median duration.
  demand:r.median_ms*r.on_demand_usd_hr/3600,
  spot:r.median_ms*r.spot_usd_hr/3600,
}));

function MachineComparison({study,label}) {
  const [metric,choose] = useState('ms');
  const [pricing,setPricing] = useState('demand');
  const cost = metric==='cost' || metric==='costRatio';
  const rows = cpuRows.filter(r=>r.study===study);
  const keys = study==='tpch' ? Array.from({length:22},(_,i)=>String(i+1)) : Object.keys(queries);
  const grid = keys.map(q=>Object.keys(hosts).map(instance=>{
    const row = rows.find(r=>r.query===q && r.instance===instance);
    return {...row,cost:row[pricing]};
  }));
  return <>
    <Select name="Value" opts={{ms:'Time (s)',ratio:'Time ÷ fastest',cost:'Cost per 1,000 runs ($)',costRatio:'Cost ÷ cheapest'}} value={metric} set={choose}/>
    {cost && <Select name="Pricing" opts={{demand:'On-Demand',spot:'Spot'}} value={pricing} set={setPricing}/>}
    <div className="fg-note" role="status">
      DuckDB 2.0.1 · {study==='tpch'?'SF 100':'1.6 billion input rows'} · 64 threads · 64 vCPUs · 256 GiB RAM · Median of four warm timings
      {cost && <><br/>Frankfurt {pricing==='spot'?'Spot (three-zone average)':'On-Demand'} prices on 28 December 2026. Compute only, excluding setup and storage.</>}
    </div>
    <ScalingMatrix grid={grid} label={label} metric={metric} machines
      download={<a href={downloadUrl(cpuUrl)} download="cpu-comparison.csv">Download timings and hourly rates for all 37 queries (CSV)</a>}/>
  </>;
}

const storage = {native: 'DuckDB', parquet: 'Parquet'};
const controls = {
  native_sum: 'SUM()',
  native_filter_date: 'Date filter',
  native_group_category: '100 categories',
  native_join_customer: 'Customer join',
};
const downloads = {
  synthetic: syntheticUrl, tpch: tpchUrl, parquet: parquetUrl,
  'low-synthetic': lowSyntheticUrl, 'low-tpch': lowTpchUrl,
};

export default function QueryScaling({study, title, followups=false}) {
  const isTpch = study === 'tpch';
  const [compare,setCompare] = useState('threads');
  const [machine, setMachine] = useState('large');
  const [format, setFormat] = useState('native');
  const [showControls, setShowControls] = useState(true);
  const arch = Object.hasOwn(archMachines,machine);
  const low = machine === 'small';
  const parquet = !low && format === 'parquet';
  const experiment = low ? 'low-'+study : parquet ? 'parquet' : study;
  const results = arch ? archResults[machine] : low ? extra[study] : parquet ? extra.parquet : isTpch ? tpch : synthetic;
  const versions = Object.fromEntries(Object.keys(results).map(v => [v, v.includes('.dev') ? '2.1 prerelease' : v]));
  const [requestedVersion, setVersion] = useState('2.0.1');
  const version = arch ? Object.keys(results)[0] : requestedVersion;
  const [requested, pick] = useState(isTpch ? '10000' : '16000000000');
  const [requestedMetric, choose] = useState('speed');
  const metric = arch && ['cpu','cpuTime'].includes(requestedMetric) ? 'speed' : requestedMetric;
  const levels = [...new Set(results[version].map(row => row[0]))].sort((a,b) => a-b);
  // Keep the selected size when possible. A missing measurement never borrows another machine's data.
  const fallback = low && !isTpch ? levels[0] : levels.at(-1);
  const size = levels.includes(Number(requested)) ? Number(requested) : fallback;
  const opts = Object.fromEntries(levels.map(n => [n, isTpch ? 'SF '+fmt(n) : sizes[n]]));
  const singlePass = isTpch && size === 10000;
  const label = q => isTpch ? 'Q'+q : controls[q] ? controls[q]+' · DuckDB' : queries[q];
  const grouped = new Map();
  for (const [n,query,threads,ms,cpus,cpuSeconds,...passes] of results[version]) {
    if (n !== size) continue;
    if (!grouped.has(query)) grouped.set(query, []);
    grouped.get(query).push({query,threads,ms,cpus,cpuSeconds,passes});
  }
  const keys = isTpch ? [...grouped.keys()].sort((a,b) => a-b) : Object.keys(queries).flatMap(q =>
    showControls && grouped.has('native_'+q) ? [q,'native_'+q] : [q]);
  const grid = keys.map(q => grouped.get(q).sort(byThreads));
  const baseline = grid[0][0].threads;
  const metrics = {
    ratio: 'Time ÷ best', ms: 'Time (s)', speed: 'Speed-up vs '+baseline,
    efficiency: 'Efficiency vs '+baseline+(baseline===1?' thread':' threads'), ...(!arch && {cpu: 'CPUs used', cpuTime: 'Total CPU time (s)'}),
  };
  return <section className={'field-guide fg-'+study} aria-label={title} style={{'--fg-columns':compare==='machines'?4:grid[0].length}}>
    <h4>{title}</h4>
    <div className="fg-compare"><b>Compare</b>
      <Select name="Compare" opts={{threads:'Thread counts',machines:'EC2 machines'}} value={compare} set={setCompare}/>
    </div>
    {compare==='machines' ? <MachineComparison study={study} label={label}/> : <>
      {followups && <Select name="EC2 machine" opts={isTpch?{...machines,...archMachines}:machines} value={machine} set={setMachine}/>}
      {!arch && <Select name="DuckDB version" opts={versions} value={version} set={setVersion}/>}
      {followups && !isTpch && !low && <div className="fg-storage">
        <Select name="Storage format" opts={storage} value={format} set={value=>{
          setFormat(value);
          if (value !== format) pick('1600000000');
        }}/>
        {parquet && <label><input type="checkbox" checked={showControls} onChange={e=>setShowControls(e.target.checked)}/> Show four matched DuckDB controls</label>}
      </div>}
      {!arch && <Select name={isTpch ? 'Dataset size' : 'Input rows'} opts={opts} value={size} set={pick}/>}
      <Select name="Value" opts={metrics} value={metric} set={choose}/>
      <div className="fg-note" role="status">
        DuckDB {version} · {opts[size]}{!isTpch && ' input rows'} · {arch ? machine+' · Five rounds with explicit CPU placement' : low ? 'm8id.16xlarge · 64 vCPUs' : 'r8id.96xlarge · 384 vCPUs'}
        {!isTpch && ' · Two passes, four timings'}
        {singlePass && ' · One pass, two timings'}
        {isTpch && !low && !arch && version !== '2.0.1' && ' · SF 10,000 on 2.0.1 only'}
        {low && !isTpch && version !== '2.0.1' && ' · 400 million on 2.0.1 only'}
        {parquet && <><br/>Local ZSTD Parquet files at 1.6 billion rows only. {showControls && <>
          Each italic row shows the same query on a native DuckDB table in this run.
          {metric === 'speed' && ' Each row has its own baseline. Select Time (s) to compare formats.'}
        </>}</>}
      {metric === 'cpuTime' && <><br/>CPU seconds summed across all threads, then averaged over timed runs. Lower is better.</>}
      {metric === 'efficiency' && <><br/>Efficiency divides speed-up by the increase in threads. Doubling the threads and halving the time gives 100%.</>}
      {version === '1.5.6' && <><br/>Generated with 2.0.1. Timed with 1.5.6.</>}
    </div>
    <ScalingMatrix grid={grid} label={label} metric={metric} singlePass={singlePass} rounds={arch}
      download={arch ? <a href={downloadUrl(archUrl)} download="tpch-architecture.csv">Download all AMD and Graviton4 rounds (CSV)</a> : <a href={downloadUrl(downloads[experiment])} download={'duckdb-'+experiment+'.csv'}>Download all versions for this experiment (CSV)</a>}/>
    </>}
  </section>;
}
