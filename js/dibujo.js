// ═══════════════════════════════════════════════════════════════════
//  DIBUJOS DE LA ESCENA DE ÓRBITAS
//  Cada objeto del boceto aprobado (capturas/escena-orbitas/boceto.html),
//  pasado a p5 con sus mismas coordenadas, contornos, degradados y brillos:
//  el cielo con la Vía Láctea, la Tierra con continentes, nubes y noche, la
//  montaña imaginaria con su cañón de bronce, la bala de hierro, el Sol con
//  gránulos y manchas, los ocho planetas y las dos estrellas. Una sola
//  perspectiva: vista desde arriba del plano de la órbita, con la luz desde
//  arriba a la izquierda (la Tierra) o desde el Sol (los planetas).
//  Usa las primitivas de js/dibujo-comun.js (forma, R, E, T…) sobre cx2(),
//  así que vale también para los lienzos auxiliares que se guardan en caché.
// ═══════════════════════════════════════════════════════════════════

const INK = '#071a2b';

// Colores fijos de la escena: v en verde, fuerza (peso) en rosa, estrellas naranja y azul
Object.assign(CF, {
    V: '#5ee89a', F: '#ff7d8a', S1: '#ffab5c', S2: '#8cc8ff', mut: '#b5d3ec',
    headBg: '#0e2238', headEdge: '#9fb9cc', chip: '#0b2236', rotulo: '#cfe3f3',
    sello: '#a5281b', selloFondo: '#fff6d6',
});
Object.assign(GR, {
    espacio: ['r', [0.55, 0.45, 0.85], [[0, '#0d1d38'], [0.55, '#070f22'], [1, '#03060f']]],
    crono:   ['l', [0, 0, 0, 1], [[0, '#fbfdff'], [0.6, '#e3ebf2'], [1, '#c3d0dc']]],
});

