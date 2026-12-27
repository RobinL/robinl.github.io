import React, { useState } from 'react';
import arch from './arch.json';
import { Select, fmt } from './ScalingMatrix.jsx';
import './guide.css';

const THREAD_OPTIONS = {
    64: '64',
    128: '128',
    192: '192',
};

const HOSTS = [
    {
        id: 'r8a.48xlarge',
        label: 'AMD r8a.48xl',
        sub: '192 cores · 2 NUMA',
        onDemandUsdHr: 18.50112,
        spotUsdHr: 7.826933,
    },
    {
        id: 'r8g.48xlarge',
        label: 'Graviton4 r8g.48xl',
        sub: '192 cores · 2 NUMA',
        onDemandUsdHr: 13.64352,
        spotUsdHr: 4.684033,
    },
    {
        id: 'r8id.96xlarge',
        label: 'Intel r8id.96xl',
        sub: '192 cores (384 vCPUs) · 6 NUMA',
        onDemandUsdHr: 38.36544,
        spotUsdHr: 11.201567,
    },
];

const WORKLOAD_OPTIONS = {
    tpch: 'All 22 TPC-H queries (SF 100)',
    group_100m: 'Group by 100m keys (1bn rows)',
    join_100m: 'Join 100m keys (1bn rows)',
    jaro: 'Jaro–Winkler (1bn pairs)',
};

const RELATIVE_SCALE = [
    [1.0, 'Best (≤1.05×)', '#116353'],
    [1.05, '1.05–1.2×', '#afe3d2'],
    [1.2, '1.2–1.4×', '#f6e6c7'],
    [1.4, '1.4–1.7×', '#fac48e'],
    [1.7, '1.7–2.1×', '#e99067'],
    [2.1, 'Over 2.1×', '#ad3835'],
];

const WORKLOAD_SQL = {
    group_100m: `SELECT
    count(*),
    sum(total),
    max(total)
FROM (
    SELECT
        id,
        sum(cents) AS total
    FROM fact
    GROUP BY id
); -- 1bn rows, 100m integer keys`,
    join_100m: `SELECT
    sum(cents * weight)
FROM fact
JOIN dim USING (id); -- 1bn fact rows, 100m integer keys`,
    jaro: `SELECT
    sum(jaro_winkler_similarity(a, b))
FROM words; -- 1bn pairs of 12-char strings`,
};

function formatWall(ms) {
    if (!Number.isFinite(ms)) return '—';
    const s = ms / 1000;
    if (s >= 100) return `${fmt(s, 0)}s`;
    if (s >= 10) return `${s.toFixed(1)}s`;
    if (s >= 1) return `${s.toFixed(2)}s`;
    return `${Math.round(ms)}ms`;
}

function lookupMs(workloadKey, hostId, threads) {
    if (workloadKey === 'tpch') {
        const list = arch.tpch_192;
        if (hostId === 'r8id.96xlarge') {
            const wantMode = threads === 192 ? 'J' : String(threads);
            const hit = list.find(r => r.host === hostId && r.mode === wantMode);
            return hit ? hit.ms : NaN;
        }
        const hit = list.find(r => r.host === hostId && r.threads === threads);
        return hit ? hit.ms : NaN;
    }

    const list = arch.fleet_192;
    const [wl, q] =
        workloadKey === 'group_100m'
            ? ['scaled', 'group']
            : workloadKey === 'join_100m'
                ? ['scaled', 'large']
                : ['strings', 'jaro'];
    const hit = list.find(r => r.host === hostId && r.workload === wl && r.query === q && r.threads === threads);
    return hit ? hit.ms : NaN;
}

function relativeBand(ratio) {
    let idx = 0;
    for (let i = 0; i < RELATIVE_SCALE.length; i++) {
        if (ratio >= RELATIVE_SCALE[i][0]) idx = i;
    }
    return idx;
}

function RatioCell({ ratio, isBest, title }) {
    if (!Number.isFinite(ratio)) {
        return (
            <span className="fg-cell fg-muted" title="Not tested at this thread count">
                —
            </span>
        );
    }
    const band = relativeBand(ratio);
    const colour = RELATIVE_SCALE[band][2];
    const dark = band === 0 || band === RELATIVE_SCALE.length - 1;
    return (
        <span
            className="fg-cell fg-coded"
            style={{ backgroundColor: colour, color: dark ? '#fff' : '#17344b' }}
            title={title}
        >
            {isBest ? '1.00×' : `${ratio.toFixed(2)}×`}
        </span>
    );
}

