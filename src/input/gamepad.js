// =====================================================================
// THE FORGOTTEN VILLAGE — COMANDAMENT (Fase R4): PlayStation / Xbox / qualsevol comandament estàndard del navegador (Gamepad API)
// =====================================================================
// No toca la lògica del joc: tradueix el comandament a les MATEIXES accions que el teclat i el ratolí.
//   Estic esquerre = moure's (W A S D)          Estic dret = mirar (càmera)
//   A / ✕ i B / ○ = interaccionar (tecla E)      Start / Options = pausa (surt del ratolí capturat, com Esc)
//   Mode tauler de lloses: estic dret = cursor, A/✕ = agafar i deixar la llosa, B/○ = sortir (E), Y/△ = reiniciar (R)
// El navegador només deixa capturar el ratolí amb un clic: la PRIMERA vegada cal clicar la pantalla; després de la pausa, A/✕ prova de tornar al joc.
// Mode pur (`poll(dt, pad)`): es prova a Node sense navegador.
// =====================================================================
export const GP = { deadzone: 0.2, moveOn: 0.4, moveOff: 0.2, yawSpeed: 2.5, pitchSpeed: 1.7, cursorSpeed: 900, buttons: { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 }, menuScroll: 700 };

// Zona morta radial amb reescalat (0 a la zona morta, 1 al màxim) i corba quadràtica: precisió fina al centre, giro ràpid al límit.
export function stick(x, y, dz = GP.deadzone, curve = true) {
  const m = Math.hypot(x, y); if (m <= dz) return [0, 0];
  const k = Math.min(1, (m - dz) / (1 - dz)); const g = (curve ? k * k : k) / m; return [x * g, y * g];
}

export function createGamepad(h) {
  const held = { forward: false, back: false, left: false, right: false }; const prev = {}; let dragging = false;
  const key = (code, down) => h.key(code, down);
  const press = (pad, i) => !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.5));
  const edge = (pad, name) => { const now = press(pad, GP.buttons[name]); const was = !!prev[name]; prev[name] = now; return { down: now && !was, up: !now && was, now }; };
  const dirKey = (name, code, on) => { const was = held[name]; if (on !== was) { held[name] = on; key(code, on); } };
  function releaseAll() { for (const [n, c] of [['forward', 'KeyW'], ['back', 'KeyS'], ['left', 'KeyA'], ['right', 'KeyD']]) if (held[n]) { held[n] = false; key(c, false); } if (dragging) { dragging = false; h.drag(false); } }
  const api = {
    // Un fotograma. `pad` = objecte Gamepad (axes[], buttons[]) o null.
    poll(dt, pad) {
      if (!pad) { releaseAll(); return; }
      const start = edge(pad, 'START'); const a = edge(pad, 'A'); const b = edge(pad, 'B'); const y = edge(pad, 'Y');
      if (!h.active()) {   // ratolí lliure (portada o pausa)
        releaseAll();
        if (h.menu && h.menu.visible()) {   // Fase Z3.4: navegació pel menú de pausa (creu/estic: moure's en 2D; A: triar; LB/RB: pestanya; estic dret: desplaçar; B/Start: tornar al joc)
          const m = h.menu; const dy = pad.axes[3] || 0; if (Math.abs(dy) > 0.25) m.scroll(dy * GP.menuScroll * dt);
          const up = edge(pad, 'UP'); const dn = edge(pad, 'DOWN'); const lf = edge(pad, 'LEFT'); const rt = edge(pad, 'RIGHT'); const lb = edge(pad, 'LB'); const rb = edge(pad, 'RB');
          const lx = pad.axes[0] || 0; const ly = pad.axes[1] || 0; const sx = (lx > 0.6 ? 1 : lx < -0.6 ? -1 : 0); const sy = (ly > 0.6 ? 1 : ly < -0.6 ? -1 : 0);
          const stX = sx !== (prev.sx || 0) ? sx : 0; const stY = sy !== (prev.sy || 0) ? sy : 0; prev.sx = sx; prev.sy = sy;
          if (up.down || stY < 0) m.move('up'); else if (dn.down || stY > 0) m.move('down'); else if (lf.down || stX < 0) m.move('left'); else if (rt.down || stX > 0) m.move('right');   // navegació espacial: esquerra/dreta per la barra de pestanyes, amunt/avall cap al contingut
          if (lb.down) m.tab(-1); if (rb.down) m.tab(1);
          if (a.down) m.activate(); if (b.down || start.down) h.resume();
          return;
        }
        if (start.down || a.down) h.resume(); return;
      }
      if (start.down) { releaseAll(); h.pause(); return; }
      const [lx, ly] = stick(pad.axes[0] || 0, pad.axes[1] || 0, GP.deadzone, false); const [rx, ry] = stick(pad.axes[2] || 0, pad.axes[3] || 0); const mode = h.slab();
      if (mode === 'off') {
        const on = (isHeld, v, neg) => (neg ? (isHeld ? v < -GP.moveOff : v < -GP.moveOn) : (isHeld ? v > GP.moveOff : v > GP.moveOn));
        dirKey('forward', 'KeyW', on(held.forward, ly, true)); dirKey('back', 'KeyS', on(held.back, ly, false)); dirKey('left', 'KeyA', on(held.left, lx, true)); dirKey('right', 'KeyD', on(held.right, lx, false));
        if (rx || ry) h.look(rx * GP.yawSpeed * dt, ry * GP.pitchSpeed * dt);
        if (a.down || b.down) { key('KeyE', true); key('KeyE', false); }
      } else {
        releaseAll();
        if (mode === 'on') {
          if (rx || ry || lx || ly) h.cursor((rx + lx) * GP.cursorSpeed * dt, (ry + ly) * GP.cursorSpeed * dt);
          if (a.down) { dragging = true; h.drag(true); } if (a.up && dragging) { dragging = false; h.drag(false); }
          if (y.down) { key('KeyR', true); key('KeyR', false); }
        }
        if (b.down) { key('KeyE', true); key('KeyE', false); }
      }
    },
    // Bucle propi amb requestAnimationFrame (només al navegador).
    start(win = typeof window !== 'undefined' ? window : null) {
      if (!win || !win.navigator || !win.navigator.getGamepads) return false;
      let last = (win.performance || Date).now();
      const loop = () => { const t = (win.performance || Date).now(); const dt = Math.min(0.1, (t - last) / 1000); last = t; let pad = null; try { for (const p of win.navigator.getGamepads() || []) if (p && p.connected) { pad = p; break; } } catch (e) { pad = null; } api.poll(dt, pad); win.requestAnimationFrame(loop); };
      win.requestAnimationFrame(loop); return true;
    },
  };
  return api;
}