// ── Utilidades ─────────────────────────────────────────────────────
const fx = (n, d = 2) => i18n.num(n, d);
// Número con el signo menos tipográfico («−2,0»); −0 se escribe 0
const n1 = (v, d = 1) => (v < -0.5 * Math.pow(10, -d) ? '−' : '') + i18n.num(Math.abs(v), d);
// Miles con espacio fino: 27 360
// Miles con espacio (27 360), solo a partir de 10 000, como pide la RAE (2017, 6198)
const miles = (v) => { const n = Math.round(Math.abs(v)), s = String(n); return (v < -0.5 ? '−' : '') + (n < 10000 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')); };
function grupo(o, fn) {
    const c = cx2(); c.save();
    if (o.x || o.y) c.translate(o.x || 0, o.y || 0);
    if (o.rot) c.rotate(o.rot * Math.PI / 180);
    if (o.sx || o.sy) c.scale(o.sx || 1, o.sy || 1);
    else if (o.s && o.s !== 1) c.scale(o.s, o.s);
    if (o.op != null) c.globalAlpha *= o.op;
    fn(); c.restore();
}
function TL(x, y, s, o) {
    const ctx = cx2(), ls = o.ls || 0;
    if (ls && 'letterSpacing' in ctx) { ctx.letterSpacing = ls + 'px'; T(x, y, s, o); ctx.letterSpacing = '0px'; }
    else T(x, y, s, o);
}
function caber(s, w, o) { let fs = o.fs; while (fs > 9 && anchoT(s, Object.assign({}, o, { fs })) > w) fs -= 0.5; return fs; }
// Parte un texto en líneas sin separar el número de su unidad
const PEGAR = /(\d) (ua²|ua|AU|UA|yr|years|year|años|año|anys|any|anos|ano|urte|meses|mes|mesos|months|month|km\/s|km\/h|km|MJ\/kg|MJ|M☉|min|m\/s²|%|veces)(?=$|[\s.,;:)])/g;
function partir(txt, w, o) {
    const pal = pegarUnidades(txt).replace(PEGAR, '$1 $2').split(/[ \t\n]+/), out = []; let l = '';
    for (const p of pal) { const pr = l ? l + ' ' + p : p; if (l && anchoT(pr, o) > w) { out.push(l); l = p; } else l = pr; }
    if (l) out.push(l);
    return out;
}
// Degradados con coordenadas de la escena
function radial(cx, cy, r, paradas, fx0, fy0) {
    const g = cx2().createRadialGradient(fx0 == null ? cx : fx0, fy0 == null ? cy : fy0, 0, cx, cy, r);
    paradas.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
}
function lineal(x1, y1, x2, y2, paradas) {
    const g = cx2().createLinearGradient(x1, y1, x2, y2);
    paradas.forEach(([o, c]) => g.addColorStop(o, c));
    return g;
}
// Desenfoque (como el feGaussianBlur del boceto) con la sombra del lienzo: la forma se
// dibuja fuera y solo queda su sombra difuminada, del color dado. Funciona en todos los navegadores.
function difuso(col, sigma, fn) {
    const c = cx2(), k = c.getTransform().a, LEJOS = 5000;
    c.save();
    c.shadowColor = col; c.shadowBlur = 2 * sigma * k; c.shadowOffsetX = LEJOS * k;
    c.translate(-LEJOS, 0);
    fn();
    c.restore();
}

// ── Piezas de interfaz dibujadas ───────────────────────────────────
function card(x, y, w, h, r = 24, fill) {
    if (THEME.fun) forma(R(x + 4, y + 5, w, h, r), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, r), { f: fill || THEME.cardBg, s: THEME.cardEdge, sw: 1.5 });
}
function chispaB(x, y, r) {
    let p = '';
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, rr = i % 2 ? r * 0.42 : r; p += `${i ? 'L' : 'M'}${x + Math.cos(a) * rr} ${y + Math.sin(a) * rr}`; }
    forma(p + 'Z', { f: CF.cam, s: INK, sw: 1.8, lj: 'round' });
}
// Rótulo en píldora oscura (dentro de la escena: colores fijos)
function chip(x, y, lab, col, fs = 14.5) {
    const w = anchoT(lab, { fs, w: 600 }) + 18, h = fs + 9;
    forma(R(x - w / 2, y - h / 2, w, h, h / 2), { f: CF.chip, fo: 0.92, s: col, sw: 1.8 });
    T(x, y + fs * 0.36, lab, { fs, w: 600, a: 'middle', c: col });
    return w;
}
function flecha(x1, y1, x2, y2, col, w = 2.4, hd = 9, borde) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (t) => [x2 - hd * Math.cos(a + t), y2 - hd * Math.sin(a + t)];
    const ex = x2 - hd * 0.7 * Math.cos(a), ey = y2 - hd * 0.7 * Math.sin(a);
    const tri = P([x2, y2], p(0.45), p(-0.45));
    if (borde) {
        forma(`M${x1} ${y1}L${ex} ${ey}`, { s: INK, sw: w + 3.5, lc: 'round' });
        forma(tri, { f: INK, s: INK, sw: 3.5, lj: 'round' });
    }
    forma(`M${x1} ${y1}L${ex} ${ey}`, { s: col, sw: w, lc: 'round' });
    forma(tri, { f: col, s: col, sw: 1, lj: 'round' });
}
// Vector con borde de tinta y su letra con halo, más allá de la punta
function vec(x1, y1, x2, y2, col, lab, dl = 14, fs = 16) {
    if (Math.hypot(x2 - x1, y2 - y1) < 6) return;
    const a = Math.atan2(y2 - y1, x2 - x1);
    flecha(x1, y1, x2, y2, col, 3.4, 12, true);
    if (lab) T(x2 + Math.cos(a) * dl, y2 + Math.sin(a) * dl + 5, lab, { fs, w: 700, a: 'middle', c: col, borde: INK, bw: 4 });
}
// Marca de rombo (perigeo, apogeo…) con su rótulo desplazado
function marcaP(x, y, col, lab, dx, dy, fs = 13) {
    forma(`M${x} ${y - 7}L${x + 7} ${y}L${x} ${y + 7}L${x - 7} ${y}Z`, { f: col, s: INK, sw: 2 });
    if (lab) chip(x + dx, y + dy, lab, col, fs);
}
// Sello del momento clave (doble borde, girado −5°)
function selloEsc(x, y, t, sub, m, t0) {
    const w = m ? 250 : 316, h = m ? 68 : 82;
    const k = salto(t0);
    grupo({ x: x + w / 2, y: y + h / 2, rot: -5, s: k }, () => {
        grupo({ x: -w / 2, y: -h / 2 }, () => {
            forma(R(3, 4, w, h, 10), { f: INK, op: 0.35 });
            forma(R(0, 0, w, h, 10), { f: CF.selloFondo, s: CF.sello, sw: 3.5 });
            forma(R(5, 5, w - 10, h - 10, 7), { s: CF.sello, sw: 1.2 });
            TL(w / 2, m ? 31 : 38, t, { fs: caber(t, w - 24, { fs: m ? 19 : 23, w: 700 }), w: 700, a: 'middle', c: CF.sello, ls: 1.2 });
            T(w / 2, m ? 53 : 63, sub, { fs: caber(sub, w - 22, { fs: m ? 13 : 15, w: 600 }), w: 600, a: 'middle', c: CF.sello });
        });
    });
}
// Anillo amarillo con dos chispas (lo que hay que mirar)
function anillo(x, y, r) {
    forma(E(x, y, r, r), { s: INK, sw: 7 });
    forma(E(x, y, r, r), { s: CF.cam, sw: 3.5 });
    chispaB(x + r * 0.95, y - r * 0.85, 8); chispaB(x - r * 0.95, y + r * 0.6, 6);
}
// Rótulo gris de la escena (qué está a escala y qué no)
function rotuloEsc(x, y, t, fs = 13.5) {
    // En el móvil, el cronómetro ocupa la esquina de arriba a la derecha: si el rótulo no cabe a su izquierda, se parte en dos líneas
    const ow = { fs, sys: true }, maxW = LAY && LAY.movil ? LAY.mundo.w - x - 82 : Infinity;
    let lin = [t];
    if (anchoT(t, ow) + 22 > maxW) lin = partir(t, maxW - 22, ow);
    const w = Math.max(...lin.map(l => anchoT(l, ow))) + 22, lh = letraLegible(fs) * 1.25, h = lin.length === 1 ? fs + 12 : lh * lin.length + 10;
    forma(R(x, y, w, h, Math.min(h / 2, 15)), { f: '#0b2236', fo: 0.72 });
    lin.forEach((l, i) => T(x + 11, lin.length === 1 ? y + fs + 3.5 : y + 5 + lh * (i + 0.8), l, { fs, c: CF.rotulo, sys: true }));
    return w;
}
// Aviso rojo: la escala de distancias está comprimida
function avisoRojo(x, y, t, fs = 12.5) {
    const w = anchoT(t, { fs, w: 700, sys: true }) + 24, h = fs + 12.5;
    forma(R(x, y, w, h, h / 2), { f: '#3a0d10', fo: 0.85, s: '#ff6b6b', sw: 1.5 });
    T(x + 12, y + fs + 4.5, t, { fs, w: 700, c: '#ff9b9b', sys: true });
}
// Cronómetro de pizarra, de frente
function cronometro(x, y, t, sc = 1) {
    grupo({ x, y, s: sc }, () => {
        forma(R(22, -7, 18, 9, 3), { f: '#9aaab8', s: INK, sw: 2.2 });
        forma(R(72, -7, 18, 9, 3), { f: '#ff8a6a', s: INK, sw: 2.2 });
        forma(R(4, 5, 112, 58, 14), { f: INK, op: 0.5 });
        forma(R(0, 0, 112, 58, 14), { f: 'g:crono', bb: [0, 0, 112, 58], s: INK, sw: 3 });
        forma(R(10, 9, 92, 40, 8), { f: CF.headBg, s: CF.headEdge, sw: 2 });
        forma(R(14, 12, 34, 4, 2), { f: '#fff', op: 0.12 });
        T(56, 37, t, { fs: caber(t, 86, { fs: 22, w: 700 }), w: 700, a: 'middle', c: '#fff' });
    });
}
// Velocímetro en km/s (esfera de 0 a max), aguja verde
function velo(cx, cy, r, v, max, ud, etq) {
    forma(E(cx + 3, cy + 4, r, r), { f: INK, op: 0.45 });
    forma(E(cx, cy, r, r), { f: 'g:crono', bb: [cx - r, cy - r, 2 * r, 2 * r], s: INK, sw: 3 });
    forma(E(cx, cy, r - 7, r - 7), { f: CF.headBg, s: CF.headEdge, sw: 1.6 });
    const a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, ang = (u) => a0 + (a1 - a0) * u / max;
    let fino = '', grueso = '';
    for (let i = 0; i <= 8; i++) {
        const u = max * i / 8, a = ang(u), big = i % 2 === 0, r2 = r - (big ? 16 : 13);
        const d = `M${cx + Math.cos(a) * (r - 9)} ${cy + Math.sin(a) * (r - 9)}L${cx + Math.cos(a) * r2} ${cy + Math.sin(a) * r2}`;
        if (big) grueso += d; else fino += d;
        if (big && i > 0 && i < 8) T(cx + Math.cos(a) * (r - 24), cy + Math.sin(a) * (r - 24) + 3.5, String(Math.round(u)), { fs: 9.5, w: 600, a: 'middle', c: '#b5d3ec', sys: true });
    }
    forma(grueso, { s: '#dbe9f5', sw: 2 });
    forma(fino, { s: '#dbe9f5', sw: 1.2 });
    const a = ang(Math.min(v, max));
    forma(`M${cx} ${cy}L${cx + Math.cos(a) * (r - 12)} ${cy + Math.sin(a) * (r - 12)}`, { s: CF.V, sw: 3, lc: 'round' });
    forma(E(cx, cy, 4, 4), { f: '#dbe9f5', s: INK, sw: 1.5 });
    T(cx, cy + r * 0.6, n1(v, 1), { fs: 13, w: 700, a: 'middle', c: '#fff', sys: true });
    T(cx, cy + r * 0.6 + 11, ud, { fs: 8.5, w: 600, a: 'middle', c: '#b5d3ec', sys: true });
    const we = Math.max(68, anchoT(etq, { fs: 12, w: 700 }) + 16);
    forma(R(cx - we / 2, cy + r + 5, we, 18, 9), { f: '#0b2236', fo: 0.8 });
    T(cx, cy + r + 18, etq, { fs: 12, w: 700, a: 'middle', c: CF.rotulo });
}

