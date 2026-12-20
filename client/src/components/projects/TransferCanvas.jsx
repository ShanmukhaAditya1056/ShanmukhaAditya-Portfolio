import { useEffect, useRef, useState } from 'react';
import { Application, Container, Graphics, Text } from 'pixi.js';
import 'pixi.js/unsafe-eval'; // Pixi v8 needs this when the page forbids eval-style shader codegen
import { ACCOUNTS, RISK, TRANSFERS, byId, inr } from './transferData.js';
import TransferGraph from './TransferGraph.jsx';
import { num, useThemeVersion } from '../../lib/palette.js';
import { hasWebGL } from '../../lib/webgl.js';

const VIEW_W = 660;
const VIEW_H = 400;
const R = 22;

/** Point on a straight or quadratic edge at t (0..1), trimmed to the node rims. */
function edgeGeometry(t) {
  const a = byId[t.from];
  const b = byId[t.to];
  const c = t.curve ?? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  const at = (u) => ({
    x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * c.x + u * u * b.x,
    y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * c.y + u * u * b.y,
  });
  // Trim: find u where the curve leaves the source rim / enters the target rim.
  let u0 = 0;
  let u1 = 1;
  for (let u = 0; u < 0.5; u += 0.005) if (Math.hypot(at(u).x - a.x, at(u).y - a.y) >= R) { u0 = u; break; }
  for (let u = 1; u > 0.5; u -= 0.005) if (Math.hypot(at(u).x - b.x, at(u).y - b.y) >= R + 3) { u1 = u; break; }
  return { at, u0, u1, mid: at(0.5) };
}

/**
 * PixiJS (WebGL) renderer for the MuleGraph Transfer Explorer. Nodes are clickable; the selected
 * account's outgoing transfers turn red, carry amount labels and animated "money" packets.
 * The HTML account list next to it is the keyboard / screen-reader control (canvas is aria-hidden).
 * Falls back to the SVG graph if WebGL is unavailable. Destroys the app on unmount.
 */