export default function CpuTypeExample({ defaultWorkload = 'tpch', defaultThreads = '192' }) {
    const [workload, setWorkload] = useState(defaultWorkload);
    const [threadsKey, setThreadsKey] = useState(String(defaultThreads));

    const threads = Number(threadsKey);

    const rows = HOSTS.map(h => {
        const ms = lookupMs(workload, h.id, threads);
        return {
            ...h,
            ms,
            odCost: Number.isFinite(ms) ? ms * h.onDemandUsdHr : NaN,
            spotCost: Number.isFinite(ms) ? ms * h.spotUsdHr : NaN,
        };
    });

    const minOf = key => {
        const vals = rows.map(r => r[key]).filter(Number.isFinite);
        return vals.length ? Math.min(...vals) : NaN;
    };

    const bestMs = minOf('ms');
    const bestOd = minOf('odCost');
    const bestSpot = minOf('spotCost');

    const sql = WORKLOAD_SQL[workload];

    return (
        <section
            className="field-guide fg-rep fg-cpu"
            aria-label={`${WORKLOAD_OPTIONS[workload]} at ${threads} threads across 192-core Intel, AMD and Graviton4 instances`}
            style={{ '--fg-columns': 4 }}
        >
            <Select name="Workload" opts={WORKLOAD_OPTIONS} value={workload} set={setWorkload} />
            <Select name="DuckDB threads" opts={THREAD_OPTIONS} value={threadsKey} set={setThreadsKey} />
            <div className="fg-line fg-head">
                <span>CPU / instance</span>
                <span>Wall time</span>
                <span>Relative to fastest</span>
                <span>Cost efficiency (on-demand)</span>
                <span>Cost efficiency (spot)</span>
            </div>
            {rows.map(row => {
                const hasData = Number.isFinite(row.ms);
                const timeRatio = hasData ? row.ms / bestMs : NaN;
                const odRatio = hasData ? row.odCost / bestOd : NaN;
                const spotRatio = hasData ? row.spotCost / bestSpot : NaN;
                const isFastest = hasData && row.ms === bestMs;
                const isBestOd = hasData && row.odCost === bestOd;
                const isBestSpot = hasData && row.spotCost === bestSpot;

                return (
                    <div key={row.id} className="fg-line fg-rep-row">
                        <span className="fg-cpu-label" title={`${arch.hosts[row.id]?.cpu ?? ''} · ${row.sub}`}>
                            {row.label}
                            <small>{row.sub}</small>
                        </span>
                        {hasData ? (
                            <span
                                className={`fg-cell${isFastest ? ' fg-best' : ''}`}
                                title={`${row.label} (${row.sub}), ${threads} threads: ${(row.ms / 1000).toFixed(3)} s${isFastest ? ' (fastest)' : ` (${timeRatio.toFixed(2)}× fastest)`}`}
                            >
                                {formatWall(row.ms)}
                            </span>
                        ) : (
                            <span className="fg-cell fg-muted">—</span>
                        )}
                        <RatioCell
                            ratio={timeRatio}
                            isBest={isFastest}
                            title={hasData ? `${row.label}, ${threads} threads: ${timeRatio.toFixed(2)}× fastest (${(row.ms / 1000).toFixed(3)} s)` : ''}
                        />
                        <RatioCell
                            ratio={odRatio}
                            isBest={isBestOd}
                            title={hasData ? `${row.label}, ${threads} threads: ${odRatio.toFixed(2)}× cheapest On-Demand (${(row.ms / 1000).toFixed(3)} s × $${row.onDemandUsdHr.toFixed(2)}/hr)` : ''}
                        />
                        <RatioCell
                            ratio={spotRatio}
                            isBest={isBestSpot}
                            title={hasData ? `${row.label}, ${threads} threads: ${spotRatio.toFixed(2)}× cheapest Spot (${(row.ms / 1000).toFixed(3)} s × $${row.spotUsdHr.toFixed(2)}/hr)` : ''}
                        />
                    </div>
                );
            })}
            <div className="fg-key">
                {RELATIVE_SCALE.map(([, name, colour]) => (
                    <span key={name}>
                        <i style={{ backgroundColor: colour }} />
                        {name}
                    </span>
                ))}
            </div>
            {sql && (
                <div className="fg-sql-footer">
                    <div className="fg-sql-label">SQL · {WORKLOAD_OPTIONS[workload]}</div>
                    <pre className="fg-sql"><code>{sql}</code></pre>
                </div>
            )}
            <div className="fg-note">
                DuckDB 2.0.0 · 192-physical-core instances at {threads} threads (median wall time across 5 shuffled rounds; Intel <code>r8id.96xlarge</code> threads spread evenly across its 6 NUMA nodes, 1 thread per physical core). Relative columns show each instance compared to the fastest or cheapest in that column (1.00× = best). Cost efficiency is wall time × hourly rate using <code>eu-central-1</code> Linux rates: On-Demand AMD $18.50/hr, Graviton4 $13.64/hr, Intel $38.37/hr; Spot AMD $7.83/hr, Graviton4 $4.68/hr, Intel $11.20/hr.
            </div>
        </section>
    );
}