// ═════════ CIELO: estrellas de varios tamaños y colores, alguna con destello en cruz, y la Vía Láctea muy suave ═════════
function cielo(W, H, n = 170) {
    semilla = 11;
    forma(R(0, 0, W, H), { f: 'g:espacio', bb: [0, 0, W, H] });
    const via = `M${-W * 0.1} ${H * 0.95}C${W * 0.25} ${H * 0.55} ${W * 0.6} ${H * 0.45} ${W * 1.1} ${H * 0.02}L${W * 1.1} ${H * 0.32}C${W * 0.62} ${H * 0.7} ${W * 0.3} ${H * 0.8} ${-W * 0.1} ${H * 1.2}Z`;
    difuso('#9fb3e6', 10, () => forma(via, { f: lineal(-W * 0.1, H * 0.02, W * 1.1, H * 1.2, [[0, 'rgba(127,155,214,0)'], [0.5, 'rgba(159,179,230,0.16)'], [1, 'rgba(127,155,214,0)']]) }));
    const cols = ['#ffffff', '#dfe9ff', '#fff1d6', '#cfe0ff', '#ffe2c4'];
    for (let i = 0; i < n; i++) {
        const x = rnd() * W, y = rnd() * H, r = 0.35 + Math.pow(rnd(), 3) * 1.5, o = 0.35 + rnd() * 0.6, c = cols[Math.floor(rnd() * 5)];
        forma(E(x, y, r, r), { f: c, op: o });
        if (r > 1.5) forma(`M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}`, { s: c, sw: 0.7, op: 0.55 });
    }
}

