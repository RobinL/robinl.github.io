import React, {useState} from 'react';
import ScalingMatrix, {Select, byThreads, fmt} from './ScalingMatrix.jsx';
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
  large: '384 vCPUs · 32–384 threads',
  small: '64 vCPUs · 1–64 threads',
};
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
  const [machine, setMachine] = useState('large');
  const [format, setFormat] = useState('native');
  const [showControls, setShowControls] = useState(true);
  const low = machine === 'small';
  const parquet = !low && format === 'parquet';
  const experiment = low ? 'low-'+study : parquet ? 'parquet' : study;
  const results = low ? extra[study] : parquet ? extra.parquet : isTpch ? tpch : synthetic;
  const versions = Object.fromEntries(Object.keys(results).map(v => [v, v.includes('.dev') ? '2.1 prerelease' : v]));
  const [version, setVersion] = useState('2.0.1');
  const [requested, pick] = useState(isTpch ? '10000' : '16000000000');
  const [metric, choose] = useState('speed');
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
    efficiency: 'Efficiency vs '+baseline+(baseline===1?' thread':' threads'), cpu: 'CPUs used', cpuTime: 'Total CPU time (s)',
  };
  return <section className={'field-guide fg-'+study} aria-label={title} style={{'--fg-columns':grid[0].length}}>
    <h4>{title}</h4>
    {followups && <Select name="EC2 machine" opts={machines} value={machine} set={setMachine}/>}
    <Select name="DuckDB version" opts={versions} value={version} set={setVersion}/>
    {followups && !isTpch && !low && <div className="fg-storage">
      <Select name="Storage format" opts={storage} value={format} set={value=>{
        setFormat(value);
        if (value !== format) pick('1600000000');
      }}/>
      {parquet && <label><input type="checkbox" checked={showControls} onChange={e=>setShowControls(e.target.checked)}/> Show four matched DuckDB controls</label>}
    </div>}
    <Select name={isTpch ? 'Dataset size' : 'Input rows'} opts={opts} value={size} set={pick}/>
    <Select name="Value" opts={metrics} value={metric} set={choose}/>
    <div className="fg-note" role="status">
      DuckDB {version} · {opts[size]}{!isTpch && ' input rows'} · {low ? '64' : '384'} vCPUs
      {!isTpch && ' · Two passes, four timings'}
      {singlePass && ' · One pass, two timings'}
      {isTpch && !low && version !== '2.0.1' && ' · SF 10,000 on 2.0.1 only'}
      {low && !isTpch && version !== '2.0.1' && ' · 400 million on 2.0.1 only'}
      {parquet && <><br/>Local ZSTD Parquet files at 1.6 billion rows only. {showControls && <>
        Each italic row shows the same query on a native DuckDB table in this run.
        {metric === 'speed' && ' Each row has its own baseline. Select Time (s) to compare formats.'}
      </>}</>}
      {metric === 'cpuTime' && <><br/>CPU seconds summed across all threads, then averaged over timed runs. Lower is better.</>}
      {metric === 'efficiency' && <><br/>Efficiency divides speed-up by the increase in threads. Doubling the threads and halving the time gives 100%.</>}
      {version === '1.5.6' && <><br/>Generated with 2.0.1. Timed with 1.5.6.</>}
    </div>
    <ScalingMatrix grid={grid} label={label} column="Query" metric={metric} versioned singlePass={singlePass}
      download={<a href={downloads[experiment]} download={'duckdb-'+experiment+'.csv'}>Download all versions for this experiment (CSV)</a>}/>
  </section>;
}
