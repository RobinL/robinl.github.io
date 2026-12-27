import React, { useState } from 'react';
import synthetic from './synthetic.json';
import tpch from './tpch.json';
import { Select, fmt } from './ScalingMatrix.jsx';
import { SYNTHETIC_SQL } from './syntheticSql.js';
import './guide.css';

const THREADS = [32, 64, 128, 192, 384];

const SYNTHETIC_SIZES = [
    { size: 100000000, label: '100m rows' },
    { size: 400000000, label: '400m rows' },
    { size: 1600000000, label: '1.6bn rows' },
    { size: 16000000000, label: '16bn rows' },
];

const TPCH_SIZES = [
    { size: 1, label: 'SF 1 (~6m)' },
    { size: 10, label: 'SF 10 (~60m)' },
    { size: 100, label: 'SF 100 (~600m)' },
    { size: 1000, label: 'SF 1,000 (~6bn)' },
    { size: 10000, label: 'SF 10,000 (~60bn)' },
];

const QUERY_OPTIONS = {
    tpch_all: 'All 22 TPC-H queries',
    group_product: 'Group by 1m products',
    sum: 'Simple SUM()',
};

const METRIC_OPTIONS = {
    efficiency: 'Scaling efficiency',
    wall: 'Wall time',
};

const EFFICIENCY_SCALE = [
    [90, '90% or more', '#116353'],
    [75, '75–89%', '#afe3d2'],
    [60, '60–74%', '#f6e6c7'],
    [40, '40–59%', '#fac48e'],
    [20, '20–39%', '#e99067'],
    [0, 'Below 20%', '#ad3835'],
];

function formatWall(ms) {
    const s = ms / 1000;
    if (s >= 100) return `${fmt(s, 0)}s`;
    if (s >= 10) return `${s.toFixed(1)}s`;
    if (s >= 1) return `${s.toFixed(2)}s`;
    return `${s.toFixed(3)}s`;
}

function getRows(queryKey) {
    if (queryKey === 'tpch_all') {
        const source = tpch['2.0.1'];
        return TPCH_SIZES.map(({ size, label }) => {
            const cells = THREADS.map(t => {
                const ms = source
                    .filter(([n, , threads]) => n === size && threads === t)
                    .reduce((acc, r) => acc + r[3], 0);
                return { threads: t, ms };
            });
            const bestMs = Math.min(...cells.map(c => c.ms));
            return { label, cells, bestMs };
        });
    }

    const source = synthetic['2.0.1'];
    return SYNTHETIC_SIZES.map(({ size, label }) => {
        const cells = THREADS.map(t => {
            const match = source.find(([n, q, threads]) => n === size && q === queryKey && threads === t);
            return { threads: t, ms: match ? match[3] : NaN };
        });
        const bestMs = Math.min(...cells.map(c => c.ms));
        return { label, cells, bestMs };
    });
}

export default function DataVolumeExample({ defaultQuery = 'tpch_all', defaultMetric = 'efficiency' }) {
    const [query, setQuery] = useState(defaultQuery);
    const [metric, setMetric] = useState(defaultMetric);
    const rows = getRows(query);
    const isTpch = query === 'tpch_all';
    const isEfficiency = metric === 'efficiency';
    const baselineThreads = THREADS[0];

    return (
        <section
            className="field-guide fg-rep fg-vol"
            aria-label={`${METRIC_OPTIONS[metric]} by data volume and thread count: ${QUERY_OPTIONS[query]}`}
            style={{ '--fg-columns': THREADS.length }}
        >
            <Select name="Query" opts={QUERY_OPTIONS} value={query} set={setQuery} />
            <Select name="Metric" opts={METRIC_OPTIONS} value={metric} set={setMetric} />
            <div className="fg-caption">DuckDB threads</div>
            <div className="fg-line fg-head">
                <span>{isTpch ? 'Scale factor' : 'Data volume'}</span>
                {THREADS.map(t => (
                    <span key={t}>{t}</span>
                ))}
            </div>
            {rows.map(row => {
                const baseMs = row.cells[0].ms;
                return (
                    <div key={row.label} className="fg-line fg-rep-row">
                        <span>{row.label}</span>
                        {row.cells.map(cell => {
                            if (isEfficiency) {
                                const speed = baseMs / cell.ms;
                                const efficiency = Math.round((100 * speed * baselineThreads) / cell.threads);
                                const band = EFFICIENCY_SCALE.findIndex(([limit]) => efficiency >= limit);
                                const colour = EFFICIENCY_SCALE[band][2];
                                const dark = band === 0 || band === EFFICIENCY_SCALE.length - 1;
                                return (
                                    <span
                                        key={cell.threads}
                                        className="fg-cell fg-coded"
                                        style={{ backgroundColor: colour, color: dark ? '#fff' : '#17344b' }}
                                        title={`${row.label}, ${cell.threads} threads: ${efficiency}% scaling efficiency vs ${baselineThreads} threads (${(cell.ms / 1000).toFixed(3)} s)`}
                                    >
                                        {efficiency}%
                                    </span>
                                );
                            }
                            const isBest = cell.ms === row.bestMs;
                            return (
                                <span
                                    key={cell.threads}
                                    className={`fg-cell${isBest ? ' fg-best' : ''}`}
                                    title={`${row.label}, ${cell.threads} threads: ${(cell.ms / 1000).toFixed(3)} s wall time${isBest ? ' (fastest)' : ''}`}
                                >
                                    {formatWall(cell.ms)}
                                </span>
                            );
                        })}
                    </div>
                );
            })}
            {isEfficiency && (
                <div className="fg-key">
                    {EFFICIENCY_SCALE.map(([, name, colour]) => (
                        <span key={name}>
                            <i style={{ backgroundColor: colour }} />
                            {name}
                        </span>
                    ))}
                </div>
            )}
            <div className="fg-note">
                DuckDB 2.0.1 on 384 vCPUs (<code>r8id.96xlarge</code>) ·{' '}
                {isEfficiency
                    ? `Scaling efficiency relative to ${baselineThreads} threads (100% = linear scaling).`
                    : 'Wall time in seconds. Highlighted cell marks the shortest runtime in each row.'}
                {isTpch && ' Row counts show approximate lineitem rows.'}
                {!isTpch && SYNTHETIC_SQL[query] && (
                    <div className="fg-sql-footer">
                        <div className="fg-sql-label">SQL · {QUERY_OPTIONS[query]}</div>
                        <pre className="fg-sql"><code>{SYNTHETIC_SQL[query]}</code></pre>
                    </div>
                )}
            </div>
        </section>
    );
}