// ═════════ LA TIERRA: océano, continentes inventados (no es un mapa), desiertos, nubes, noche y atmósfera ═════════
function tierra(cx, cy, Rr) {
    const k = Rr / 100;
    forma(E(cx, cy, Rr * 1.16, Rr * 1.16), { f: radial(cx, cy, Rr * 1.16, [[0.86, 'rgba(127,208,255,0)'], [0.92, 'rgba(127,208,255,0.55)'], [1, 'rgba(127,208,255,0)']]) });
    forma(E(cx + 5, cy + 7, Rr, Rr), { f: INK, op: 0.5 });
    recortar(E(cx, cy, Rr, Rr), () => {
        forma(E(cx, cy, Rr, Rr), { f: radial(cx - 0.24 * Rr, cy - 0.32 * Rr, 1.56 * Rr, [[0, '#5fb4f0'], [0.45, '#2a7cc4'], [0.85, '#14508f'], [1, '#0d3768']]) });
        semilla = 5;
        const blob = (x0, y0, r0, n) => {
            const ks = [2, 3, 4, 5, 7, 9].map(q => [q, (rnd() - 0.5) * (0.42 / q * 2.2), rnd() * 6.28]);
            let d = '';
            for (let i = 0; i <= n; i++) {
                const t = i / n * 6.283; let rr = r0;
                ks.forEach(([q, am, ph]) => { rr += r0 * am * Math.sin(q * t + ph); });
                d += (i ? 'L' : 'M') + (cx + (x0 + rr * Math.cos(t)) * k).toFixed(1) + ' ' + (cy + (y0 + rr * Math.sin(t) * 0.92) * k).toFixed(1);
            }
            return d + 'Z';
        };
        const conts = [[-42, -30, 34], [46, -36, 30], [30, 46, 20], [-58, 46, 14], [-8, 8, 9], [78, 18, 8], [-86, -6, 6], [8, -78, 10]];
        conts.forEach(([x0, y0, r0]) => {
            const d = blob(x0, y0, r0, 90);
            const bx = cx + (x0 - r0) * k, by = cy + (y0 - r0) * k, bw = 2 * r0 * k;
            forma(d, { f: '#ecdcab', s: '#ecdcab', sw: 3.2 * k, lj: 'round', op: 0.85 });
            forma(d, { f: lineal(bx, by, bx + bw, by + bw, [[0, '#8cc66a'], [0.5, '#5a9e4b'], [1, '#3f7a3a']]), s: '#2f5f2c', sw: 1 * k, lj: 'round' });
            if (r0 > 18) {
                const dd = blob(x0 + r0 * 0.25, y0 - r0 * 0.2, r0 * 0.38, 60);
                const qx = cx + (x0 + r0 * 0.25 - r0 * 0.38) * k, qy = cy + (y0 - r0 * 0.2 - r0 * 0.38) * k, qw = 0.76 * r0 * k;
                forma(dd, { f: lineal(qx, qy, qx + qw, qy + qw, [[0, '#e6cf8f'], [1, '#c7a466']]), op: 0.9 });
                forma(blob(x0 - r0 * 0.3, y0 + r0 * 0.25, r0 * 0.22, 50), { f: '#3d7a37', op: 0.8 });
            }
        });
        forma(E(cx - 46 * k, cy - 24 * k, 3.5 * k, 2.2 * k) + E(cx + 52 * k, cy - 30 * k, 2.5 * k, 1.6 * k), { f: '#3a8fd6' });
        // nubes: bandas que siguen la curvatura y dos remolinos (difuminadas)
        difuso('rgba(255,255,255,1)', 1, () => {
            [[-70, 0.9, 6], [-38, 1, 4.5], [-6, 0.95, 5.5], [28, 1, 4], [58, 0.85, 6], [82, 0.6, 4]].forEach(([lat, len, wd], i) => {
                const yy = lat, half = Math.sqrt(Math.max(0, 1e4 - yy * yy)) * len, x0 = -half + (i % 2 ? 18 : -6), x1 = half * (0.4 + 0.25 * (i % 3));
                forma(`M${cx + x0 * k} ${cy + yy * k}Q${cx + (x0 + x1) / 2 * k} ${cy + (yy - 8 + (i % 3) * 5) * k} ${cx + x1 * k} ${cy + (yy + 3) * k}`, { s: '#fff', sw: wd * k, lc: 'round', op: 0.38 });
            });
            [[24, -6, 9], [-62, 10, 7]].forEach(([x0, y0, r0]) => {
                let d = '';
                for (let i = 0; i <= 60; i++) { const t = i / 60 * 9.4, rr = r0 * (1 - i / 70); d += (i ? 'L' : 'M') + (cx + (x0 + rr * Math.cos(t)) * k).toFixed(1) + ' ' + (cy + (y0 + rr * 0.7 * Math.sin(t)) * k).toFixed(1); }
                forma(d, { s: '#fff', sw: 2.6 * k, lc: 'round', lj: 'round', op: 0.7 });
            });
        });
        // noche y relieve: sombra hacia abajo a la derecha, brillo arriba a la izquierda
        forma(E(cx, cy, Rr, Rr), { f: radial(cx - Rr * 0.55, cy - Rr * 0.6, Rr * 2.05, [[0.45, 'rgba(2,8,20,0)'], [0.78, 'rgba(2,8,20,0.55)'], [1, 'rgba(2,8,20,0.85)']]) });
        grupo({ x: cx - Rr * 0.38, y: cy - Rr * 0.42, rot: -35 }, () => forma(E(0, 0, Rr * 0.32, Rr * 0.2), { f: '#fff', op: 0.09 }));
    });
    forma(E(cx, cy, Rr, Rr), { s: INK, sw: 3 });
    forma(E(cx, cy, Rr - 2.5, Rr - 2.5), { s: '#9ad8ff', sw: 1.6, op: 0.5 });
}