export default function TransferCanvas({ selected, onSelect }) {
  const host = useRef(null);
  const api = useRef(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [failed, setFailed] = useState(() => !hasWebGL());
  const theme = useThemeVersion(); // day/night: rebuild with the new colours

  useEffect(() => {
    if (failed) return undefined;
    let app = null;
    const INK = num('ink');
    const RED = num('red');
    const PANEL = num('cream');
    let destroyed = false;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    (async () => {
      try {
        app = new Application();
        await app.init({ backgroundAlpha: 0, antialias: true, resolution: Math.min(window.devicePixelRatio, 2), autoDensity: true, width: VIEW_W, height: VIEW_H, preference: 'webgl' });
      } catch (err) {
        console.warn('[transfer-explorer] WebGL renderer unavailable, using the SVG graph:', err);
        if (!destroyed) setFailed(true);
        return;
      }
      if (destroyed) {
        app.destroy({ removeView: true }, { children: true, texture: true });
        return;
      }
      app.canvas.setAttribute('aria-hidden', 'true');
      app.canvas.dataset.pixi = 'transfer-explorer';
      app.canvas.style.width = '100%';
      app.canvas.style.height = 'auto';
      host.current.appendChild(app.canvas);

      const edges = new Graphics();
      const packets = new Graphics();
      const labels = new Container();
      const nodes = new Container();
      app.stage.addChild(edges, packets, nodes, labels);

      const nodeViews = {};
      ACCOUNTS.forEach((acc) => {
        const n = new Container();
        n.position.set(acc.x, acc.y);
        n.eventMode = 'static';
        n.cursor = 'pointer';
        n.on('pointertap', () => onSelectRef.current(acc.id));
        const glow = new Graphics().circle(0, 0, R * 2).fill({ color: RED, alpha: 0.18 });
        const disc = new Graphics();
        const id = new Text({ text: acc.id.slice(4), style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fontWeight: '700', fill: INK } });
        id.anchor.set(0.5);
        const role = new Text({ text: acc.role, style: { fontFamily: 'Montserrat, sans-serif', fontSize: 10.5, fill: INK } });
        role.alpha = 0.68;
        role.anchor.set(0.5, 0);
        role.y = R + 5;
        n.addChild(glow, disc, id, role);
        nodes.addChild(n);
        nodeViews[acc.id] = { glow, disc, risk: num(RISK[acc.risk].tone), riskAlpha: RISK[acc.risk].alpha };
      });

      let current = null;
      const draw = (sel) => {
        current = sel;
        edges.clear();
        labels.removeChildren().forEach((c) => c.destroy());
        TRANSFERS.forEach((t) => {
          const out = t.from === sel;
          const inc = t.to === sel;
          const { at, u0, u1 } = edgeGeometry(t);
          const color = out ? RED : INK;
          const alpha = out ? 1 : inc ? 0.55 : 0.2;
          const width = out ? 2.5 : 1.5;
          const p0 = at(u0);
          edges.moveTo(p0.x, p0.y);
          for (let u = u0; u <= u1; u += 0.02) edges.lineTo(at(u).x, at(u).y);
          const pe = at(u1);
          edges.lineTo(pe.x, pe.y).stroke({ width, color, alpha });
          // arrowhead
          const pb = at(u1 - 0.04);
          const ang = Math.atan2(pe.y - pb.y, pe.x - pb.x);
          edges
            .moveTo(pe.x, pe.y)
            .lineTo(pe.x - 9 * Math.cos(ang - 0.45), pe.y - 9 * Math.sin(ang - 0.45))
            .lineTo(pe.x - 9 * Math.cos(ang + 0.45), pe.y - 9 * Math.sin(ang + 0.45))
            .closePath()
            .fill({ color, alpha });
          if (out) {
            const { mid } = edgeGeometry(t);
            const label = new Container();
            const text = new Text({ text: inr(t.amount), style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fill: INK } });
            text.anchor.set(0.5);
            const w = text.width + 14;
            label.addChild(new Graphics().roundRect(-w / 2, -10, w, 20, 10).fill(PANEL).stroke({ width: 1, color: RED }), text);
            label.position.set(mid.x, mid.y);
            labels.addChild(label);
          }
        });
        Object.entries(nodeViews).forEach(([id, v]) => {
          const active = id === sel;
          v.glow.visible = active;
          v.disc.clear().circle(0, 0, R).fill(PANEL).stroke({ width: active ? 3 : 1.6, color: v.risk, alpha: v.riskAlpha });
        });
      };

      // Money packets travelling along the selected account's outgoing transfers.
      let t = 0;
      app.ticker.add((ticker) => {
        if (reduced) return;
        t = (t + ticker.deltaMS / 1400) % 1;
        packets.clear();
        TRANSFERS.filter((tr) => tr.from === current).forEach((tr, i) => {
          const { at, u0, u1 } = edgeGeometry(tr);
          const u = u0 + ((t + i * 0.18) % 1) * (u1 - u0);
          const p = at(u);
          packets.circle(p.x, p.y, 3.5).fill({ color: RED });
        });
      });

      const fit = () => {
        const w = host.current?.clientWidth || VIEW_W;
        const scale = w / VIEW_W;
        app.renderer.resize(w, VIEW_H * scale);
        app.stage.scale.set(scale);
      };
      const ro = new ResizeObserver(fit);
      ro.observe(host.current);
      fit();

      api.current = { draw, ro };
      draw(selected);
    })();

    return () => {
      destroyed = true;
      api.current?.ro.disconnect();
      api.current = null;
      if (app?.renderer) app.destroy({ removeView: true }, { children: true, texture: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  useEffect(() => {
    api.current?.draw(selected);
  }, [selected]);

  if (failed) return <TransferGraph selected={selected} onSelect={onSelect} className="h-auto w-full" />;
  return <div ref={host} className="relative w-full" data-renderer="pixi" />;
}
