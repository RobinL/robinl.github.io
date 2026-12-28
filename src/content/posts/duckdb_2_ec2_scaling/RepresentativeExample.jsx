import React from 'react';
import tpch from './tpch.json';
import extra from './followup.json';
import { fmt } from './ScalingMatrix.jsx';
import './guide.css';

function formatWall(ms) {
    const s = ms / 1000;
    if (s >= 100) return `${Math.round(s)}s`;
    if (s >= 10) return `${s.toFixed(1)}s`;
    return `${s.toFixed(2)}s`;
}

function formatCpu(s) {
    return `${fmt(s, 0)}s`;
}

function formatSpeed(x) {
    return `${fmt(x, x < 10 ? 1 : 0)}×`;
}

function sumTpch(source, sf, threads) {
    const rows = source.filter(([n, , t]) => n === sf && t === threads);
    const ms = rows.reduce((acc, r) => acc + r[3], 0);
    const cpuSeconds = rows.reduce((acc, r) => acc + r[5], 0);
    return { threads, ms, cpuSeconds };
}

export default function RepresentativeExample({ sf = 100 }) {
    const smallSource = extra.tpch['2.0.1'];
    const largeSource = tpch['2.0.1'];

    // 1–64 from m8id.16xlarge (64 vCPUs); 128–384 from r8id.96xlarge (384 vCPUs)
    const cols = [
        ...[1, 2, 4, 8, 16, 32, 64].map(t => ({ ...sumTpch(smallSource, sf, t), machine: '64 vCPU' })),
        ...[128, 192, 384].map(t => ({ ...sumTpch(largeSource, sf, t), machine: '384 vCPU' })),
    ];

    const baseMs = cols[0].ms;

    const rows = [
        {
            label: 'Wall time',
            cells: cols.map(c => ({
                threads: c.threads,
                text: formatWall(c.ms),
                title: `${c.threads} ${c.threads === 1 ? 'thread' : 'threads'} (${c.machine}): ${(c.ms / 1000).toFixed(2)} s wall time`,
            })),
        },
        {
            label: 'Total CPU time',
            cells: cols.map(c => ({
                threads: c.threads,
                text: formatCpu(c.cpuSeconds),
                title: `${c.threads} ${c.threads === 1 ? 'thread' : 'threads'} (${c.machine}): ${c.cpuSeconds.toFixed(1)} CPU seconds`,
            })),
        },
        {
            label: 'Speed-up vs 1',
            cells: cols.map(c => {
                const speed = baseMs / c.ms;
                return {
                    threads: c.threads,
                    text: formatSpeed(speed),
                    title: `${c.threads} ${c.threads === 1 ? 'thread' : 'threads'} (${c.machine}): ${speed.toFixed(2)}× vs 1 thread`,
                };
            }),
        },
        {
            label: 'Scaling efficiency',
            cells: cols.map(c => {
                const speed = baseMs / c.ms;
                const efficiency = Math.round((100 * speed) / c.threads);
                return {
                    threads: c.threads,
                    text: `${efficiency}%`,
                    title: `${c.threads} ${c.threads === 1 ? 'thread' : 'threads'} (${c.machine}): ${efficiency}% scaling efficiency`,
                };
            }),
        },
    ];

    return (
        <section
            className="field-guide fg-rep"
            aria-label={`Representative example: Sum of all 22 TPC-H SF ${sf} queries`}
            style={{ '--fg-columns': cols.length }}
        >
            <div className="fg-caption">DuckDB threads</div>
            <div className="fg-line fg-head">
                <span />
                {cols.map(c => (
                    <span key={c.threads}>{c.threads}</span>
                ))}
            </div>
            {rows.map(row => (
                <div key={row.label} className="fg-line fg-rep-row">
                    <span>{row.label}</span>
                    {row.cells.map(cell => (
                        <span
                            key={cell.threads}
                            className="fg-cell"
                            title={cell.title}
                        >
                            {cell.text}
                        </span>
                    ))}
                </div>
            ))}
            <div className="fg-note">
                DuckDB 2.0.1 · All 22 TPC-H queries at scale factor {sf} (~600m <code>lineitem</code> rows, 29.5 GB database). Each query was warmed up before timing. I used 64 vCPUs (<code>m8id.16xlarge</code>) for 1–64 threads and 384 vCPUs (<code>r8id.96xlarge</code>) for 128–384 threads.
            </div>
        </section>
    );
}
