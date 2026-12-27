import React, { useState } from 'react';
import synthetic from './synthetic.json';
import { Select, fmt } from './ScalingMatrix.jsx';
import { SYNTHETIC_SQL } from './syntheticSql.js';
import './guide.css';

const THREADS = [32, 64, 128, 192, 384];
const ROW_COUNT = 16000000000;

const METRIC_OPTIONS = {
    efficiency: 'Scaling efficiency',
    wall: 'Wall time',
};

const GROUPS = [
    {
        heading: 'Compute-heavy & large lookups (scale to 192+ threads)',
        queries: [
            { key: 'group_product', label: 'Group by 1m products' },
            { key: 'join_customer', label: 'Join 100m customers' },
            { key: 'jaro', label: 'Jaro–Winkler similarity' },
        ],
    },
    {
        heading: 'Global shuffles & wide groups (peak around 128–192 threads)',
        queries: [
            { key: 'sort', label: 'Sort by amount' },
            { key: 'group_customer', label: 'Group by 100m customers' },
            { key: 'window', label: 'Row number by customer' },
        ],
    },
    {
        heading: 'Fast scans & small lookups (peak by 64 threads)',
        queries: [
            { key: 'group_category', label: 'Group by 100 categories' },
            { key: 'join_store', label: 'Join 10k stores' },
            { key: 'sum', label: 'Simple SUM()' },
        ],
    },
];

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

function getRow(size, queryKey, label) {
    const source = synthetic['2.0.1'];
    const cells = THREADS.map(t => {
        const match = source.find(([n, q, threads]) => n === size && q === queryKey && threads === t);
        return { threads: t, ms: match ? match[3] : NaN };
    });
    const bestMs = Math.min(...cells.map(c => c.ms));
    return { key: queryKey, label, cells, bestMs };
}

const QUERY_LABELS = Object.fromEntries(
    GROUPS.flatMap(g => g.queries.map(q => [q.key, q.label]))
);

export default function QueryTypeExample({ defaultMetric = 'efficiency' }) {
    const [metric, setMetric] = useState(defaultMetric);
    const [hoveredQuery, setHoveredQuery] = useState(null);
    const [pinnedQuery, setPinnedQuery] = useState(null);
    const activeQuery = hoveredQuery ?? pinnedQuery;
    const isEfficiency = metric === 'efficiency';
    const baselineThreads = THREADS[0];

    const togglePin = key => {
        if (pinnedQuery === key) {
            setPinnedQuery(null);
            setHoveredQuery(null);
        } else {
            setPinnedQuery(key);
        }
    };

    return (
        <section
            className="field-guide fg-rep fg-qtype"
            aria-label={`${METRIC_OPTIONS[metric]} by query type at 16bn rows`}
            style={{ '--fg-columns': THREADS.length }}
        >
            <Select name="Metric" opts={METRIC_OPTIONS} value={metric} set={setMetric} />
            <div className="fg-caption">DuckDB threads</div>
            <div className="fg-line fg-head">
                <span>Query</span>
                {THREADS.map(t => (
                    <span key={t}>{t}</span>
                ))}
            </div>
            {GROUPS.map(group => (
                <React.Fragment key={group.heading}>
                    <div className="fg-subhead">{group.heading}</div>
                    {group.queries.map(({ key, label }) => {
                        const row = getRow(ROW_COUNT, key, label);
                        const baseMs = row.cells[0].ms;
                        const isActive = activeQuery === row.key;
                        return (
                            <div
                                key={row.key}
                                className={`fg-line fg-rep-row${isActive ? ' fg-row-active' : ''}`}
                                onMouseEnter={() => setHoveredQuery(row.key)}
                                onMouseLeave={() => setHoveredQuery(prev => (prev === row.key ? null : prev))}
                            >
                                <span
                                    className="fg-qlabel"
                                    tabIndex={0}
                                    role="button"
                                    aria-pressed={pinnedQuery === row.key}
                                    onClick={() => togglePin(row.key)}
                                    onKeyDown={e => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            togglePin(row.key);
                                        } else if (e.key === 'Escape') {
                                            setPinnedQuery(null);
                                        }
                                    }}
                                >
                                    {row.label}
                                </span>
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
                </React.Fragment>
            ))}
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
            {activeQuery && (
                <div className="fg-sql-footer" aria-live="polite">
                    <div className="fg-sql-label">SQL · {QUERY_LABELS[activeQuery]}</div>
                    <pre className="fg-sql"><code>{SYNTHETIC_SQL[activeQuery]}</code></pre>
                </div>
            )}
            <div className="fg-note">
                DuckDB 2.0.1 on 384 vCPUs (<code>r8id.96xlarge</code>) · 16bn rows ·{' '}
                {isEfficiency
                    ? `Scaling efficiency relative to ${baselineThreads} threads (100% = linear scaling).`
                    : 'Wall time in seconds. Highlighted cell marks the shortest runtime in each row.'}{' '}
                Hover or tap a query name to view its SQL.
            </div>
        </section>
    );
}