// ═════════ MONTAÑA IMAGINARIA DE NEWTON, con nieve y el cañón de bronce en la cima ═════════
function montana(cx, cy, Rr, H) {
    const top = cy - Rr - H, b = Rr * Math.sin(0.2), by = cy - Rr * Math.cos(0.2);
    const perfil = `M${cx - b - 6} ${by + 4}Q${cx - b * 0.6} ${by - H * 0.25} ${cx - b * 0.35} ${top + H * 0.42}L${cx - 12} ${top + H * 0.12}L${cx - 4} ${top + 3}L${cx + 4} ${top + 2}L${cx + 11} ${top + H * 0.16}L${cx + b * 0.3} ${top + H * 0.38}Q${cx + b * 0.62} ${by - H * 0.22} ${cx + b + 6} ${by + 4}`;
    grupo({ x: 4, y: 4 }, () => forma(perfil + 'Z', { f: INK, op: 0.35 }));
    forma(`M${cx - b - 6} ${by + 4}Q${cx - b * 0.6} ${by - H * 0.25} ${cx - b * 0.35} ${top + H * 0.42}L${cx - 12} ${top + H * 0.12}L${cx - 4} ${top + 3}L${cx} ${top + H * 0.3}L${cx - 2} ${cy - Rr + 6}Z`,
        { f: lineal(cx - b - 6, 0, cx, 0, [[0, '#b8a48c'], [1, '#8d7a66']]) });
    forma(`M${cx - 4} ${top + 3}L${cx + 4} ${top + 2}L${cx + 11} ${top + H * 0.16}L${cx + b * 0.3} ${top + H * 0.38}Q${cx + b * 0.62} ${by - H * 0.22} ${cx + b + 6} ${by + 4}L${cx - 2} ${cy - Rr + 6}L${cx} ${top + H * 0.3}Z`,
        { f: lineal(cx - 4, 0, cx + b + 6, 0, [[0, '#6e5f50'], [1, '#4d4137']]) });
    // grietas y estratos
    forma(`M${cx - b * 0.5} ${by - H * 0.15}L${cx - b * 0.3} ${by - H * 0.32}M${cx + b * 0.45} ${by - H * 0.12}L${cx + b * 0.2} ${by - H * 0.36}M${cx - 6} ${top + H * 0.55}L${cx - 14} ${top + H * 0.75}`, { s: INK, sw: 1.4, op: 0.45 });
    // nieve de la cima con borde irregular
    forma(`M${cx - 12} ${top + H * 0.12}L${cx - 4} ${top + 3}L${cx + 4} ${top + 2}L${cx + 11} ${top + H * 0.16}L${cx + 15} ${top + H * 0.3}L${cx + 9} ${top + H * 0.26}L${cx + 5} ${top + H * 0.36}L${cx} ${top + H * 0.27}L${cx - 5} ${top + H * 0.38}L${cx - 9} ${top + H * 0.27}L${cx - 16} ${top + H * 0.32}Z`,
        { f: '#f4f9ff', s: INK, sw: 1.6, lj: 'round' });
    forma(perfil, { s: INK, sw: 2.6, lj: 'round' });
    canon(cx, top + 2);
}
// Cañón: plataforma nevada, cureña de madera con rueda y tubo de bronce en horizontal (hacia la derecha)
function canon(gx, gy) {
    forma(`M${gx - 15} ${gy + 5}Q${gx - 12} ${gy - 1} ${gx} ${gy - 1.5}Q${gx + 12} ${gy - 1} ${gx + 15} ${gy + 5}L${gx + 9} ${gy + 9}L${gx - 9} ${gy + 9}Z`, { f: '#eef6ff', s: INK, sw: 1.6, lj: 'round' });
    grupo({ x: gx, y: gy, s: 1.35 }, () => {
        const madera = lineal(0, -9, 0, 1, [[0, '#a5683a'], [1, '#6b3f20']]);
        const bronce = lineal(0, -18.5, 0, -6.5, [[0, '#f3c983'], [0.35, '#c98d3e'], [1, '#7a4f1c']]);
        forma(R(-9, -9, 16, 8, 2), { f: madera, s: INK, sw: 1.6 });
        forma(R(-12, -17, 30, 9, 4), { f: bronce, s: INK, sw: 1.8 });
        forma(R(15, -18.5, 5, 12, 2), { f: bronce, s: INK, sw: 1.6 });
        forma(R(-9, -15.5, 20, 2, 1), { f: '#fff', op: 0.5 });
        forma(E(-3, -4, 5.5, 5.5), { f: lineal(0, -9.5, 0, 1.5, [[0, '#a5683a'], [1, '#6b3f20']]), s: INK, sw: 1.6 });
        forma(E(-3, -4, 1.6, 1.6), { f: INK });
    });
}
// Bala de hierro con brillo
function bala(x, y, r = 7) {
    forma(E(x + 1.5, y + 2, r, r), { f: INK, op: 0.5 });
    forma(E(x, y, r, r), { f: radial(x - 0.34 * r, y - 0.4 * r, 1.6 * r, [[0, '#d9e2ea'], [0.35, '#7d8a96'], [1, '#2b333b']]), s: INK, sw: 2 });
    forma(E(x - r * 0.35, y - r * 0.38, r * 0.28, r * 0.28), { f: '#fff', op: 0.7 });
}

