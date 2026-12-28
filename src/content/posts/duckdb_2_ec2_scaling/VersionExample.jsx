import React, { useState } from 'react';
import synthetic from './synthetic.json';
import tpch from './tpch.json';
import { Select, fmt } from './ScalingMatrix.jsx';
import { SYNTHETIC_SQL } from './syntheticSql.js';
import './guide.css';

const THREADS = [32, 64, 128, 192, 384];
const SYNTHETIC_ROWS = 16000000000;

const VERSIONS = [
    { key: '1.5.6', label: '1.5.6' },
    { key: '2.0.0', label: '2.0.0' },
    { key: '2.0.1', label: '2.0.1' },
    { key: '2.1.0.dev2611161157', label: '2.1 dev' },
];

const QUERY_OPTIONS = {
    tpch_1000: 'All 22 TPC-H (SF 1,000)',
    tpch_100: 'All 22 TPC-H (SF 100)',
    group_product: 'Group by 1m products',
    group_customer: 'Group by 100m customers',
    join_customer: 'Join 100m customers',
    window: 'Row number by customer',
};

const METRIC_OPTIONS = {
    wall: 'Wall time',
    speedup: 'Speedup vs 1.5.6',
    efficiency: 'Scaling efficiency',
};

const EFFICIENCY_SCALE = [
    [90, '90% or more', '#116353'],
    [75, '75–89%', '#afe3d2'],
    [60, '60–74%', '#f6e6c7'],
    [40, '40–59%', '#fac48e'],
    [20, '20–39%', '#e99067'],
    [0, 'Below 20%', '#ad3835'],
];

const SPEEDUP_SCALE = [
    [3.0, '3× or faster', '#116353'],
    [1.8, '1.8–3×', '#afe3d2'],
    [1.25, '1.25–1.8×', '#f6e6c7'],
    [0.95, '0.95–1.25×', '#fac48e'],
    [0.75, '0.75–0.95×', '#e99067'],
    [0, 'Slower (<0.75×)', '#ad3835'],
];

function formatWall(ms) {
    if (!Number.isFinite(ms)) return '—';
    const s = ms / 1000;
    if (s >= 100) return `${fmt(s, 0)}s`;
    if (s >= 10) return `${s.toFixed(1)}s`;
    if (s >= 1) return `${s.toFixed(2)}s`;
    return `${s.toFixed(3)}s`;
}

function getRows(queryKey) {
    if (queryKey.startsWith('tpch_')) {
        const sf = Number(queryKey.split('_')[1]);
        return VERSIONS.map(({ key, label }) => {
            const source = tpch[key];
            const cells = THREADS.map(t => {
                const ms = source
                    .filter(([n, , threads]) => n === sf && threads === t)
                    .reduce((acc, r) => acc + r[3], 0);
                return { threads: t, ms };
            });
            return { key, label, cells };
        });
    }

    return VERSIONS.map(({ key, label }) => {
        const source = synthetic[key];
        const cells = THREADS.map(t => {
            const match = source.find(
                ([n, q, threads]) => n === SYNTHETIC_ROWS && q === queryKey && threads === t
            );
            return { threads: t, ms: match ? match[3] : NaN };
        });
        return { key, label, cells };
    });
}

