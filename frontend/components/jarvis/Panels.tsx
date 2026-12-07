'use client';

/**
 * Panels for the hidden terminal. The brain returns a `ui` object with every
 * reply that has something to show (only after the voice check passed); this
 * file turns that object into a dashboard, log table, chart, graph, file
 * viewer, timeline, switch list or diagnostic tree. Plain SVG/CSS — no
 * chart library to load.
 */
import React from 'react';

type Ui = any;

function BarChart({ labels, values, title }: { labels: string[]; values: number[]; title: string }) {
  const max = Math.max(1, ...values);
  const W = 480, H = 180, pad = 28;
  const bw = (W - pad * 2) / Math.max(1, values.length);
  return (
    <div className="jv-panel-block">
      <div className="jv-panel-title">{title}</div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title}>
        {values.map((v, i) => {
          const h = ((H - pad * 2) * v) / max;
          const x = pad + i * bw + bw * 0.15;
          return (
            <g key={i}>
              <rect x={x} y={H - pad - h} width={bw * 0.7} height={h} className="jv-bar" rx="3" />
              <text x={x + bw * 0.35} y={H - pad - h - 4} textAnchor="middle" className="jv-bar-val">{v}</text>
              <text x={x + bw * 0.35} y={H - 8} textAnchor="middle" className="jv-bar-lbl">{labels[i]}</text>
            </g>
          );
        })}
        <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} className="jv-axis" />
      </svg>
    </div>
  );
}

function Lines({ series }: { series: { times: string[]; cpu: number[]; ram: number[] } }) {
  if (!series || series.cpu.length < 2) {
    return <div className="jv-panel-note">Graph fills in as the server collects samples (every 30 seconds).</div>;
  }
  const W = 480, H = 140;
  const pts = (arr: number[]) => arr.map((v, i) => `${(i / (arr.length - 1)) * (W - 20) + 10},${H - 10 - (Math.min(100, v) / 100) * (H - 20)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="CPU and RAM history">
      <polyline points={pts(series.cpu)} className="jv-line jv-cpu" fill="none" />
      <polyline points={pts(series.ram)} className="jv-line jv-ram" fill="none" />
      <text x="12" y="14" className="jv-bar-lbl">CPU (green) · RAM (amber) — last {series.cpu.length} samples</text>
    </svg>
  );
}

function Tree({ nodes, depth = 0 }: { nodes: any[]; depth?: number }) {
  return (
    <ul className="jv-tree" style={{ paddingLeft: depth ? 18 : 0 }}>
      {nodes.map((n, i) => (
        <li key={i}>
          <span>{n.name}</span>
          {n.status && <span className={`jv-pill ${/offline|unreach|fail/i.test(n.status) ? 'jv-bad' : 'jv-good'}`}>{n.status}</span>}
          {n.children && <Tree nodes={n.children} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}

export default function Panels({ ui }: { ui: Ui }) {
  if (!ui) return null;
  switch (ui.type) {
    case 'dashboard':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          <div className="jv-cards">
            {ui.cards.map((c: any, i: number) => (
              <div className="jv-card" key={i}>
                <div className="jv-card-label">{c.label}</div>
                <div className="jv-card-value">{c.value}</div>
                <div className="jv-card-sub">{c.sub}</div>
              </div>
            ))}
          </div>
          {ui.chart && <BarChart labels={ui.chart.labels} values={ui.chart.values} title={ui.chart.title} />}
          {ui.events?.length > 0 && (
            <table className="jv-grid">
              <tbody>{ui.events.map((r: string[], i: number) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
            </table>
          )}
        </div>
      );
    case 'logs':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          <div className="jv-scroll">
            <table className="jv-grid">
              <thead><tr>{ui.columns.map((c: string) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>{ui.rows.map((r: string[], i: number) => (
                <tr key={i} className={r[3] === 'denied' ? 'jv-row-bad' : ''}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      );
    case 'bar_chart':
      return <div className="jv-panel"><BarChart labels={ui.labels} values={ui.values} title={ui.title} /></div>;
    case 'gauges':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          {ui.gauges.map((g: any) => (
            <div key={g.label} className="jv-gauge">
              <span>{g.label}</span>
              <div className="jv-gauge-track"><div className={`jv-gauge-fill ${g.value > 85 ? 'jv-hot' : ''}`} style={{ width: `${Math.min(100, g.value)}%` }} /></div>
              <span>{Math.round(g.value)}{g.unit}</span>
            </div>
          ))}
          <Lines series={ui.series} />
        </div>
      );
    case 'file':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          <pre className="jv-viewer">{ui.text}</pre>
        </div>
      );
    case 'timeline':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          {ui.items.length === 0 && <div className="jv-panel-note">Nothing has moved between devices yet.</div>}
          <ol className="jv-timeline">
            {ui.items.map((it: any, i: number) => (
              <li key={i}><span className="jv-t-time">{it.time}</span><span className="jv-t-label">{it.label}</span><span className="jv-t-sub">{it.sub}</span></li>
            ))}
          </ol>
        </div>
      );
    case 'switches':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          <div className="jv-cards">
            {ui.items.map((it: any) => (
              <div className="jv-card" key={it.name}>
                <div className="jv-card-label">{it.name}</div>
                <div className={`jv-card-value ${it.state === 'on' ? 'on' : 'jv-off'}`}>{String(it.state).toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>
      );
    case 'tree':
      return (
        <div className="jv-panel">
          <div className="jv-panel-title jv-big">{ui.title}</div>
          <Tree nodes={ui.nodes} />
        </div>
      );
    default:
      return null;
  }
}