// ═════════ EL SOL: fotosfera con oscurecimiento del borde, gránulos y dos manchas; corona suave. Sin llamas: no es fuego ═════════
function sol(cx, cy, Rr, conCorona = true) {
    semilla = 29;
    if (conCorona) forma(E(cx, cy, Rr * 3.4, Rr * 3.4), { f: radial(cx, cy, Rr * 3.4, [[0, 'rgba(255,242,184,0.95)'], [0.35, 'rgba(255,198,90,0.45)'], [0.7, 'rgba(255,154,46,0.12)'], [1, 'rgba(255,138,30,0)']]) });
    recortar(E(cx, cy, Rr, Rr), () => {
        forma(E(cx, cy, Rr, Rr), { f: radial(cx - 0.16 * Rr, cy - 0.2 * Rr, 1.4 * Rr, [[0, '#fffbe2'], [0.45, '#ffe27a'], [0.85, '#ffb43c'], [1, '#f08a1c']]) });
        let claros = '', oscuros = '';
        for (let i = 0; i < Math.round(Rr * 3); i++) {
            const a = rnd() * 6.283, d = Math.sqrt(rnd()) * Rr, rr = Rr * 0.05 + rnd() * Rr * 0.05, cl = rnd() < 0.5;
            const g = E(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr, rr);
            if (cl) claros += g; else oscuros += g;
        }
        forma(claros, { f: '#fff6c9', op: 0.35 });
        forma(oscuros, { f: '#f29b2a', op: 0.35 });
        forma(E(cx + Rr * 0.32, cy + Rr * 0.18, Rr * 0.09, Rr * 0.06), { f: '#9a4a10', op: 0.75 });
        forma(E(cx + Rr * 0.42, cy + Rr * 0.26, Rr * 0.05, Rr * 0.035), { f: '#9a4a10', op: 0.6 });
        difuso('rgba(255,255,255,0.25)', 3, () => forma(E(cx - Rr * 0.34, cy - Rr * 0.36, Rr * 0.28, Rr * 0.28), { f: '#fff' }));
    });
    forma(E(cx, cy, Rr, Rr), { s: '#c4600e', sw: 2 });
}