export default function VersionExample({ defaultQuery = 'tpch_1000', defaultMetric = 'wall' }) {
    const [query, setQuery] = useState(defaultQuery);
    const [metric, setMetric] = useState(defaultMetric);

    const rows = getRows(query);
    const baselineThreads = THREADS[0];
    const baseVersionRow = rows[0];
    const isWall = metric === 'wall';
    const isSpeedup = metric === 'speedup';
    const isEfficiency = metric === 'efficiency';

    const bestByThread = Object.fromEntries(
        THREADS.map(t => {
            const vals = rows
                .map(r => r.cells.find(c => c.threads === t)?.ms)
                .filter(Number.isFinite);
            return [t, vals.length ? Math.min(...vals) : NaN];
        })
    );

    const scale = isSpeedup ? SPEEDUP_SCALE : EFFICIENCY_SCALE;
    const sql = SYNTHETIC_SQL[query];

    return (
        <section
            className="field-guide fg-rep fg-vol"
            aria-label={`${METRIC_OPTIONS[metric]} by DuckDB version and thread count: ${QUERY_OPTIONS[query]}`}
            style={{ '--fg-columns': THREADS.length }}
        >
            <Select name="Query" opts={QUERY_OPTIONS} value={query} set={setQuery} />
            <Select name="Metric" opts={METRIC_OPTIONS} value={metric} set={setMetric} />
            <div className="fg-caption">DuckDB threads</div>
            <div className="fg-line fg-head">
                <span>DuckDB version</span>
                {THREADS.map(t => (
                    <span key={t}>{t}</span>
                ))}
            </div>
            {rows.map(row => {
                const rowBaseMs = row.cells[0].ms;
                return (
                    <div key={row.key} className="fg-line fg-rep-row">
                        <span>{row.label}</span>
                        {row.cells.map((cell, idx) => {
                            if (!Number.isFinite(cell.ms)) {
                                return (
                                    <span key={cell.threads} className="fg-cell fg-muted">
                                        —
                                    </span>
                                );
                            }
                            if (isWall) {
                                const isBest = cell.ms === bestByThread[cell.threads];
                                return (
                                    <span
                                        key={cell.threads}
                                        className={`fg-cell${isBest ? ' fg-best' : ''}`}
                                        title={`DuckDB ${row.label}, ${cell.threads} threads: ${(cell.ms / 1000).toFixed(3)} s${isBest ? ' (fastest in column)' : ''}`}
                                    >
                                        {formatWall(cell.ms)}
                                    </span>
                                );
                            }
                            if (isSpeedup) {
                                const v156Ms = baseVersionRow.cells[idx].ms;
                                const ratio = v156Ms / cell.ms;
                                const band = SPEEDUP_SCALE.findIndex(([limit]) => ratio >= limit);
                                const colour = SPEEDUP_SCALE[band][2];
                                const dark = band === 0 || band === SPEEDUP_SCALE.length - 1;
                                return (
                                    <span
                                        key={cell.threads}
                                        className="fg-cell fg-coded"
                                        style={{ backgroundColor: colour, color: dark ? '#fff' : '#17344b' }}
                                        title={`DuckDB ${row.label}, ${cell.threads} threads: ${ratio.toFixed(2)}× faster than 1.5.6 (${(cell.ms / 1000).toFixed(2)} s vs ${(v156Ms / 1000).toFixed(2)} s)`}
                                    >
                                        {`${ratio.toFixed(2)}×`}
                                    </span>
                                );
                            }
                            const speed = rowBaseMs / cell.ms;
                            const efficiency = Math.round((100 * speed * baselineThreads) / cell.threads);
                            const band = EFFICIENCY_SCALE.findIndex(([limit]) => efficiency >= limit);
                            const colour = EFFICIENCY_SCALE[band][2];
                            const dark = band === 0 || band === EFFICIENCY_SCALE.length - 1;
                            return (
                                <span
                                    key={cell.threads}
                                    className="fg-cell fg-coded"
                                    style={{ backgroundColor: colour, color: dark ? '#fff' : '#17344b' }}
                                    title={`DuckDB ${row.label}, ${cell.threads} threads: ${efficiency}% scaling efficiency vs ${baselineThreads} threads (${(cell.ms / 1000).toFixed(2)} s)`}
                                >
                                    {`${efficiency}%`}
                                </span>
                            );
                        })}
                    </div>
                );
            })}
            {!isWall && (
                <div className="fg-key">
                    {scale.map(([, name, colour]) => (
                        <span key={name}>
                            <i style={{ backgroundColor: colour }} />
                            {name}
                        </span>
                    ))}
                </div>
            )}
            {sql && (
                <div className="fg-sql-footer">
                    <div className="fg-sql-label">SQL · {QUERY_OPTIONS[query]} (16bn rows)</div>
                    <pre className="fg-sql"><code>{sql}</code></pre>
                </div>
            )}
            <div className="fg-note">
                EC2 <code>r8id.96xlarge</code> (384 vCPUs, 192 physical cores), native DuckDB storage.{' '}
                {isWall
                    ? 'Median wall time per query (summed across all 22 queries for TPC-H); highlighted cell marks the fastest version at each thread count.'
                    : isSpeedup
                        ? 'Speedup relative to DuckDB 1.5.6 at the same thread count (higher is faster).'
                        : `Scaling efficiency relative to 32 threads within each version (100% = linear scaling).`}
                {' '}<code>2.1 dev</code> is a development snapshot (<code>2.1.0.dev2611161157</code>).
            </div>
        </section>
    );
}