// ═════════ PLANETAS: cada uno con su aspecto; la cara opuesta al Sol, en sombra ═════════
const BASE_PL = {
    mercurio: ['#d9d4cc', '#9c958c', '#5f5a54'], venus: ['#fff3d1', '#e8cd8e', '#b0894a'], tierra: ['#8fd0ff', '#2f7fc4', '#16497a'],
    marte: ['#ffb08a', '#d0603a', '#7e2c18'], jupiter: ['#f6e3c4', '#d8b48a', '#9c7350'], saturno: ['#fbefc9', '#e3cc8e', '#a98a52'],
    urano: ['#e2fbff', '#9fe0ea', '#5aa3b4'], neptuno: ['#9fc4ff', '#3f6fe0', '#1d3a94'], roca: ['#e7dccb', '#b49a7a', '#6d5a44'],
};
// parte: 'todo' (el planeta entero), o por capas para los sprites: 'A' (anillo de atrás, sombra y cuerpo),
// 'B' (cara en sombra) y 'C' (brillo, contorno y anillo de delante)
function planeta(tipo, x, y, r, sx, sy, parte = 'todo') {
    const pA = parte === 'todo' || parte === 'A', pB = parte === 'todo' || parte === 'B', pC = parte === 'todo' || parte === 'C';
    const a = Math.atan2(y - sy, x - sx), dx = Math.cos(a) * r, dy = Math.sin(a) * r, base = BASE_PL[tipo];
    const anilloS = (delante) => {
        const rx = r * 2.15, ry = r * 0.62;
        grupo({ x, y, rot: -16 }, () => {
            const arco = (k) => `M${-rx * k} 0A${rx * k} ${ry * k} 0 0 ${delante ? 0 : 1} ${rx * k} 0`;
            forma(arco(1), { s: INK, sw: r * 0.62 + 3 });
            forma(arco(1), { s: '#d9c48f', sw: r * 0.62 });
            forma(arco(0.86), { s: '#8a744a', sw: 1.2 });
        });
    };
    if (pA && tipo === 'saturno') anilloS(false);
    if (pA) forma(E(x + 1.5, y + 2, r, r), { f: INK, op: 0.45 });
    recortar(E(x, y, r, r), () => {
        if (pA) {
            forma(E(x, y, r, r), { f: radial(x - 0.28 * r, y - 0.36 * r, 1.6 * r, [[0, base[0]], [0.55, base[1]], [1, base[2]]]) });
            if (tipo === 'jupiter' || tipo === 'saturno') {
                const bs = tipo === 'jupiter' ? [[-0.55, 0.14, '#b98b5f'], [-0.22, 0.18, '#c99a6c'], [0.12, 0.16, '#a8784f'], [0.42, 0.12, '#c49a70'], [0.68, 0.1, '#b08560']]
                    : [[-0.4, 0.12, '#d9c08a'], [0.05, 0.14, '#cdb07a'], [0.45, 0.1, '#d6bd86']];
                bs.forEach(([o, h, c]) => forma(R(x - r, y + o * r, 2 * r, h * r), { f: c, op: 0.85 }));
                if (tipo === 'jupiter') forma(E(x + r * 0.28, y + r * 0.3, r * 0.2, r * 0.12), { f: '#c8553a', s: '#8a3424', sw: 1 });
            }
            if (tipo === 'tierra') {
                forma(`M${x - r * 0.6} ${y - r * 0.3}q${r * 0.3} ${-r * 0.4} ${r * 0.6} ${-r * 0.1}q${r * 0.1} ${r * 0.4} ${-r * 0.2} ${r * 0.5}z`, { f: '#5a9e4b' });
                forma(`M${x + r * 0.1} ${y + r * 0.2}q${r * 0.4} ${-r * 0.1} ${r * 0.5} ${r * 0.3}q${-r * 0.2} ${r * 0.3} ${-r * 0.5} ${r * 0.1}z`, { f: '#5a9e4b' });
                forma(`M${x - r} ${y + r * 0.05}q${r} ${-r * 0.25} ${2 * r} 0`, { s: '#fff', sw: r * 0.16, op: 0.6 });
            }
            if (tipo === 'marte') {
                forma(E(x - r * 0.2, y + r * 0.15, r * 0.38, r * 0.16), { f: '#8e3a22', op: 0.55 });
                forma(E(x, y - r * 0.88, r * 0.45, r * 0.18), { f: '#fff', op: 0.9 });
            }
            if (tipo === 'mercurio' || tipo === 'roca') [[-0.3, -0.2, 0.18], [0.25, 0.2, 0.14], [-0.1, 0.4, 0.1], [0.35, -0.35, 0.1]].forEach(([u, v, q]) => forma(E(x + u * r, y + v * r, q * r, q * r), { f: base[2], op: 0.45, s: base[0], sw: 0.6 }));
            if (tipo === 'venus') forma(`M${x - r} ${y - r * 0.1}q${r * 0.8} ${-r * 0.4} ${2 * r} ${r * 0.1}M${x - r} ${y + r * 0.35}q${r} ${-r * 0.3} ${2 * r} 0`, { s: '#fff8e6', sw: r * 0.2, op: 0.55 });
            if (tipo === 'urano') forma(R(x - r, y - r * 0.1, 2 * r, r * 0.2), { f: '#c9f3f8', op: 0.6 });
            if (tipo === 'neptuno') {
                forma(E(x - r * 0.15, y + r * 0.25, r * 0.22, r * 0.12), { f: '#162a6e', op: 0.8 });
                forma(`M${x - r} ${y - r * 0.3}q${r} ${-r * 0.2} ${2 * r} 0`, { s: '#bcd3ff', sw: r * 0.1, op: 0.5 });
            }
        }
        if (pB) forma(E(x, y, r, r), { f: lineal(x - dx, y - dy, x + dx, y + dy, [[0.42, 'rgba(1,4,12,0)'], [0.72, 'rgba(1,4,12,0.55)'], [1, 'rgba(1,4,12,0.85)']]) });
        if (pC) forma(E(x - r * 0.38, y - r * 0.4, r * 0.26, r * 0.26), { f: '#fff', op: 0.35 });
    });
    if (pC) forma(E(x, y, r, r), { s: INK, sw: r > 8 ? 2.2 : 1.6 });
    if (pC && tipo === 'saturno') anilloS(true);
}

// ═════════ ESTRELLAS DOBLES: naranja (N) y azul (A), con halo y brillo ═════════
function estrella(x, y, r, tipo) {
    const naranja = tipo === 'N';
    const halo = naranja ? 'rgba(255,179,92,' : 'rgba(156,201,255,';
    forma(E(x, y, r * 2.3, r * 2.3), { f: radial(x, y, r * 2.3, [[0, halo + '0.6)'], [1, halo + '0)']]) });
    forma(E(x + 2, y + 3, r, r), { f: INK, op: 0.4 });
    forma(E(x, y, r, r), { f: radial(x - 0.2 * r, y - 0.24 * r, 1.4 * r, naranja ? [[0, '#fff4dc'], [0.5, '#ffc277'], [1, '#e57a24']] : [[0, '#ffffff'], [0.5, '#cfe6ff'], [1, '#6fa5ea']]), s: naranja ? '#b3561a' : '#4a7cc0', sw: 2 });
    forma(E(x - r * 0.3, y - r * 0.35, r * 0.3, r * 0.3), { f: '#fff', op: naranja ? 0.45 : 0.5 });
}
// Sprite de una estrella (no depende de la posición): se pinta una vez por tipo y tamaño
function estrellaSprite(x, y, r, tipo) {
    const L = Math.ceil(r * 2.3 + 4), cv = enCache('estr' + tipo, String(r), 2 * L, 2 * L, () => estrella(L, L, r, tipo));
    pegar(cv, x - L, y - L, 2 * L, 2 * L);
}
// Planeta en tres sprites (cuerpo, noche girada hacia el Sol y brillo con contorno), mucho más barato que el dibujo vectorial
function planetaSprite(tipo, x, y, r, sx, sy) {
    const L = Math.ceil(r * 2.4 + 6), clave = tipo + '|' + r, nom = 'pl' + tipo;
    const A = enCache(nom + 'A', clave, 2 * L, 2 * L, () => planeta(tipo, L, L, r, L - 1, L, 'A'));
    const B = enCache(nom + 'B', clave, 2 * L, 2 * L, () => planeta(tipo, L, L, r, L - 1, L, 'B'));
    const C = enCache(nom + 'C', clave, 2 * L, 2 * L, () => planeta(tipo, L, L, r, L - 1, L, 'C'));
    const ctx = cx2();
    ctx.drawImage(A, x - L, y - L, 2 * L, 2 * L);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(y - sy, x - sx)); ctx.drawImage(B, -L, -L, 2 * L, 2 * L); ctx.restore();
    ctx.drawImage(C, x - L, y - L, 2 * L, 2 * L);
}
// Centro de masas: círculo amarillo con cruz
function centroMasas(x, y) {
    forma(E(x, y, 7, 7), { f: CF.cam, s: INK, sw: 2 });
    forma(`M${x - 11} ${y}H${x + 11}M${x} ${y - 11}V${y + 11}`, { s: INK, sw: 2 });
}

// ═════════ CACHÉ: lo que no cambia se pinta una vez en un lienzo auxiliar ═════════
const CACHE = {};
// Pinta pintarFn en un lienzo auxiliar una sola vez por clave. (ox, oy): esquina de la zona en unidades
// del lienzo; se redondea al píxel del dispositivo para que pegarPx copie sin remuestrear.
function enCache(nombre, clave, w, h, pintarFn, ox = 0, oy = 0) {
    const pd = pixelDensity(), c = CACHE[nombre] || (CACHE[nombre] = { clave: null, cv: document.createElement('canvas') });
    const rx = Math.round(ox * pd), ry = Math.round(oy * pd);
    const k = clave + '|' + pd + '|' + w + '|' + h + '|' + rx + '|' + ry;
    if (c.clave !== k) {
        c.cv.width = Math.ceil(w * pd); c.cv.height = Math.ceil(h * pd);
        const ctx = c.cv.getContext('2d'), previo = CTX_FUERA;
        ctx.setTransform(pd, 0, 0, pd, -rx, -ry);
        ctx.clearRect(rx / pd, ry / pd, w, h);
        CTX_FUERA = ctx;
        try { pintarFn(); } finally { CTX_FUERA = previo; }
        c.clave = k; c.rx = rx; c.ry = ry;
    }
    return c.cv;
}
function pegar(cv, x, y, w, h) { cx2().drawImage(cv, x, y, w, h); }
// Copia un lienzo auxiliar (de enCache con origen ox, oy) píxel a píxel, sin remuestrear
function pegarPx(nombre, copiar) {
    const c = CACHE[nombre], ctx = cx2();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (copiar) ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(c.cv, c.rx, c.ry);
    ctx.restore();
}
// La Tierra (con su atmósfera) cabe en un cuadrado de 2,4 R
function tierraCache(cx, cy, Rr) {
    const L = Math.ceil(Rr * 1.2 + 10), cv = enCache('tierra', Rr.toFixed(1), 2 * L, 2 * L, () => tierra(L, L, Rr));
    pegar(cv, cx - L, cy - L, 2 * L, 2 * L);
}
function solCache(cx, cy, Rr) {
    const L = Math.ceil(Rr * 3.5), cv = enCache('sol' + Rr, String(Rr), 2 * L, 2 * L, () => sol(L, L, Rr));
    pegar(cv, cx - L, cy - L, 2 * L, 2 * L);
}
