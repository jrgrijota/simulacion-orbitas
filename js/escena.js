// ═══════════════════════════════════════════════════════════════════
//  ESCENA DE «ÓRBITAS Y GRAVITACIÓN» (plantilla v1.1)
//  Común: js/escena-comun.js, js/arranque-comun.js, js/dibujo-comun.js, js/retos-comun.js.
//  Física analítica: js/fisica.js. Dibujos del boceto aprobado: js/dibujo.js.
//  ★ Retos: js/retos.js.
//
//  Retícula «escena grande» (la de Caída libre y Cinemática, aprobada por
//  Juanra el 2-12-2026 para Órbitas): tarjeta de la escena de 880 × 680 a la
//  izquierda (cielo de 540 arriba y mandos debajo) y columna de 434 a la
//  derecha con el panel de estado y dos gráficas ampliables (⤢).
//  Móvil: una columna de 370 (escena → mandos → panel → gráficas).
//  Cuatro modos: Bala de Newton, Sistema Solar, Leyes de Kepler y Estrellas dobles.
// ═══════════════════════════════════════════════════════════════════
let CV_W = 1330, CV_H = 680;       // usados por arranque-comun.js
let ESC_MOVIL = null;
let LAY = null;

// Lo propio de rendimiento y de «¿ha tocado algo el alumnado?» cuelga de ORB (no se declaran nombres sueltos que choquen con los *-comun.*)
const ORB = {
    claseTema: null,                // clases del <body>: cambia con el tema
    fondo: { k: '', n: 0 },         // capa estática del lienzo: clave del último fotograma y cuántos seguidos la repiten
    pap: new Map(),                 // papel de las gráficas (ejes, rejilla, etiquetas) por hueco
    panel: null,                    // maquetación del panel de estado (solo cambia con el mensaje)
    sectores: new Map(),            // sectores de la 2.ª ley ya trazados
    cargando: false,                // true mientras se aplican los parámetros de la dirección
    firma: '',                      // firma del último fotograma dibujado en pausa
    deUrl: false,                   // el estado viene de la dirección y el alumnado aún no ha tocado nada: no cuenta para los retos
    enVista: true, parado: false,   // pestaña oculta o escena fuera de la vista: sin bucle de dibujo
    instTxt: '', elInst: null, elSlInst: null,
};
const fuentesOrb = () => (document.fonts && document.fonts.status) || '';
// Un reto solo se gana con lo que el alumnado hace, no con lo que abre la dirección
function ganarRetoOrb(id) { if (!ORB.deUrl && !ORB.cargando) RETOS_ESCENA.hecho(id); }
// Cualquier ajuste hecho a mano (no desde la dirección) quita la marca de «viene de la dirección»
function manosOrb() { if (!ORB.cargando) ORB.deUrl = false; }

// Unidades que cambian con el idioma (ua → AU en inglés)
const UA = i18n.t('ua'), UA2 = i18n.t('ua²');

const S = {
    modo: 'newton',
    estado: 'listo',                // listo | marcha | pausa | fin
    t: 0,                           // Newton: s · los demás: años
    ritmo: 1,
    vista: { vectores: true, rotulos: true, sellos: true },
    sello: null, tSello: -1e9, anilloHasta: -1e9,
    tag: '', tagT0: 0,
    graf: [], arrastre: false,
    zoom: null,                     // gráfica ampliada: 'g1' | 'g2' | null
    n: { v0: 7.6, ej: 'eliptica', estela: true, tr: null },
    k: { a: 1, e: 0.6, ley: 2, tierra: true, ej: 'alargada', orb: null, medio: false, tocado: false },
    s: { sel: 3, zoom: 1, t0: 0 },
    d: { m1: 2, m2: 1, sep: 1.6, ej: 'doble', flechas: true, sis: null },
};

// Cada modo: ritmos posibles, cuánto tiempo pasa por segundo real a ritmo 1,
// paso de ⏮ ⏭, paso del instante (− +) y cómo se escribe el instante
const MODO = {
    newton:  { ritmos: [0.25, 0.5, 1, 2, 4], ritmo: 1, base: 20 * 60, paso: 60, pasoI: 600, unidadX: 60, ux: 't (min)',
               fmt: (t) => i18n.t('{n} min', { n: Math.round(t / 60) }), pasoTxt: '1 min' },
    sistema: { ritmos: [1, 3, 8, 20], ritmo: 3, base: 0.25, paso: 1 / 12, pasoI: 1 / 12, unidadX: 1,
               fmt: (t) => i18n.t('{n} años', { n: fx(t, 2) }), pasoTxt: '1 mes' },
    kepler:  { ritmos: [0.25, 0.5, 1, 3, 8], ritmo: 1, base: 1 / 12, paso: 1 / 48, pasoI: 1 / 12, unidadX: 1 / 12, ux: 't (meses)',
               fmt: (t) => fmtMeses(t * 12), pasoTxt: '1 semana' },
    dobles:  { ritmos: [0.5, 1, 3, 8], ritmo: 1, base: 0.1, paso: 1 / 120, pasoI: 1 / 12, unidadX: 1 / 12, ux: 't (meses)',
               fmt: (t) => fmtMeses(t * 12), pasoTxt: '3 días' },
};
const fmtMeses = (m) => Math.abs(m - Math.round(m)) < 0.05 ? i18n.t(Math.round(m) === 1 ? '{n} mes' : '{n} meses', { n: Math.round(m) }) : i18n.t('{n} meses', { n: fx(m, 1) });
const RITMO_TXT = { 0.25: '¼', 0.5: '½' };

const EJ_NEWTON = { cae: 4.0, circular: +V_CIRC.toFixed(2), eliptica: 7.6, escapa: 10.2 };
const EJ_KEPLER = {
    tierra:    { txt: 'Como la Tierra (casi un círculo)', a: 1, e: 0.017 },
    mercurio:  { txt: 'Como Mercurio', a: 0.39, e: 0.21 },
    alargada:  { txt: 'Muy alargada', a: 1, e: 0.6 },
    cometa:    { txt: 'Como un cometa', a: 1.2, e: 0.9 },
};
const EJ_DOBLES = { iguales: [1.5, 1.5, 1.6], doble: [2, 1, 1.6], distintas: [5, 0.5, 2.4] };

// Colores de cada tema para lo que rodea a la escena (texto del panel, curvas en el papel)
const TEMA_PROPIO = {
    pizarra:   { V: '#5ee89a', F: '#ff7d8a', cam: '#ffd84a', mut: '#b5d3ec', linea: '#2d6996', panelBg: '#15395a', S1: '#ffab5c', S2: '#8cc8ff', azul: '#8cc8ff',
                 gV: '#178a55', gAlt: '#3d7fc4', gEc: '#178a55', gEp: '#7a3fd0', gE: '#24323f', cursor: '#0a7fb0', tagNeutro: '#9fc4e0', ref: '#8a6a00', gris: '#4d6b85' },
    dia:       { V: '#0f7a46', F: '#c2364a', cam: '#92400e', mut: '#3f5f7a', linea: '#a9c6de', panelBg: '#f7fbff', S1: '#b45309', S2: '#1d5fa8', azul: '#1d5fa8',
                 gV: '#178a55', gAlt: '#3d7fc4', gEc: '#178a55', gEp: '#7a3fd0', gE: '#24323f', cursor: '#0369a1', tagNeutro: '#9fc4e0', ref: '#8a6a00', gris: '#4d6b85' },
    marca:     { V: '#047857', F: '#e11d48', cam: '#6d28d9', mut: '#475569', linea: '#cbd5e1', panelBg: '#ffffff', S1: '#c2410c', S2: '#1d4ed8', azul: '#1d4ed8',
                 gV: '#047857', gAlt: '#1d4ed8', gEc: '#047857', gEp: '#7c3aed', gE: '#1e293b', cursor: '#0369a1', tagNeutro: '#cbd5e1', ref: '#8a6a00', gris: '#475569' },
    contraste: { V: '#00ff88', F: '#ff7777', cam: '#ffff00', mut: '#dddddd', linea: '#ffff00', panelBg: '#000000', S1: '#ffab5c', S2: '#8cc8ff', azul: '#8cc8ff',
                 gV: '#00ff88', gAlt: '#66ccff', gEc: '#00ff88', gEp: '#d9a8ff', gE: '#ffffff', cursor: '#00ffff', tagNeutro: '#ffffff', ref: '#ffff00', gris: '#ffffff' },
};
const VERDE_TAG = '#5ee89a', AZUL_TAG = '#8cc8ff', NARANJA_TAG = '#ffab5c';

// ═════════ RETÍCULA ═════════
function calcularEscena() {
    const movil = esMovil(), cambia = movil !== ESC_MOVIL;
    ESC_MOVIL = movil;
    const antesH = CV_H;
    LAY = movil ? retMovil() : retEscritorio();
    CV_W = LAY.W; CV_H = LAY.H;
    colocarMandos();
    return cambia || antesH !== CV_H;
}
function retEscritorio() {
    return { W: 1330, H: 680, movil: false, esc: { x: 0, y: 0, w: 880, h: 680 }, mundo: { w: 880, h: 540 },
        mandos: { x: 0, y: 540, w: 880, h: 140 }, panel: { x: 896, y: 0, w: 434, h: 262 }, graf: { x: 896, y: 278, w: 434, h: 402 } };
}
let ALTO_MANDOS_M = 0;   // alto medido de los mandos en el móvil (unidades del lienzo)
function retMovil() {
    const HE = 330;
    const base = { newton: 150, kepler: 190, sistema: 150, dobles: 210 }[S.modo];
    const hM = Math.max(base, ALTO_MANDOS_M ? ALTO_MANDOS_M + 28 : 0), hP = 236, hG = 430;
    const y1 = HE + 14, y2 = y1 + hM + 14, y3 = y2 + hP + 14;
    return { W: 370, H: y3 + hG + 6, movil: true, esc: { x: 0, y: 0, w: 370, h: HE }, mundo: { w: 370, h: HE },
        mandos: { x: 0, y: y1, w: 370, h: hM }, panel: { x: 0, y: y2, w: 370, h: hP }, graf: { x: 0, y: y3, w: 370, h: hG } };
}
function colocarMandos() {
    if (!LAY) return;
    const m = LAY.movil, M = LAY.mandos, G = LAY.graf;
    if (m) colocarSobreLienzo($('mandos'), { x: M.x + 18, y: M.y + 14, w: M.w - 36 }, CV_W, CV_H);
    else colocarSobreLienzo($('mandos'), { x: 24, y: M.y + 14, w: M.w - 48 }, CV_W, CV_H);
    colocarSobreLienzo($('instante'), m ? { x: G.x + 110, y: G.y + 12, w: G.w - 124 } : { x: G.x + 150, y: G.y + 12, w: G.w - 168 }, CV_W, CV_H);
    $('instante').hidden = S.modo === 'sistema';
    colocarZoom();
    colocarMarcasV();
}
function ajustarAltoMandos() {
    if (!LAY || !LAY.movil) return;
    const u = parseFloat(getComputedStyle($('escena')).getPropertyValue('--u')) || 1;
    const alto = $('mandos').offsetHeight / u;
    if (Math.abs(alto - ALTO_MANDOS_M) > 2) { ALTO_MANDOS_M = alto; rehacerComposicion(); }
}
// Marcas «circular» y «escapa» bajo el deslizador de la rapidez
function colocarMarcasV() {
    const sl = $('sl-v'); if (!sl || !sl.offsetWidth) return;
    const w = sl.offsetWidth, th = Math.min(26, w * 0.05);
    [['marca-circ', V_CIRC], ['marca-esc', V_ESC]].forEach(([id, v]) => {
        const f = (v - V_MIN) / (V_MAX - V_MIN);
        $(id).style.left = (th / 2 + f * (w - th)) + 'px';
    });
}

// ═════════ FONDO EN CACHÉ: el cielo estrellado ═════════
const nEstrellas = () => S.modo === 'sistema' ? 200 : LAY.movil ? 110 : 170;
function fondoCielo(W, H) {
    const n = nEstrellas();
    pegar(enCache('cielo', `${W}|${H}|${n}`, W, H, () => cielo(W, H, n)), 0, 0, W, H);
}
const conRotulos = () => S.vista.rotulos;

// ═════════ BALA DE NEWTON ═════════
function vistaNewton() {
    const W = LAY.mundo.w, H = LAY.mundo.h, m = LAY.movil, tr = S.n.tr;
    const top = m ? 64 : 88, bot = H - (m ? 18 : 20);
    let span;
    if (tr.tipo === 'cae') span = R0 + R_T;
    else if (tr.ligada) span = tr.rp + tr.ra;
    else span = 2.3 * R0;
    const s = Math.max((m ? 34 : 46) / R_T, (bot - top) / span);
    return { W, H, m, s, Ex: W / 2, Ey: top + R0 * s, top, k: m ? 0.72 : 1 };
}
// Lo que no se mueve en la escena de Newton: órbita circular de referencia, Tierra, montaña y su rótulo
function estaticoNewton(V) {
    const { m, s, Ex, Ey, top, k } = V;
    // órbita circular de referencia (la de la marca «circular» del deslizador)
    forma(E(Ex, Ey, R0 * s, R0 * s), { s: '#5ee89a', sw: 1.4, dash: [3, 7], op: 0.45 });
    if (conRotulos() && !m) T(Ex - R0 * s - 8, Ey + 60, i18n.t('órbita circular'), { fs: 12, w: 600, a: 'end', c: '#8fe0b5', sys: true, op: 0.85 });
    tierraCache(Ex, Ey, R_T * s);
    montana(Ex, Ey, R_T * s, H_MONTE * s);
    if (conRotulos()) chip(Ex - (m ? 92 : 122), top + 30 * k, i18n.t('montaña imaginaria'), CF.mut, 12.5 * Math.max(k, 0.85));
}
function posNewton(V, q) { return { x: V.Ex + q.r * V.s * Math.sin(q.th), y: V.Ey - q.r * V.s * Math.cos(q.th) }; }
function dibujarNewton() {
    const V = vistaNewton(), { W, H, m, s, Ex, Ey, top, k } = V, tr = S.n.tr, t = S.t;
    // (la órbita de referencia, la Tierra y la montaña van en la capa estática: ver estaticoNewton)
    const disparada = S.estado !== 'listo' || t > 0;
    // estela: más viva cuanto más reciente (8 tandas de 15 tramos, cada una en un solo trazado); marcas cada 10 min
    const tA = tr.ligada && tr.tipo !== 'cae' ? Math.max(0, t - tr.T * 0.98) : 0;
    if (disparada && S.n.estela && t > tA) {
        const ctx = cx2(), n = 120, tandas = 8, porTanda = n / tandas, a0 = ctx.globalAlpha;
        ctx.strokeStyle = '#7fd8ff'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        let prev = posNewton(V, tr.at(tA));
        for (let j = 0; j < tandas; j++) {
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y);
            for (let i = j * porTanda; i < (j + 1) * porTanda; i++) { prev = posNewton(V, tr.at(tA + (t - tA) * (i + 1) / n)); ctx.lineTo(prev.x, prev.y); }
            const f = (j + 0.5) / tandas;
            ctx.lineWidth = 1 + f * 3.2; ctx.globalAlpha = a0 * (0.15 + f * 0.8);
            ctx.stroke();
        }
        ctx.globalAlpha = a0;
        const m0 = Math.ceil((tA + 1) / 600) * 600, marcas = [];
        for (let tm = Math.max(600, m0); tm < t; tm += 600) {
            const q = posNewton(V, tr.at(tm));
            marcas.push(q);
            const min = Math.round(tm / 60);
            if (min % 30 === 0 && conRotulos() && !m) T(q.x + (q.x > Ex ? 12 : -12), q.y + 4, i18n.t('{n} min', { n: min }), { fs: 11.5, w: 700, a: q.x > Ex ? 'start' : 'end', c: CF.rotulo, sys: true });
        }
        if (marcas.length) {       // todas las marcas en un solo trazado
            ctx.beginPath();
            marcas.forEach(q => { ctx.moveTo(q.x + 4.2, q.y); ctx.arc(q.x, q.y, 4.2, 0, DOS_PI); });
            ctx.globalAlpha = a0 * 0.9; ctx.fillStyle = '#dff4ff'; ctx.fill();
            ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.lineCap = 'butt'; ctx.stroke();
            ctx.globalAlpha = a0;
        }
    }
    // perigeo y apogeo (o dónde cae, o que escapa)
    if (conRotulos()) {
        const fsC = 12.5 * Math.max(k, 0.85);
        if (tr.tipo === 'circular') chip(Ex + (m ? 70 : 118), top + 14 * k, i18n.t('altura constante · {h} km', { h: miles(H_MONTE) }), CF.V, fsC);
        else if (tr.tipo === 'eliptica') {
            const lejos = tr.nu0 === 0;     // la cima es el perigeo: el apogeo, abajo
            const rOtro = lejos ? tr.ra : tr.rp, yO = Ey + rOtro * s;
            chip(Ex + (m ? 70 : 118), top + 14 * k, i18n.t(lejos ? 'perigeo · {h} km' : 'apogeo · {h} km', { h: miles(H_MONTE) }), CF.cam, fsC);
            const lab = i18n.t(lejos ? 'apogeo · {h} km de altura' : 'perigeo · {h} km de altura', { h: miles(rOtro - R_T) });
            if (yO < H - 14) marcaP(Ex, yO, lejos ? '#8cc8ff' : CF.cam, lab, m ? -96 : -150, -4, m ? 11.5 : 13);
            else chip(Ex - (m ? 60 : 150), H - 18, '↓ ' + i18n.t('apogeo, fuera de la vista: {h} km', { h: miles(rOtro - R_T) }), '#8cc8ff', fsC);
        } else if (tr.tipo === 'cae') chip(Ex + (m ? 70 : 118), top + 14 * k, i18n.t('sale a {h} km de altura', { h: miles(H_MONTE) }), CF.cam, fsC);
    }
    // la bala, con su velocidad (verde) y su peso (rosa)
    const q = tr.at(Math.min(t, tr.tFin || Infinity)), b = posNewton(V, q);
    const ur = [Math.sin(q.th), -Math.cos(q.th)], ut = [Math.cos(q.th), Math.sin(q.th)];
    const vx = q.vr * ur[0] + q.vt * ut[0], vy = q.vr * ur[1] + q.vt * ut[1];
    const fin = tr.tFin && t >= tr.tFin - 1e-6;
    if (S.vista.vectores && !(fin && tr.tipo === 'cae')) {
        const kv = 9 * k, kg = 11 * k;
        vec(b.x, b.y, b.x + vx * kv, b.y + vy * kv, CF.V, 'v');
        vec(b.x, b.y, b.x - ur[0] * q.g * kg, b.y - ur[1] * q.g * kg, CF.F, i18n.t('P'), 16);
    }
    if (fin && tr.tipo === 'cae') { chispaB(b.x, b.y - 2, 13); chispaB(b.x + 9, b.y - 12, 7); }
    bala(b.x, b.y, 7.5 * Math.max(k, 0.85));
    if (millis() < S.anilloHasta) anillo(b.x, b.y, 20);
    if (conRotulos() && disparada) {
        const lab = fin && tr.tipo === 'cae' ? i18n.t('cae a {d} km del cañón', { d: miles(R_T * tr.thFin) }) : 'h = ' + i18n.t('{h} km', { h: miles(Math.max(0, q.alt)) });
        const wl = anchoT(lab, { fs: 13.5, w: 600 }) + 18;
        let cx = m ? b.x : b.x + 40 + wl / 2, cy = m ? b.y - 30 * k - 8 : b.y + 6;
        if (cx + wl / 2 > W - 8) cx = m ? W - 8 - wl / 2 : b.x - 40 - wl / 2;
        if (m && cy < 70) cy = b.y + 30 * k + 8;
        chip(Math.max(wl / 2 + 8, cx), Math.min(H - 16, Math.max(16, cy)), lab, '#eef7ff', 13.5 * Math.max(k, 0.85));
    }
    if (conRotulos()) {
        rotuloEsc(16 * k, 16 * k, i18n.t(m ? 'Tierra a escala · bala más grande · sin aire' : 'Tierra, montaña y órbita a escala · bala mucho más grande · sin aire'), 13.5 * Math.max(k, 0.85));
        if (S.n.estela && !m) rotuloEsc(16, 46, '● ' + i18n.t('dónde estaba cada 10 min'), 12.5);
    }
    relojes(q.v, 12, MODO.newton.fmt(Math.min(t, tr.tFin || Infinity)));
}
// Velocímetro y cronómetro arriba a la derecha (en el móvil, solo el cronómetro, más pequeño)
function relojes(v, max, txt, etqCrono) {
    const W = LAY.mundo.w, m = LAY.movil;
    if (m) { cronometro(W - 0.62 * 112 - 10, 12, txt, 0.62); return; }
    if (v != null) velo(690, 64, 38, v, max, 'km/s', i18n.t('rapidez'));
    cronometro(744, 22, txt);
    if (etqCrono) { forma(R(738, 88, 124, 18, 9), { f: '#0b2236', fo: 0.8 }); T(800, 101, etqCrono, { fs: 12, w: 700, a: 'middle', c: CF.rotulo }); }
}

// ═════════ LEYES DE KEPLER ═════════
function vistaKepler() {
    const W = LAY.mundo.w, H = LAY.mundo.h, m = LAY.movil, o = S.k.orb, a = o.a, e = o.e;
    const conTierra = S.k.tierra || S.k.ley === 3;
    let s = Math.min(m ? 150 : 230, (W - (m ? 40 : 110)) / (2 * a), (H - (m ? 96 : 110)) / (2 * o.b));
    if (conTierra) s = Math.min(s, (H - (m ? 70 : 90)) / 2);
    const cxE = Math.min(W * (m ? 0.5 : 0.45), W - (m ? 22 : 60) - a * s), Sx = cxE + a * e * s, Sy = m ? H / 2 + 12 : H / 2 + 15;
    return { W, H, m, s, Sx, Sy, cxE, k: m ? 0.72 : 1 };
}
function posKepler(V, q) { return { x: V.Sx + q.x * V.s, y: V.Sy - q.y * V.s }; }
const ES_UN_ANIO = () => Math.abs(S.k.orb.T - 1) < 0.005;
const txtTrozo = () => ES_UN_ANIO() ? i18n.t('1 mes') : i18n.t('{n} meses', { n: fx(S.k.orb.T, 2) });
function dibujarKepler() {
    const V = vistaKepler(), { W, H, m, s, Sx, Sy, cxE, k } = V, o = S.k.orb, a = o.a, e = o.e, ley = S.k.ley, t = S.t;
    const q = o.at(t), p = posKepler(V, q);
    // órbita de la Tierra para comparar (casi un círculo)
    if (S.k.tierra || ley === 3) {
        forma(E(Sx, Sy, s, s), { s: '#8cc8ff', sw: 1.6, dash: [2, 6], op: 0.7 });
        if (conRotulos() && !m) chip(Math.min(W - 110, Sx + s * 0.86 + 50), Sy + s * 0.52, i18n.t('órbita de la Tierra · e = 0,017'), CF.S2, 12);
    }
    // 2.ª ley: sectores de tiempos iguales (cada doceavo del periodo); los dos comparados, en amarillo
    const vuelta = Math.floor(t / o.T + 1e-9), fase = t / o.T - vuelta, hechos = vuelta >= 1 ? 12 : Math.floor(fase * 12 + 1e-9);
    if (ley === 2) {
        // los doce sectores enteros no cambian mientras no cambien la órbita ni la vista: se trazan una vez
        const claveSec = `${a}|${e}|${s.toFixed(4)}|${Sx}|${Sy}`;
        if (ORB.sectores.claveVista !== claveSec) { ORB.sectores.clear(); ORB.sectores.claveVista = claveSec; }
        const sector = (k0, k1) => {
            const entero = k1 - k0 === 1, clave = k0;
            if (entero && ORB.sectores.has(clave)) return ORB.sectores.get(clave);
            const p = new Path2D(), n = Math.max(2, Math.ceil((k1 - k0) * 28));
            p.moveTo(Sx, Sy);
            for (let i = 0; i <= n; i++) { const pp = posKepler(V, o.at(o.T * (k0 + (k1 - k0) * i / n) / 12)); p.lineTo(pp.x, pp.y); }
            p.closePath();
            if (entero) ORB.sectores.set(clave, p);
            return p;
        };
        // los sectores ya completos, todos juntos en un lienzo auxiliar (solo cambian cuando se completa uno más)
        if (hechos > 0) {
            const bx = cxE - a * s - 4, by = Sy - o.b * s - 4;
            enCache('sectoresOrb', `${claveSec}|${hechos}|${ORB.claseTema}`, 2 * a * s + 8, 2 * o.b * s + 8, () => {
                for (let j = 0; j < hechos; j++) {
                    const hi = j === 5 || j === 11;
                    forma(sector(j, j + 1), { f: hi ? '#ffd84a' : (j % 2 ? '#9fdcff' : '#00c8ff'), fo: hi ? 0.34 : (j % 2 ? 0.07 : 0.12), s: hi ? '#ffd84a' : '#7fc8ef', so: hi ? 0.95 : 0.25, sw: hi ? 2.4 : 1, lj: 'round' });
                }
            }, bx, by);
            pegarPx('sectoresOrb', false);
        }
        const kAct = Math.floor(fase * 12 + 1e-9);
        if (fase * 12 - kAct > 0.01) forma(sector(kAct, fase * 12), { f: '#ffffff', fo: 0.13, s: '#ffffff', so: 0.6, sw: 1.4, lj: 'round' });
    }
    forma(E(cxE, Sy, a * s, o.b * s), { s: '#cfe3f3', sw: 2, op: 0.75 });
    // eje mayor, centro y foco vacío
    forma(`M${cxE - a * s} ${Sy}H${cxE + a * s}`, { s: '#cfe3f3', sw: 1.2, dash: [5, 6], op: 0.45 });
    const fs12 = 12 * Math.max(k, 0.9);
    forma(`M${cxE - 6} ${Sy}H${cxE + 6}M${cxE} ${Sy - 6}V${Sy + 6}`, { s: '#cfe3f3', sw: 2 });
    const fx2 = Sx - 2 * a * e * s;
    if (e > 0.004) forma(E(fx2, Sy, 5, 5), { s: '#cfe3f3', sw: 2 });
    if (conRotulos() && e > 0.08) {
        T(cxE, Sy + 22, i18n.t('centro'), { fs: fs12, w: 600, a: 'middle', c: '#cfe3f3', sys: true });
        T(fx2, Sy + 22, i18n.t('foco vacío'), { fs: fs12, w: 600, a: 'middle', c: '#cfe3f3', sys: true });
    }
    // 1.ª ley: distancias a los dos focos
    if (ley === 1) {
        forma(`M${Sx} ${Sy}L${p.x} ${p.y}`, { s: CF.cam, sw: 2.6, lc: 'round' });
        forma(`M${fx2} ${Sy}L${p.x} ${p.y}`, { s: '#8cc8ff', sw: 2.6, lc: 'round' });
        const r2 = 2 * a - q.r;
        if (conRotulos()) {
            chip((Sx + p.x) / 2, (Sy + p.y) / 2 - 12, `r₁ = ${fx(q.r, 2)} ${UA}`, CF.cam, 12.5);
            chip((fx2 + p.x) / 2, (Sy + p.y) / 2 + 12, `r₂ = ${fx(r2, 2)} ${UA}`, '#8cc8ff', 12.5);
        }
    }
    solCache(Sx, Sy, m ? 18 : 26);
    if (conRotulos()) T(Sx - 4, Sy + (m ? 36 : 46), i18n.t('Sol (en un foco)'), { fs: 12.5 * Math.max(k, 0.9), w: 700, a: 'middle', c: '#ffe3a0', sys: true });
    // marcas de cada doceavo del periodo (2.ª ley)
    if (ley === 2) for (let j = 1; j < 12; j++) { if (vuelta < 1 && j > hechos) break; const pp = posKepler(V, o.at(o.T * j / 12)); forma(E(pp.x, pp.y, 4, 4), { f: '#dff4ff', s: INK, sw: 1.5 }); }
    // rótulos de área en los dos trozos comparados
    const kv = (m ? 0.9 : 1.45);
    if (ley === 2 && conRotulos()) {
        [5, 11].forEach(j => {
            if (hechos <= j) return;
            const pm = posKepler(V, o.at(o.T * (j + 0.5) / 12)), f = j === 11 ? 0.62 : 0.55;
            chip(Sx + (pm.x - Sx) * f, Sy + (pm.y - Sy) * f + (j === 11 ? 0 : -14), `${txtTrozo()} · ${fx(o.area / 12, 2)} ${UA2}`, CF.cam, 13 * Math.max(k, 0.85));
        });
    }
    // perihelio y afelio; en el afelio, cómo iba allí (vector apagado)
    const pa = posKepler(V, o.at(o.T / 2)), va = o.at(o.T / 2).v;
    if (ley === 2 && e > 0.05 && S.vista.vectores) {
        grupo({ op: 0.6 }, () => vec(pa.x, pa.y, pa.x, pa.y + va * kv, CF.V, '', 0));
        if (conRotulos()) chip(pa.x + 10, pa.y + Math.max(40, va * kv + 22), i18n.t('allí: {v} km/s', { v: n1(va, 1) }), CF.V, 12);
    }
    if (e > 0.05) {
        marcaP(pa.x, pa.y, '#8cc8ff', conRotulos() ? i18n.t('afelio · {d} ua', { d: fx(o.ra, 2) }) : '', 0, -22, 12.5 * Math.max(k, 0.85));
        const pp = posKepler(V, o.at(0));
        marcaP(pp.x, pp.y, CF.cam, conRotulos() ? i18n.t('perihelio · {d} ua', { d: fx(o.rp, 2) }) : '', m ? -10 : Math.min(100, W - pp.x - 90), m ? 52 : 30, 12.5 * Math.max(k, 0.85));
    }
    // 3.ª ley: la Tierra también gira, para comparar
    if (ley === 3) {
        const th = DOS_PI * t, xT = Sx + s * Math.cos(th), yT = Sy - s * Math.sin(th);
        planetaSprite('tierra', xT, yT, 8, Sx, Sy);
        if (conRotulos()) chip(xT, yT - 22, i18n.t('Tierra · T = 1 año'), '#8cc8ff', 12);
    }
    // el planeta con su velocidad (tangente a la elipse)
    const dt = o.T * 1e-4, q2 = posKepler(V, o.at(t + dt)), ang = Math.atan2(q2.y - p.y, q2.x - p.x);
    if (S.vista.vectores) vec(p.x, p.y, p.x + Math.cos(ang) * q.v * kv, p.y + Math.sin(ang) * q.v * kv, CF.V, 'v');
    planetaSprite('roca', p.x, p.y, m ? 9 : 11, Sx, Sy);
    if (millis() < S.anilloHasta) anillo(p.x, p.y, 22);
    if (ley === 3 && conRotulos()) chip(p.x, p.y + 28, i18n.t('T = {T} años', { T: fx(o.T, 2) }), CF.cam, 12.5);
    if (conRotulos()) {
        rotuloEsc(16 * k, 16 * k, i18n.t(m ? 'Sol y planeta más grandes que a escala' : S.k.ley === 2 ? 'Sol y planeta mucho más grandes que a escala · ● dónde estaba cada doceavo de vuelta' : 'Sol y planeta mucho más grandes que a escala'), 13.5 * Math.max(k, 0.85));
        if (!m && ley === 2) rotuloEsc(16, 46, i18n.t('zonas de color: área que barre la línea Sol‑planeta en {t}', { t: txtTrozo() }), 12.5);
    }
    relojes(q.v, maxVelo(o), i18n.t('{n} años', { n: fx(t, 2) }));
}
function maxVelo(o) { const vp = o.at(0).v; return [40, 80, 120, 160, 240].find(x => x >= vp) || 240; }

// ═════════ SISTEMA SOLAR ═════════
function vistaSistema() {
    const W = LAY.mundo.w, H = LAY.mundo.h, m = LAY.movil;
    const kBase = (Math.min(W, H) / 2 - (m ? 14 : 20)) / Math.sqrt(30.07);
    return { W, H, m, Sx: W / 2, Sy: H / 2 + 2, kr: kBase * S.s.zoom };
}
// Estela circular: el último trozo (L radianes) de un círculo de radio r, que se va apagando y adelgazando hacia atrás.
// Se pinta en 5 tandas (cada una, un solo arco) en lugar de 14 trazados sueltos. th: ángulo actual (sentido antihorario).
function estelaArco(cx, cy, r, th, L, col, sw0, op0, nTrozos) {
    const ctx = cx2(), a0 = ctx.globalAlpha, tandas = 5, porTanda = nTrozos / tandas;
    ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let j = 0; j < tandas; j++) {
        const jm = (j + 0.5) * porTanda - 0.5;           // trozo medio de la tanda (0 = el más reciente)
        const ang0 = th - L * (j + 1) * porTanda / nTrozos, ang1 = th - L * j * porTanda / nTrozos;
        ctx.beginPath(); ctx.arc(cx, cy, r, -ang0, -ang1, true);
        ctx.lineWidth = sw0 - jm * (sw0 === 3 ? 0.12 : 0.08); ctx.globalAlpha = a0 * (op0 - jm * (op0 === 0.75 ? 0.05 : 0.048));
        ctx.stroke();
    }
    ctx.globalAlpha = a0;
}
// Lo que no se mueve en el Sistema Solar: las ocho órbitas (la elegida, resaltada) y el Sol
function estaticoSistema(V) {
    const { m, Sx, Sy, kr } = V, sel = S.s.sel;
    PLANETAS.forEach((P, i) => {
        const r = kr * Math.sqrt(P[2]), es = i === sel;
        forma(E(Sx, Sy, r, r), { s: es ? '#ffd84a' : '#b9d4f0', sw: es ? 3 : 1.2, op: es ? 0.9 : 0.28 });
    });
    solCache(Sx, Sy, m ? 14 : 19);
}
function posPlaneta(V, i, t) { const r = V.kr * Math.sqrt(PLANETAS[i][2]), th = angPlaneta(i, t); return { x: V.Sx + r * Math.cos(th), y: V.Sy - r * Math.sin(th), r, th }; }
function dibujarSistema() {
    const V = vistaSistema(), { W, H, m, Sx, Sy, kr } = V, t = S.t, sel = S.s.sel;
    // (las órbitas y el Sol van en la capa estática: ver estaticoSistema)
    const lejos = Math.hypot(W, H), rotulos = [];
    let chipSel = null;
    PLANETAS.forEach(([nom, tipo, a, Tp, pr, , col], i) => {
        const p = posPlaneta(V, i, t);
        if (p.r > lejos) return;
        // estela: el último trozo de su camino (0,3 años)
        const L = Math.min(5.3, DOS_PI * 0.3 / Tp) * (i === sel ? 0 : 1);
        if (L > 0) estelaArco(Sx, Sy, p.r, p.th, L, col, 2.6, 0.7, 14);
        const prr = pr * (m ? 0.8 : 1);
        planetaSprite(tipo, p.x, p.y, prr, Sx, Sy);
        if (i === sel) {
            anillo(p.x, p.y, prr + 11);
            if (conRotulos()) {
                const lab = `${i18n.t(nom)} · a = ${fx(a, 2)} ${UA} · T = ${i18n.t('{n} años', { n: fx(Tp, 2) })}`;
                const wl = anchoT(lab, { fs: 13, w: 600 }) + 18, cfs = m ? 12 : 13;
                const cx = Math.max(wl / 2 + 8, Math.min(W - wl / 2 - 8, p.x - (m ? 0 : 118))), cy = Math.max(18, p.y - prr - (m ? 24 : 34));
                chipSel = { lab, cx, cy, cfs, x0: cx - wl / 2, x1: cx + wl / 2, y0: cy - (cfs + 9) / 2, y1: cy + (cfs + 9) / 2 };
            }
        } else if (conRotulos() && (i >= 4 || i === 2 || S.s.zoom >= 2)) {
            const rotulo = i18n.t(nom), wr = anchoT(rotulo, { fs: 11.5, w: 600, sys: true }), by = p.y + prr + (tipo === 'saturno' ? 20 : 15), fsR = letraLegible(11.5);
            rotulos.push({ rotulo, x: p.x, y: by, x0: p.x - wr / 2, x1: p.x + wr / 2, y0: by - fsR, y1: by + 0.3 * fsR, pr: prr });
        }
    });
    // Rótulos de los planetas: el del planeta elegido manda y los demás no se le pisan (ni se pisan entre sí)
    const ocupados = chipSel ? [chipSel] : [];
    const choca = (r) => ocupados.some(o => r.x0 < o.x1 && o.x0 < r.x1 && r.y0 < o.y1 && o.y0 < r.y1);
    rotulos.forEach(r => {
        if (choca(r)) {                                  // se prueba encima del planeta; si tampoco cabe, no se escribe
            const dy = -(r.y1 - r.y0) - r.pr * 2 - 6;
            r.y += dy; r.y0 += dy; r.y1 += dy;
            if (choca(r)) return;
        }
        ocupados.push(r);
        T(r.x, r.y, r.rotulo, { fs: 11.5, w: 600, a: 'middle', c: CF.rotulo, sys: true, op: 0.85 });
    });
    if (chipSel) chip(chipSel.cx, chipSel.cy, chipSel.lab, CF.cam, chipSel.cfs);
    if (conRotulos()) {
        // en el móvil el cronómetro ocupa la esquina de arriba a la derecha: rótulo corto
        rotuloEsc(m ? 10 : 16, m ? 10 : 16, i18n.t(m ? 'Tamaños no a escala' : 'Tamaños de los planetas y del Sol no a escala'), m ? 12 : 13.5);
        avisoRojo(m ? 10 : 16, m ? 38 : 46, i18n.t('escala comprimida: más lejos de lo que parece'), m ? 11.5 : 12.5);
    }
    relojes(null, 0, i18n.t('{n} años', { n: fx(t, 2) }), i18n.t('años terrestres'));
}

// ═════════ ESTRELLAS DOBLES ═════════
function vistaDobles() {
    const W = LAY.mundo.w, H = LAY.mundo.h, m = LAY.movil, sis = S.d.sis;
    const kr = Math.min(m ? 120 : 210, (Math.min(W, H) / 2 - (m ? 44 : 56)) / Math.max(sis.r1, sis.r2));
    return { W, H, m, kr, cx: W / 2, cy: H / 2 + (m ? 11 : 10), ks: m ? 1 : 1.15 };
}
function dibujarDobles() {
    const V = vistaDobles(), { W, H, m, kr, cx, cy, ks } = V, sis = S.d.sis, t = S.t, th = sis.ang(t);
    forma(E(cx, cy, sis.r1 * kr, sis.r1 * kr), { s: CF.S1, sw: 1.3, dash: [3, 6], op: 0.55 });
    forma(E(cx, cy, sis.r2 * kr, sis.r2 * kr), { s: CF.S2, sw: 1.3, dash: [3, 6], op: 0.55 });
    // la naranja, al otro lado del centro de masas
    const p1 = [cx - sis.r1 * kr * Math.cos(th), cy + sis.r1 * kr * Math.sin(th)], p2 = [cx + sis.r2 * kr * Math.cos(th), cy - sis.r2 * kr * Math.sin(th)];
    // estelas: el último trozo del círculo de cada una
    [[sis.r1, th + Math.PI, CF.S1], [sis.r2, th, CF.S2]].forEach(([r, a0, col]) => {
        const R2 = r * kr; if (R2 < 2) return;
        estelaArco(cx, cy, R2, a0, 1.3, col, 3, 0.75, 14);
    });
    forma(`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}`, { s: '#cfe3f3', sw: 1.2, dash: [4, 5], op: 0.6 });
    const rad1 = 14 * Math.sqrt(sis.m1) * ks, rad2 = 14 * Math.sqrt(sis.m2) * ks;
    // fuerzas iguales y opuestas; velocidades perpendiculares (la de la ligera, más larga)
    if (S.d.flechas && S.vista.vectores) {
        const u = [Math.cos(th), -Math.sin(th)], tg = [-Math.sin(th), -Math.cos(th)], kf = 50 * ks;
        vec(p1[0] + u[0] * rad1, p1[1] + u[1] * rad1, p1[0] + u[0] * (rad1 + kf), p1[1] + u[1] * (rad1 + kf), CF.F, 'F', 14);
        vec(p2[0] - u[0] * rad2, p2[1] - u[1] * rad2, p2[0] - u[0] * (rad2 + kf), p2[1] - u[1] * (rad2 + kf), CF.F, 'F', 14);
        const kv = Math.min(2 * ks, 90 / Math.max(sis.v1, sis.v2));
        vec(p1[0] - tg[0] * rad1, p1[1] - tg[1] * rad1, p1[0] - tg[0] * (rad1 + sis.v1 * kv), p1[1] - tg[1] * (rad1 + sis.v1 * kv), CF.V, 'v₁', 16);
        vec(p2[0] + tg[0] * rad2, p2[1] + tg[1] * rad2, p2[0] + tg[0] * (rad2 + sis.v2 * kv), p2[1] + tg[1] * (rad2 + sis.v2 * kv), CF.V, 'v₂', 16);
    }
    estrellaSprite(p1[0], p1[1], rad1, 'N');
    estrellaSprite(p2[0], p2[1], rad2, 'A');
    if (millis() < S.anilloHasta) { anillo(p1[0], p1[1], rad1 + 9); anillo(p2[0], p2[1], rad2 + 9); }
    centroMasas(cx, cy);
    if (conRotulos()) {
        chip(cx + (m ? 78 : 96), cy + 30, i18n.t('centro de masas'), CF.cam, 12);
        const l1 = i18n.t('{m} M☉', { m: fx(sis.m1, 1) }), l2 = i18n.t('{m} M☉', { m: fx(sis.m2, 1) });
        T(p1[0] + (p1[0] < cx ? -rad1 - 8 : rad1 + 8), p1[1] + 4, l1, { fs: 12, w: 700, a: p1[0] < cx ? 'end' : 'start', c: CF.S1, sys: true, borde: INK, bw: 3 });
        T(p2[0] + (p2[0] < cx ? -rad2 - 8 : rad2 + 8), p2[1] + 4, l2, { fs: 12, w: 700, a: p2[0] < cx ? 'end' : 'start', c: CF.S2, sys: true, borde: INK, bw: 3 });
        rotuloEsc(m ? 10 : 16, m ? 10 : 16, i18n.t('estrellas mucho más grandes que a escala'), m ? 12 : 13.5);
    }
    relojes(null, 0, i18n.t('{n} años', { n: fx(t, 2) }));
}

// ═════════ EL MUNDO ═════════
const clipMundo = () => { const W = LAY.mundo.w, H = LAY.mundo.h; return LAY.movil ? R(0, 0, W, H, 22) : `M0 24A24 24 0 0 1 24 0H${W - 24}A24 24 0 0 1 ${W} 24V${H}H0Z`; };
function dibujarMundo() {
    recortar(clipMundo(), () => {
        ({ newton: dibujarNewton, kepler: dibujarKepler, sistema: dibujarSistema, dobles: dibujarDobles })[S.modo]();
        dibujarSello();
    });
}
// ═════════ CAPA ESTÁTICA: lo que no cambia de un fotograma a otro, pintado una sola vez ═════════
// Tarjeta de la escena, cielo, parte fija de cada modo (Tierra y montaña; órbitas y Sol), tarjetas del panel y de las
// gráficas. Se copia de golpe cuando la clave (modo, idioma, tema, tamaño, densidad, fuentes…) se repite 3 fotogramas
// seguidos; mientras cambia (arrastrar un deslizador, cambiar el tamaño) se pinta directamente, como antes.
function claveMundoFijo() {
    if (S.modo === 'newton') { const V = vistaNewton(); return `n|${V.s.toFixed(5)}|${V.Ex}|${V.Ey}|${V.top}|${V.k}|${conRotulos() ? 1 : 0}`; }
    if (S.modo === 'sistema') { const V = vistaSistema(); return `s|${V.kr.toFixed(4)}|${V.Sx}|${V.Sy}|${S.s.sel}`; }
    return S.modo;
}
function pintarMundoFijo() {
    if (S.modo === 'newton') estaticoNewton(vistaNewton());
    else if (S.modo === 'sistema') estaticoSistema(vistaSistema());
}
function pintarFondoOrb() {
    const E1 = LAY.esc, m = LAY.movil, Pn = LAY.panel, G = LAY.graf, W = LAY.mundo.w, H = LAY.mundo.h;
    card(E1.x, E1.y, E1.w, E1.h, m ? 22 : 24);
    recortar(clipMundo(), () => { fondoCielo(W, H); pintarMundoFijo(); });
    if (m) card(LAY.mandos.x, LAY.mandos.y, LAY.mandos.w, LAY.mandos.h, 22);
    card(Pn.x, Pn.y, Pn.w, Pn.h, m ? 22 : 24, THEME.panelBg);
    card(G.x, G.y, G.w, G.h, m ? 22 : 24);
    T(G.x + (m ? 18 : 22), G.y + (m ? 32 : 34), i18n.t('Gráficas'), { fs: m ? 17 : 18, w: 700 });
}
// Devuelve true si ha copiado la capa (entonces no hace falta limpiar ni pintar el fondo)
function capaFondoOrb() {
    const M = LAY.mandos, G = LAY.graf;
    const k = [i18n.lang, ORB.claseTema, CV_W, CV_H, LAY.movil ? 1 : 0, M.y, M.h, G.y, G.h, fuentesOrb(), nEstrellas(), claveMundoFijo()].join('|');
    const f = ORB.fondo;
    if (k === f.k) f.n++; else { f.k = k; f.n = 0; }
    if (f.n < 3) return false;
    enCache('fondoOrb', k, CV_W, CV_H, pintarFondoOrb);
    pegarPx('fondoOrb', true);
    return true;
}
function ponerSello(t, sub) {
    if (!S.vista.sellos) return;
    S.sello = { t, sub }; S.tSello = millis();
}
function dibujarSello() {
    if (!S.sello) return;
    const dt = millis() - S.tSello;
    if (dt > 4600) return;
    const m = LAY.movil, w = m ? 250 : 316, W = LAY.mundo.w, H = LAY.mundo.h;
    const pos = { newton: [W / 2 - w / 2 + 140, H - 100], kepler: [556, 452], sistema: [14, 452], dobles: [W / 2 - w / 2, H - 100] }[S.modo];
    const x = m ? (W - w) / 2 : pos[0], y = m ? H - 84 : pos[1];
    const op = dt > 4200 ? (4600 - dt) / 400 : 1;
    grupo({ op }, () => selloEsc(x, y, S.sello.t, S.sello.sub, m, S.tSello));
}

// ═════════ PANEL DE ESTADO ═════════
function estadoPanel() {
    return ({ newton: panelNewton, kepler: panelKepler, sistema: panelSistema, dobles: panelDobles })[S.modo]();
}
const r6 = (tag, col, tag2, msg, datos) => ({ tag, col, tag2, msg, datos });
function panelNewton() {
    const tr = S.n.tr, t = Math.min(S.t, tr.tFin || Infinity), q = tr.at(t), COLN = THEME.tagNeutro;
    const fin = tr.tFin && S.t >= tr.tFin - 1e-6, vueltas = vueltasDe(tr, t);
    const datos = [
        [i18n.t('rapidez'), i18n.t('{v} km/s', { v: fx(q.v, 2) }), THEME.V],
        [i18n.t('altura'), i18n.t('{h} km', { h: miles(Math.max(0, q.alt)) }), THEME.text],
        [i18n.t('gravedad aquí'), fx(q.g, 1) + ' m/s²', THEME.F, Math.round(q.g / 9.81 * 100) + ' %'],
        [i18n.t('periodo'), tr.ligada && tr.tipo !== 'cae' ? i18n.t('{n} min', { n: Math.round(tr.T / 60) }) : '—', THEME.mut],
        [i18n.t('vueltas'), String(vueltas), THEME.mut],
        [i18n.t('energía/kg'), n1(q.ec + q.ep, 1) + ' MJ/kg', THEME.mut],
    ];
    const g = Math.round(q.g / 9.81 * 100);
    if (S.estado === 'listo' && S.t === 0) return r6(i18n.t('LISTA PARA DISPARAR'), COLN, i18n.t('a {v} km/s', { v: fx(tr.v0, 2) }),
        i18n.t('¿Caerá al suelo o dará la vuelta? Pulsa «Disparar» (o Intro). La gravedad en lo alto de la montaña es el {g} % de la del suelo.', { g }), datos);
    if (millis() < S.anilloHasta && S.modo === 'newton' && vueltas >= 1) return r6(i18n.t('¡UNA VUELTA!'), THEME.cam, i18n.t('vuelve a pasar por el cañón'),
        i18n.t('Ha dado la vuelta en {T} min y vuelve al cañón con la misma rapidez: sin aire, nada la frena y no necesita motor.', { T: Math.round(tr.T / 60) }), datos);
    if (tr.tipo === 'cae') {
        if (fin) return r6(i18n.t('AL SUELO'), THEME.F, i18n.t('a {d} km del cañón', { d: miles(R_T * tr.thFin) }),
            i18n.t('Ha caído tras {t} min. Más rápido, cae más lejos… hasta que nunca llega al suelo: a partir de {v} km/s.', { t: Math.round(tr.tFin / 60), v: fx(V_SUELO, 2) }), datos);
        return r6(i18n.t('CAE A LA TIERRA'), THEME.F, i18n.t('no llega a dar la vuelta'),
            i18n.t('Avanza y, a la vez, cae hacia el centro de la Tierra. Va demasiado despacio: el suelo no se curva lo bastante para escaparse de ella.'), datos);
    }
    if (tr.tipo === 'circular') return r6(i18n.t('ÓRBITA CIRCULAR'), VERDE_TAG, i18n.t('e < 0,02 · siempre a la misma altura'),
        i18n.t('Cae hacia la Tierra todo el rato, pero su camino se curva igual que el suelo: siempre a {h} km de altura y con la misma rapidez.', { h: miles(H_MONTE) }), datos);
    if (tr.tipo === 'escapa') {
        if (fin) return r6(i18n.t('SE ESCAPA'), THEME.cam, i18n.t('energía positiva · no vuelve'),
            i18n.t('Ya está a {d} km de la Tierra y sigue alejándose. La gravedad la frena, pero nunca lo bastante para que vuelva.', { d: miles(R_FIN - R_T) }), datos);
        return r6(i18n.t('ESCAPA'), THEME.cam, i18n.t('energía positiva · no vuelve'),
            i18n.t('Va tan rápido que su energía total es positiva: la gravedad la frena, pero no consigue hacerla volver. Hace falta al menos {v} km/s.', { v: fx(V_ESC, 2) }), datos);
    }
    const bajando = q.vr < 0;
    return r6(i18n.t('ÓRBITA ELÍPTICA'), AZUL_TAG, i18n.t('energía negativa · no se escapa'),
        bajando ? i18n.t('Al acercarse a la Tierra va cada vez más deprisa: la gravedad tira un poco hacia delante. Lo más rápido, en el perigeo.')
            : i18n.t('La bala está cayendo todo el rato, pero va tan rápido que el suelo se curva antes de que llegue: cae alrededor de la Tierra.'), datos);
}
function panelKepler() {
    const o = S.k.orb, t = S.t, q = o.at(t), ley = S.k.ley, COLN = THEME.tagNeutro;
    const cerca = q.r < o.rp + 0.12 * (o.ra - o.rp), lejos = q.r > o.ra - 0.12 * (o.ra - o.rp), circ = o.e < 0.05;
    const vr = o.at(t + o.T * 1e-4).r - q.r;
    const tag = circ ? i18n.t('CASI UN CÍRCULO') : cerca ? i18n.t('PERIHELIO') : lejos ? i18n.t('AFELIO') : vr < 0 ? i18n.t('SE ACERCA') : i18n.t('SE ALEJA');
    const col = circ ? COLN : cerca ? THEME.cam : lejos ? AZUL_TAG : COLN;
    const tag2 = i18n.t(['', '1.ª ley · el Sol está en un foco', '2.ª ley · va más rápido cerca del Sol', '3.ª ley · T² = a³'][ley]);
    const datos = [
        [i18n.t('distancia al Sol'), fx(q.r, 2) + ' ' + UA, THEME.text],
        [i18n.t('rapidez'), i18n.t('{v} km/s', { v: fx(q.v, 1) }), THEME.V],
        [i18n.t('periodo'), i18n.t('{n} años', { n: fx(o.T, 2) }), THEME.mut],
        [i18n.t('semieje a'), fx(o.a, 2) + ' ' + UA, THEME.mut],
        [i18n.t('excentricidad'), fx(o.e, 2), THEME.mut],
        ley === 1 ? ['r₁ + r₂', fx(2 * o.a, 2) + ' ' + UA, THEME.cam] : ley === 2 ? [i18n.t('área cada {t}', { t: ES_UN_ANIO() ? i18n.t('mes') : 'T/12' }), fx(o.area / 12, 2) + ' ' + UA2, THEME.cam]
            : ['T² / a³', fx(o.T * o.T / Math.pow(o.a, 3), 2), THEME.cam, i18n.t('años²/ua³')],
    ];
    let msg;
    if (ley === 1) msg = circ ? i18n.t('Con e = {e}, la elipse es casi un círculo, como la órbita de la Tierra (e = 0,017). Sube la excentricidad para ver los dos focos.', { e: fx(o.e, 2) })
        : i18n.t('La órbita es una elipse y el Sol está en un foco, no en el centro. La suma r₁ + r₂ de las distancias a los dos focos vale siempre 2a = {d} ua.', { d: fx(2 * o.a, 2) });
    else if (ley === 2) {
        const veces = (1 + o.e) / (1 - o.e);
        if (circ) msg = i18n.t('Casi un círculo: va casi igual de rápido todo el rato y las zonas de color son casi iguales. Prueba con una órbita más alargada.');
        else if (cerca) msg = i18n.t('Cerca del Sol recorre en {t} un arco {k} veces más largo que lejos, pero la línea Sol‑planeta barre la misma área.', { t: txtTrozo(), k: Math.abs(veces - Math.round(veces)) < 0.05 ? String(Math.round(veces)) : fx(veces, 1) });
        else if (lejos) msg = i18n.t('Lejos del Sol va más despacio: {va} km/s, frente a {vp} km/s en el perihelio. El área barrida en {t} es la misma.', { va: fx(o.at(o.T / 2).v, 1), vp: fx(o.at(0).v, 1), t: txtTrozo() });
        else msg = i18n.t('En tiempos iguales, la línea Sol‑planeta barre áreas iguales: {A} ua² cada {t}.', { A: fx(o.area / 12, 2), t: txtTrozo() });
    } else {
        msg = i18n.t('T² / a³ = 1 año²/ua³, igual que para la Tierra y todos los planetas del Sistema Solar. Con a = {a} ua tarda T = {T} años: {c}.',
            { a: fx(o.a, 2), T: fx(o.T, 2), c: i18n.t(o.T < 0.995 ? 'menos que la Tierra' : o.T > 1.005 ? 'más que la Tierra' : 'lo mismo que la Tierra') });
    }
    return r6(tag, col, tag2, msg, datos);
}
function panelSistema() {
    const i = S.s.sel, [nom, , a, Tp, , , col] = PLANETAS[i], v = vMediaPlaneta(i), vueltas = Math.floor((S.t - S.s.t0) / Tp + 1e-9);
    const dias = Tp < 1 ? ' (' + i18n.t('{n} días', { n: Math.round(Tp * 365.25) }) + ')' : '';
    const datos = [
        [i18n.t('semieje a'), fx(a, 2) + ' ' + UA, THEME.text, i18n.t('{n} M km', { n: miles(a * 149.6) })],
        [i18n.t('periodo T'), i18n.t('{n} años', { n: fx(Tp, 2) }), THEME.text],
        ['T² / a³', fx(Tp * Tp / Math.pow(a, 3), 2), THEME.cam, i18n.t('años²/ua³')],
        [i18n.t('rapidez media'), i18n.t('{v} km/s', { v: fx(v, 1) }), THEME.V],
        [i18n.t('vueltas'), String(Math.max(0, vueltas)), THEME.mut],
        [i18n.t('Tierra'), i18n.t('{v} km/s', { v: fx(vMediaPlaneta(2), 1) }), THEME.mut],
    ];
    let msg;
    if (i === 2) msg = i18n.t('La Tierra tarda un año en dar la vuelta al Sol (por eso es un año) y va a {v} km/s de media. Las demás se comparan con ella.', { v: fx(v, 1) });
    else if (vueltas >= 1) msg = i18n.t('Ha dado una vuelta en {T} años{d}; la Tierra, mientras, {n} vueltas. Cuanto más lejos del Sol, más tarda y más despacio va.', { T: fx(Tp, 2), d: dias, n: fx(Tp, Tp < 10 ? 1 : 0) });
    else msg = i18n.t('Tarda {T} años{d} en dar una vuelta y va a {v} km/s de media. Cuanto más lejos del Sol, más tarda y más despacio va.', { T: fx(Tp, 2), d: dias, v: fx(v, 1) });
    return r6(i18n.t(nom).toUpperCase(), col === '#3f6fe0' ? '#7fa3ff' : col === '#d0603a' ? '#ff9a72' : col, i18n.t('planeta elegido · dato real'), msg, datos);
}
function panelDobles() {
    const s = S.d.sis, igual = Math.abs(s.m1 - s.m2) < 0.05;
    const datos = [
        ['r₁', fx(s.r1, 2) + ' ' + UA, THEME.S1], ['r₂', fx(s.r2, 2) + ' ' + UA, THEME.S2], ['r₁ / r₂', fx(s.r1 / s.r2, 2), THEME.cam],
        ['v₁', i18n.t('{v} km/s', { v: fx(s.v1, 1) }), THEME.V], ['v₂', i18n.t('{v} km/s', { v: fx(s.v2, 1) }), THEME.V], [i18n.t('periodo'), i18n.t('{n} años', { n: fx(s.T, 2) }), THEME.mut],
    ];
    if (igual) return r6(i18n.t('GEMELAS'), THEME.cam, i18n.t('alrededor del centro de masas'),
        i18n.t('Masas iguales: recorren el mismo círculo, una enfrente de la otra y a la misma rapidez. Las fuerzas son iguales y opuestas.'), datos);
    const naranja = s.m1 > s.m2, k = naranja ? s.m1 / s.m2 : s.m2 / s.m1, quien = i18n.t(naranja ? 'La naranja' : 'La azul');
    const msg = Math.abs(k - 2) < 0.05 ? i18n.t('{q} tiene el doble de masa: su círculo es la mitad. Las fuerzas son iguales; la ligera acelera el doble.', { q: quien })
        : i18n.t('{q} tiene {k} veces más masa: su círculo es {k} veces más pequeño. Las fuerzas son iguales; la ligera acelera {k} veces más.', { q: quien, k: fx(k, Math.abs(k - Math.round(k)) < 0.05 ? 0 : 1) });
    return r6(i18n.t('GIRAN JUNTAS'), THEME.cam, i18n.t('alrededor del centro de masas'), msg, datos);
}
function dibujarPanel() {
    const Pn = LAY.panel, m = LAY.movil, x = Pn.x, y = Pn.y, w = Pn.w, px = x + 24, iw = w - 48;
    // (la tarjeta del panel va en la capa estática)
    const st = estadoPanel();
    if (st.tag !== S.tag) { S.tag = st.tag; S.tagT0 = millis(); }
    anunciar({ tag: st.tag + '|' + st.msg.slice(0, 30), txt: st.tag + '. ' + st.msg });
    // La maquetación (medir y partir el texto) solo cambia cuando cambia el mensaje o el tamaño: se guarda
    const cw = iw / 3, kP = [st.tag, st.tag2, st.msg, m ? 1 : 0, y, w, Pn.h, ORB.claseTema, fuentesOrb(), st.datos.map(d => d[0]).join(',')].join('|');
    let P = ORB.panel;
    if (!P || P.k !== kP) {
        const fsT = m ? 15 : 16;
        const tw = anchoT(st.tag, { fs: fsT, w: 700 }) + (m ? 30 : 34), th = m ? 32 : 34;
        const fs2 = st.tag2 ? caber(st.tag2, iw - tw - 14, { fs: m ? 13 : 14, w: 600, sys: true }) : 0;
        let fs = m ? 16.5 : 18, lin;
        do { lin = partir(st.msg, iw, { fs, w: 500 }); if (lin.length > 3) fs -= 0.5; } while (lin.length > 3 && fs > 12);
        const my = m ? 78 : 86, lead = fs * 1.38;
        const ly = Math.min(y + my + Math.max(2, lin.length) * lead - (m ? 4 : 8), y + Pn.h - (m ? 98 : 104));
        const fsSym = st.datos.map(d => caber(d[0], cw - 4, { fs: m ? 14 : 14.5, w: 700 }));
        P = ORB.panel = { k: kP, fsT, tw, th, fs2, fs, lin, my, lead, ly, fsSym };
    }
    const { fsT, tw, th, fs2, fs, lin, my, lead, ly, fsSym } = P;
    grupo({ x: px + tw / 2, y: y + (m ? 32 : 36), s: salto(S.tagT0) }, () => {
        if (THEME.fun) forma(R(-tw / 2 + 3, -th / 2 + 3, tw, th, th / 2), { f: INK });
        forma(R(-tw / 2, -th / 2, tw, th, th / 2), { f: st.col, s: INK, sw: 2.5 });
        TL(0, fsT * 0.36, st.tag, { fs: fsT, w: 700, a: 'middle', c: INK, ls: 0.6 });
    });
    if (st.tag2) T(px + tw + (m ? 12 : 14), y + (m ? 38 : 42), st.tag2, { fs: fs2, w: 600, c: THEME.mut, sys: true });
    lin.forEach((t, i) => T(px, y + my + i * lead, t, { fs, w: 500 }));
    forma(`M${px} ${ly}H${x + w - 24}`, { s: THEME.linea, sw: 1.4 });
    st.datos.forEach(([sym, val, col, sub], i) => {
        const cx = px + cw * (i % 3), yy = ly + (m ? 25 : 27) + Math.floor(i / 3) * (m ? 42 : 44);
        T(cx, yy, sym, { fs: fsSym[i], w: 700, c: col });
        const fsV = caber(val, cw - 6, { fs: m ? 15.5 : 16.5, w: 700 });
        T(cx, yy + 20, val, { fs: fsV, w: 700 });
        if (sub && !m) {
            const xs = cx + anchoT(val, { fs: fsV, w: 700 }) + 6;
            if (xs + anchoT(sub, { fs: 12, sys: true }) < cx + cw + 40) T(xs, yy + 20, sub, { fs: 12, c: THEME.mut, sys: true });
        }
    });
}

// ═════════ GRÁFICAS (en papel, ampliables) ═════════
const numEje = (v, d) => d === 0 && Math.abs(v) >= 10000 ? miles(v) : n1(v, d);
function decimales(p) { return Math.abs(p - Math.round(p)) < 1e-9 ? 0 : Math.abs(p * 10 - Math.round(p * 10)) < 1e-9 ? 1 : 2; }
// Eje: de v0 a v1 con rejilla fina y etiquetas cada «et»
function eje(v0, v1, nRej = 8) {
    const rej = pasoBonito(v1 - v0, nRej);
    let et = pasoBonito(v1 - v0, nRej / 3);
    if (Math.abs(et / rej - Math.round(et / rej)) > 1e-9) et = rej * 2;
    return { v0: Math.floor(v0 / rej + 1e-9) * rej, v1: techo(v1, rej), rej, et };
}
// Ventana de tiempo de las gráficas: una vuelta (o hasta el final) y, si sigue, la siguiente
function ventana(span) {
    const meses = MODO[S.modo].unidadX === 1 / 12;
    const ex = meses && span <= 15 ? { v1: Math.ceil(span / 3 - 1e-9) * 3, rej: 1, et: 3 } : meses && span <= 30 ? { v1: Math.ceil(span / 6 - 1e-9) * 6, rej: 2, et: 6 } : eje(0, span, 10), w = ex.v1, uX = MODO[S.modo].unidadX, tx = S.t / uX;
    const x0 = Math.floor(tx / w + 1e-9) * w;
    return { x0: tx > 0 && Math.abs(tx - x0) < 1e-9 ? Math.max(0, x0 - w) : x0, x1: (tx > 0 && Math.abs(tx - x0) < 1e-9 ? Math.max(0, x0 - w) : x0) + w, rej: ex.rej, et: ex.et, tx };
}
function confGraficas() {
    return ({ newton: grafNewton, kepler: grafKepler, sistema: grafSistema, dobles: grafDobles })[S.modo]();
}
function grafNewton() {
    const tr = S.n.tr, spanS = tr.tFin || tr.T, Wd = ventana(spanS / 60), tx = Math.min(Wd.tx, (tr.tFin || Infinity) / 60);
    const disparada = S.estado !== 'listo' || S.t > 0;
    const t0 = Wd.x0, t1 = Math.max(t0, tx);
    const hMax = tr.tipo === 'cae' ? H_MONTE : tr.ligada ? tr.ra - R_T : R_FIN - R_T;
    const yA = eje(0, hMax * 1.04, 8);
    const at = (tm) => tr.at(tm * 60);
    const rMin = tr.tipo === 'cae' ? R_T : tr.rp, ecMax = tr.tipo === 'cae' ? at(tr.tFin / 60).ec : tr.at(tr.nu0 === 0 ? 0 : tr.T / 2).ec;
    const yE = eje(-MU_T / rMin * 1.04, Math.max(5, ecMax * 1.12), 8);
    const base = { x0: Wd.x0, x1: Wd.x1, rejX: Wd.rej, etX: Wd.et, ux: i18n.t(MODO.newton.ux), cursor: disparada ? tx : null, tiempo: true };
    const g1 = Object.assign({}, base, { tit: i18n.t('Altura h (km)'), sub: 'h‑t', y0: yA.v0, y1: yA.v1, rejY: yA.rej, etY: yA.et, series: [], lect: [] });
    const g2 = Object.assign({}, base, { tit: i18n.t('Energía por kg (MJ/kg)'), sub: i18n.t('la suma no cambia'), y0: yE.v0, y1: yE.v1, rejY: yE.rej, etY: yE.et, series: [], lect: [] });
    if (disparada && t1 > t0) {
        g1.series.push({ fn: (x) => Math.max(0, at(x).alt), t0, t1, c: THEME.gAlt, nom: 'h', u: 'km' });
        const ec = (x) => at(x).ec, ep = (x) => at(x).ep, et = tr.energia;
        g2.series.push({ fn: ec, t0, t1, c: THEME.gEc, lab: i18n.t('cinética'), ldy: 2, nom: i18n.t('cinética'), u: 'MJ/kg' });
        g2.series.push({ fn: ep, t0, t1, c: THEME.gEp, lab: i18n.t('potencial'), ldy: 12, nom: i18n.t('potencial'), u: 'MJ/kg' });
        g2.series.push({ fn: () => et, t0, t1, c: THEME.gE, lab: i18n.t('total: {e}', { e: n1(et, 1) }), ldy: -12, nom: i18n.t('total'), u: 'MJ/kg' });
    }
    return [g1, g2];
}
function grafKepler() {
    const o = S.k.orb, ley = S.k.ley;
    if (ley === 3) {
        const pts = [[0.387, 0.241, 'Mercurio'], [0.723, 0.615, 'Venus'], [1, 1, 'Tierra'], [1.524, 1.881, 'Marte']];
        const g1 = { tit: i18n.t('Periodo T (años) y semieje a (ua)'), sub: 'T² = a³', x0: 0, x1: 1.6, rejX: 0.2, etX: 0.4, ux: i18n.t('a (ua)'), y0: 0, y1: 2, rejY: 0.25, etY: 0.5,
            series: [{ fn: (x) => Math.pow(x, 1.5), t0: 0, t1: 1.6, gris: true }],
            puntos: pts.map(([a, T, n]) => [a, T, i18n.t(n), THEME.gris, false, 9, n === 'Marte' ? 10 : -2, n !== 'Tierra' || Math.abs(o.a - 1) < 0.08]).concat([[o.a, o.T, i18n.t('tu órbita'), THEME.cam, true, 10, 12]]), lect: [] };
        const barras = pts.map(([a, T, n]) => ({ lab: i18n.t(n).slice(0, 3), v: T * T / Math.pow(a, 3), c: { Mercurio: '#b9b2a8', Venus: '#e8cd8e', Tierra: '#4b9be0', Marte: '#d0603a' }[n] }));
        barras.push({ lab: i18n.t('tuya'), v: o.T * o.T / Math.pow(o.a, 3), c: '#ffd84a', act: true });
        const g2 = { tit: 'T² / a³', sub: i18n.t('T en años, a en ua'), y0: 0, y1: 1.2, rejY: 0.2, etY: 0.4, barras, ref: { v: 1, lab: i18n.t('todos: 1,00') }, lect: [] };
        return [g1, g2];
    }
    const Wd = ventana(12 * o.T), tx = Wd.tx, t0 = Wd.x0, t1 = Math.max(t0, tx), at = (x) => o.at(x / 12);
    const base = { x0: Wd.x0, x1: Wd.x1, rejX: Wd.rej, etX: Wd.et, ux: i18n.t(MODO.kepler.ux), cursor: tx, tiempo: true };
    if (ley === 1) {
        const yR = eje(0, o.ra * 1.08, 8);
        const g1 = Object.assign({}, base, { tit: i18n.t('Distancia al Sol r (ua)'), sub: i18n.t('mínima en el perihelio'), y0: 0, y1: yR.v1, rejY: yR.rej, etY: yR.et,
            series: [{ fn: (x) => at(x).r, t0, t1, c: THEME.gAlt, nom: 'r', u: UA, n: 260 }], lect: [] });
        const y2 = eje(0, 2 * o.a * 1.25, 8);
        const g2 = Object.assign({}, base, { tit: i18n.t('Suma de distancias r₁ + r₂ (ua)'), sub: i18n.t('siempre 2a'), y0: 0, y1: y2.v1, rejY: y2.rej, etY: y2.et,
            series: [{ fn: () => 2 * o.a, t0, t1, c: THEME.gE, lab: '2a = ' + fx(2 * o.a, 2), ldy: -12, nom: 'r₁ + r₂', u: UA }], lect: [] });
        return [g1, g2];
    }
    const yV = eje(0, o.at(0).v * 1.06, 8);
    const g1 = Object.assign({}, base, { tit: i18n.t('Rapidez v (km/s)'), sub: i18n.t('más rápido en el perihelio'), y0: 0, y1: yV.v1, rejY: yV.rej, etY: yV.et,
        series: [{ fn: (x) => at(x).v, t0, t1, c: THEME.gV, nom: 'v', u: 'km/s', n: 300 }], chips: [], lect: [] });
    if (o.e > 0.05 && tx - t0 > 6 * o.T) g1.chips.push([t0 + 6 * o.T, o.at(o.T / 2).v + yV.v1 * 0.1, i18n.t('afelio: {v}', { v: fx(o.at(o.T / 2).v, 1) }), THEME.gV]);
    const vuelta = Math.floor(S.t / o.T + 1e-9), hechos = vuelta >= 1 ? 12 : Math.floor((S.t / o.T) * 12 + 1e-9);
    const A = o.area / 12, yA = eje(0, A * 1.45, 6);
    const barras = [];
    for (let j = 1; j <= 12; j++) barras.push({ lab: String(j), v: j <= hechos ? A : 0, c: (j === 6 || j === 12) ? '#ffd84a' : (j % 2 ? '#7fc8ef' : '#a9dcf7'), act: j === 6 || j === 12, vacia: j > hechos });
    const g2 = { tit: i18n.t('Área barrida cada {t} (ua²)', { t: txtTrozo() }), sub: i18n.t('trozos 1 a 12'), y0: 0, y1: yA.v1, rejY: yA.rej, etY: yA.et, barras,
        ref: hechos >= 2 ? { v: A, lab: i18n.t('todas iguales: {A}', { A: fx(A, 2) }) } : null, lect: [] };
    return [g1, g2];
}
function grafSistema() {
    const sel = S.s.sel;
    const off = [[0, 0], [0, 0], [0, 0], [0, 0], [10, -4], [8, -12], [9, 0], [-66, 12]];
    const puntos = PLANETAS.map(([n, , a, Tp, , , col], i) => [a, Tp, i >= 4 || i === sel ? i18n.t(n) : '', col, i === sel, i === sel && i < 4 ? 12 : off[i][0], i === sel && i < 4 ? -46 : off[i][1]]);
    const g1 = { tit: i18n.t('Periodo T (años) y semieje a (ua)'), sub: 'T² = a³', x0: 0, x1: 32, rejX: 4, etX: 8, ux: i18n.t('a (ua)'), y0: 0, y1: 180, rejY: 30, etY: 60,
        series: [{ fn: (x) => Math.pow(x, 1.5), t0: 0, t1: 32, gris: true }], puntos, lect: [] };
    const g2 = { tit: i18n.t('T² / a³ de cada planeta'), sub: i18n.t('T en años, a en ua'), y0: 0, y1: 1.2, rejY: 0.2, etY: 0.4,
        barras: PLANETAS.map(([n, , a, Tp, , , col], i) => ({ lab: i18n.t(n).slice(0, 3), v: Tp * Tp / Math.pow(a, 3), c: i === sel ? '#ffd84a' : col, act: i === sel })),
        ref: { v: 1, lab: i18n.t('todos: 1,00') }, lect: [] };
    return [g1, g2];
}
const SUPER = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const potencia = (n) => '10' + String(n).split('').map(c => SUPER[c]).join('');
function grafDobles() {
    const s = S.d.sis, Wd = ventana(12 * s.T), tx = Wd.tx, t0 = Wd.x0, t1 = Math.max(t0, tx);
    const exE = Math.floor(Math.log10(Math.max(Math.abs(s.ep), 1))) - 2, kE = Math.pow(10, exE);
    const ec = s.ec / kE, ep = s.ep / kE, et = ec + ep, yE = eje(ep * 1.12, ec * 1.5, 8);
    const g1 = { x0: Wd.x0, x1: Wd.x1, rejX: Wd.rej, etX: Wd.et, ux: i18n.t(MODO.dobles.ux), cursor: tx, tiempo: true,
        tit: i18n.t('Energía ({p} J)', { p: potencia(exE) }), sub: i18n.t('la total no cambia'), y0: yE.v0, y1: yE.v1, rejY: yE.rej, etY: yE.et, lect: [],
        series: t1 > t0 ? [{ fn: () => ec, t0, t1, c: THEME.gEc, lab: i18n.t('cinética'), nom: i18n.t('cinética'), u: potencia(exE) + ' J' },
            { fn: () => ep, t0, t1, c: THEME.gEp, lab: i18n.t('potencial'), ldy: -6, nom: i18n.t('potencial'), u: potencia(exE) + ' J' },
            { fn: () => et, t0, t1, c: THEME.gE, lab: i18n.t('total'), nom: i18n.t('total'), u: potencia(exE) + ' J' }] : [] };
    const exF = Math.floor(Math.log10(s.F)), kF = Math.pow(10, exF), F = s.F / kF, yF = eje(0, F * 1.4, 6);
    const g2 = { tit: i18n.t('Fuerza sobre cada estrella ({p} N)', { p: potencia(exF) }), sub: i18n.t('iguales y opuestas'), y0: 0, y1: yF.v1, rejY: yF.rej, etY: yF.et, lect: [],
        barras: [{ lab: i18n.t('sobre la naranja'), v: F, c: '#ffab5c' }, { lab: i18n.t('sobre la azul'), v: F, c: '#8cc8ff' }], ref: { v: F, lab: i18n.t('iguales: {F}', { F: fx(F, 1) }) } };
    return [g1, g2];
}
function papel(x, y, w, h, o, grande) {
    if (THEME.fun) forma(R(x + 4, y + 5, w, h, grande ? 16 : 14), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, grande ? 16 : 14), { f: THEME.paper, s: THEME.fun ? INK : THEME.paperLine, sw: THEME.fun ? 2.5 : 1.5 });
    const fs = grande ? 19 : 13.5, x1 = x + (grande ? 22 : 14), yt = y + (grande ? 30 : 21);
    const fsT = caber(o.tit, w - (grande ? 90 : 56), { fs, w: 700 });
    T(x1, yt, o.tit, { fs: fsT, w: 700, c: THEME.paperInk });
    const wt = anchoT(o.tit, { fs: fsT, w: 700 }), libre = w - wt - (grande ? 110 : 74);
    if (o.sub && libre > 40) T(x1 + wt + 8, yt, o.sub, { fs: caber(o.sub, libre, { fs: grande ? 15 : 12, w: 500, sys: true }), w: 500, c: THEME.fun ? '#4d6b85' : THEME.paperInk, sys: true });
}
// Geometría de una gráfica (mide las etiquetas del eje vertical)
function geometriaGrafica(x, y, w, h, o, G) {
    const fsE = G ? 15 : 11;
    const anchoY = Math.max(anchoT(numEje(o.y1, decimales(G ? o.rejY : o.etY)), { fs: fsE, sys: true }), anchoT(numEje(o.y0, decimales(G ? o.rejY : o.etY)), { fs: fsE, sys: true }));
    return { L: x + Math.max(G ? 64 : 46, anchoY + (G ? 22 : 16)), Rr: x + w - (G ? 24 : 14), Tp: y + (G ? 52 : 36), B: y + h - (G ? 34 : 24) };
}
// El «papel» de la gráfica: tarjeta, rejilla, ejes con sus números, barras, curva gris de referencia y puntos.
// Todo eso solo cambia cuando cambia la gráfica (otro modo, otra órbita, otra ventana de tiempo): se pinta una vez.
function papelGrafica(x, y, w, h, o, G, ge) {
    const { L, Rr, Tp, B } = ge;
    papel(x, y, w, h, o, G);
    const fsE = G ? 15 : 11, ink = THEME.paperInk;
    const Y = (v) => B - (v - o.y0) / (o.y1 - o.y0) * (B - Tp);
    const dY = decimales(o.etY), dYf = decimales(o.rejY);
    // rejilla horizontal y etiquetas del eje vertical
    if (G) { let f = ''; for (let v = o.y0 + o.rejY / 2; v < o.y1; v += o.rejY) f += `M${L} ${Y(v)}H${Rr}`; forma(f, { s: THEME.paperGrid, sw: 1, op: 0.55 }); }
    let rej = '';
    for (let v = o.y0; v <= o.y1 + 1e-9; v += o.rejY) if (Math.abs(v) > 1e-9) rej += `M${L} ${Y(v)}H${Rr}`;
    const pasoEt = G ? o.rejY : o.etY;
    for (let v = Math.ceil(o.y0 / pasoEt - 1e-9) * pasoEt; v <= o.y1 + 1e-9; v += pasoEt) T(L - 6, Y(v) + 4, numEje(Math.abs(v) < 1e-9 ? 0 : v, G ? dYf : dY), { fs: fsE, a: 'end', c: ink, sys: true });
    if (o.barras) {
        forma(rej, { s: THEME.paperGrid, sw: 1 });
        forma(`M${L} ${Y(0)}H${Rr}`, { s: THEME.ejePapel || '#6f8aa1', sw: 1.8 });
        const n = o.barras.length, bw = (Rr - L) / n;
        o.barras.forEach((b, i) => {
            const bx = L + i * bw + bw * 0.18, ww = bw * 0.64, yy = Y(Math.min(b.v, o.y1));
            if (b.vacia) forma(R(bx, Y(o.y1 * 0.02 + (o.ref ? o.ref.v : 0) * 0.98), ww, B - Y(o.y1 * 0.02 + (o.ref ? o.ref.v : 0) * 0.98), 3), { s: '#8496a6', sw: 1.2, dash: [3, 3], op: 0.6 });
            else {
                forma(R(bx + 2, yy + 2, ww, B - yy, 3), { f: INK, op: 0.18 });
                forma(R(bx, yy, ww, B - yy, 3), { f: b.c, s: INK, sw: b.act ? 2.4 : 1.3 });
                forma(R(bx + 3, yy + 3, ww * 0.22, Math.max(0, B - yy - 6), 2), { f: '#fff', op: 0.3 });
            }
            const fl = caber(b.lab, bw + 4, { fs: G ? 14 : 10.5, w: b.act ? 800 : 500, sys: true });
            T(bx + ww / 2, B + (G ? 21 : 15), b.lab, { fs: fl, w: b.act ? 800 : 500, a: 'middle', c: ink, sys: true });
        });
        if (o.ref) {
            forma(`M${L} ${Y(o.ref.v)}H${Rr}`, { s: THEME.ref, sw: 2, dash: [6, 4] });
            etiquetaPapel(Rr - 4, Y(o.ref.v) - (G ? 16 : 13), o.ref.lab, THEME.ref, G ? 15 : 12.5, false, true);
        }
        return;
    }
    const X = (v) => L + (v - o.x0) / (o.x1 - o.x0) * (Rr - L);
    if (G) { let f = ''; for (let v = o.x0 + o.rejX / 2; v < o.x1; v += o.rejX) f += `M${X(v)} ${Tp}V${B}`; forma(f, { s: THEME.paperGrid, sw: 1, op: 0.55 }); }
    for (let v = o.x0; v <= o.x1 + 1e-9; v += o.rejX) rej += `M${X(v)} ${Tp}V${B}`;
    forma(rej, { s: THEME.paperGrid, sw: 1 });
    forma(`M${L} ${Y(Math.max(o.y0, 0))}H${Rr}`, { s: THEME.ejePapel || '#6f8aa1', sw: 1.8 });
    const dX = decimales(G ? o.rejX : o.etX), pasoX = G ? o.rejX : o.etX;
    const uw = anchoT(o.ux, { fs: fsE, w: 700, sys: true });
    for (let v = Math.ceil(o.x0 / pasoX - 1e-9) * pasoX; v <= o.x1 + 1e-9; v += pasoX) { if (X(v) > Rr - uw - 12) break; T(X(v), B + (G ? 21 : 15), numEje(v, dX), { fs: fsE, a: 'middle', c: ink, sys: true }); }
    T(Rr, B + (G ? 21 : 15), o.ux, { fs: fsE, w: 700, a: 'end', c: ink, sys: true });
    const gris = (o.series || []).filter(se => se.gris);
    if (gris.length) recortar(R(L - 6, Tp - 8, Rr - L + 12, B - Tp + 16), () => gris.forEach(se => forma(trazoSerie(se, X, Y), { s: '#8496a6', sw: 2.2, dash: [6, 5], op: 0.9 })));
    (o.puntos || []).forEach(([px, py, lab, col, act, ldx, ldy, soloG]) => {
        if (px > o.x1 || py > o.y1) return;
        forma(E(X(px), Y(py), act ? 7 : 5, act ? 7 : 5), { f: col, s: INK, sw: act ? 2.6 : 1.8 });
        if (lab && (G || !soloG)) etiquetaPapel(Math.min(Rr - 50, X(px) + (ldx || 9)), Y(py) + (ldy || 0), lab, act ? THEME.paperInk : '#4d6b85', G ? 14 : 12, true);
    });
}
// Trazado de una serie como Path2D (sin construir ni analizar cadenas de texto)
function trazoSerie(se, X, Y) {
    const n = se.n || 160, p = new Path2D();
    for (let i = 0; i <= n; i++) { const t = se.t0 + (se.t1 - se.t0) * i / n, px = X(t), py = Y(se.fn(t)); if (i) p.lineTo(px, py); else p.moveTo(px, py); }
    return p;
}
function firmaPapel(x, y, w, h, o, G) {
    return [ORB.claseTema, fuentesOrb(), pixelDensity(), x, y, w, h, G ? 1 : 0, o.tit, o.sub, o.ux, o.x0, o.x1, o.y0, o.y1, o.rejX, o.etX, o.rejY, o.etY,
        o.barras ? o.barras.map(b => `${b.lab},${b.v},${b.c},${b.act ? 1 : 0},${b.vacia ? 1 : 0}`).join(';') : '',
        o.ref ? o.ref.v + ',' + o.ref.lab : '', o.puntos ? JSON.stringify(o.puntos) : '', (o.series || []).some(se => se.gris) ? 'g' : ''].join('|');
}
function grafica(x, y, w, h, o, gr = {}) {
    const G = !!gr.grande;
    // el papel se copia de la caché cuando la gráfica es la misma 3 fotogramas seguidos
    const hueco = `${x}|${y}|${w}|${h}|${G ? 1 : 0}`;
    let e = ORB.pap.get(hueco);
    if (!e) { e = { k: '', n: 0, ge: null }; ORB.pap.set(hueco, e); }
    const k = firmaPapel(x, y, w, h, o, G);
    if (k === e.k) e.n++; else { e.k = k; e.n = 0; e.ge = null; }
    if (!e.ge) e.ge = geometriaGrafica(x, y, w, h, o, G);
    const { L, Rr, Tp, B } = e.ge;
    if (e.n >= 3) { enCache('papel|' + hueco, k, w + 8, h + 10, () => papelGrafica(x, y, w, h, o, G, e.ge), x - 2, y - 2); pegarPx('papel|' + hueco, false); }
    else papelGrafica(x, y, w, h, o, G, e.ge);
    if (o.barras) { S.graf.push({ L, Rr, Tp: Tp - 10, B: B + 6, o: null }); return; }
    const Y = (v) => B - (v - o.y0) / (o.y1 - o.y0) * (B - Tp);
    const X = (v) => L + (v - o.x0) / (o.x1 - o.x0) * (Rr - L);
    const vivas = (o.series || []).filter(se => !se.gris);
    if (vivas.length) recortar(R(L - 6, Tp - 8, Rr - L + 12, B - Tp + 16), () => {
        vivas.forEach(se => {
            const d = trazoSerie(se, X, Y);
            forma(d, { s: INK, sw: 6, op: 0.2, lj: 'round' });
            forma(d, { s: se.c, sw: G ? 4 : 3.2, lj: 'round', lc: 'round' });
            if (se.punto !== false) forma(E(X(se.t1), Y(se.fn(se.t1)), G ? 7 : 5, G ? 7 : 5), { f: se.c, s: INK, sw: 2 });
        });
    });
    // etiquetas de las curvas: junto al último punto, separadas en vertical para que no se pisen
    if (!G) {
        const eti = vivas.filter(se => se.lab).map(se => {
            const w = anchoT(se.lab, { fs: 12.5, w: 700, sys: true }) + 16;
            return { se, w, x: Math.min(Rr - w - 4, X(se.t1) + (se.ldx || 8)), y: Y(se.fn(se.t1)) + (se.ldy || 0) };
        }).sort((a, b) => a.y - b.y);
        const hE = 22;
        for (let i = 1; i < eti.length; i++) if (eti[i].y - eti[i - 1].y < hE && eti[i].x < eti[i - 1].x + eti[i - 1].w && eti[i - 1].x < eti[i].x + eti[i].w) eti[i].y = eti[i - 1].y + hE;
        const exceso = eti.length ? eti[eti.length - 1].y - (B - 12) : 0;
        if (exceso > 0) eti.forEach(e => e.y -= exceso);
        for (let i = eti.length - 2; i >= 0; i--) if (eti[i + 1].y - eti[i].y < hE) eti[i].y = eti[i + 1].y - hE;
        eti.forEach(e => etiquetaPapel(e.x, e.y, e.se.lab, e.se.c, 12.5, true));
    }
    (o.chips || []).forEach(([cx_, cy_, lab, col]) => etiquetaPapel(X(cx_), Y(cy_), lab, col, G ? 15 : 12.5, true));
    if (o.cursor != null) {
        const xc = X(Math.max(o.x0, Math.min(o.x1, o.cursor)));
        forma(`M${xc} ${Tp - 6}V${B}`, { s: THEME.cursor, sw: 2.6 });
        if (G) lectura(o, { L, Rr, Tp, B, X, Y, xc });
    }
    if (o.tiempo) S.graf.push({ L, Rr, Tp: Tp - 10, B: B + 6, o });
}
// Gráfica ampliada: el instante arriba y el valor de cada curva junto a su punto
function lectura(o, g) {
    const fs = 15.5, md = MODO[S.modo];
    const tTxt = 't = ' + md.fmt(o.cursor * md.unidadX);
    const wt = anchoT(tTxt, { fs, w: 700, sys: true }) + 18;
    etiquetaPapel(Math.max(g.L + wt / 2, Math.min(g.Rr - wt / 2, g.xc)), g.Tp + 14, tTxt, THEME.cursor, fs);
    (o.series || []).forEach((se, i) => {
        if (se.gris || !se.nom) return;
        const v = se.fn(se.t1), txt = `${se.nom} = ${n1(v, Math.abs(v) < 100 ? 1 : 0)} ${se.u}`;
        const w = anchoT(txt, { fs, w: 700, sys: true }) + 18, px = g.X(se.t1), py = g.Y(v) + (i === 2 ? -20 : 0);
        const der = px + 14 + w <= g.Rr;
        etiquetaPapel(der ? px + 14 + w / 2 : px - 14 - w / 2, Math.max(g.Tp + 40, Math.min(g.B - 12, py)), txt, se.c, fs);
    });
}
// Etiqueta sobre el papel: fondo del papel, borde y texto del color de la serie. izq: x es el borde izquierdo; der: x es el derecho
function etiquetaPapel(x, y, lab, col, fs, izq, der) {
    const w = anchoT(lab, { fs, w: 700, sys: true }) + 16, h = fs + 8;
    const x0 = der ? x - w : izq ? x : x - w / 2;
    forma(R(x0, y - h / 2, w, h, h / 2), { f: THEME.fun ? '#f4f9fd' : THEME.paper, s: col, sw: 1.6 });
    T(x0 + w / 2, y + fs * 0.36, lab, { fs, w: 700, a: 'middle', c: col, sys: true });
}
function huecosGraficas() {
    const G = LAY.graf, m = LAY.movil;
    const px = G.x + (m ? 12 : 18), gw = G.w - (m ? 24 : 36), y0 = G.y + 54, gh = (G.h - 54 - 14 - 10) / 2;
    return { px, gw, y0, gh, pos: (i) => y0 + i * (gh + 10) };
}
function dibujarGraficas() {
    const G = LAY.graf, m = LAY.movil;
    // (la tarjeta y el título «Gráficas» van en la capa estática)
    S.graf = [];
    const g = confGraficas(), H = huecosGraficas();
    const k = (id) => id === 'g1' ? 0 : 1;
    if (m && S.zoom) { grafica(H.px, H.y0, H.gw, H.gh * 2 + 10, g[k(S.zoom)], { grande: true }); return; }
    g.forEach((o, i) => grafica(H.px, H.pos(i), H.gw, H.gh, o));
    if (S.zoom) {        // escritorio: la ampliada, sobre el cielo (los mandos siguen a mano)
        const Z = zonaZoom(), Wm = LAY.mundo.w, Hm = LAY.mundo.h;
        S.graf = S.graf.filter(x => false);
        forma(`M0 ${Hm}V24Q0 0 24 0H${Wm - 24}Q${Wm} 0 ${Wm} 24V${Hm}Z`, { f: THEME.panelBg });
        grafica(Z.x, Z.y, Z.w, Z.h, g[k(S.zoom)], { grande: true });
    }
}
function zonaZoom() {
    if (LAY.movil) { const H = huecosGraficas(); return { x: H.px, y: H.y0, w: H.gw, h: H.gh * 2 + 10 }; }
    return { x: 18, y: 18, w: LAY.mundo.w - 36, h: LAY.mundo.h - 36 };
}
function colocarZoom() {
    if (!LAY) return;
    const H = huecosGraficas(), m = LAY.movil;
    ['g1', 'g2'].forEach((k, i) => {
        const b = $('zoom-' + k); if (!b) return;
        const yy = m && S.zoom === k ? H.y0 : H.pos(i);
        colocarSobreLienzo(b, { x: H.px + H.gw - 36, y: yy + 6, w: 28 }, CV_W, CV_H);
        b.hidden = !!(m && S.zoom && S.zoom !== k);
        b.setAttribute('aria-pressed', String(S.zoom === k));
        b.textContent = S.zoom === k && m ? '✕' : '⤢';
    });
    const c = $('zoom-cerrar');
    if (c) {
        const Z = zonaZoom();
        colocarSobreLienzo(c, { x: Z.x + Z.w - 40, y: Z.y + 8, w: 32 }, CV_W, CV_H);
        c.hidden = m || !S.zoom;
    }
}
function ampliar(k) {
    S.zoom = S.zoom === k ? null : k;
    colocarZoom();
    const g = confGraficas()[k === 'g2' ? 1 : 0];
    anunciar({ tag: 'zoom-' + S.zoom + '-' + Date.now(), txt: S.zoom ? i18n.t('{g}, ampliada. Esc para volver.', { g: g.tit }) : i18n.t('Gráfica de nuevo en su sitio.') });
}
function nombresZoom() {
    const g = confGraficas();
    ['g1', 'g2'].forEach((k, i) => { const b = $('zoom-' + k); if (b) b.setAttribute('aria-label', i18n.t('Ampliar la gráfica «{g}»', { g: g[i].tit })); });
}

// ═════════ TIEMPO ═════════
function tFin() { return S.modo === 'newton' ? (S.n.tr.tFin || Infinity) : Infinity; }
function avanzar() {
    if (S.estado !== 'marcha') return;
    const md = MODO[S.modo], antes = S.t;
    let nuevo = antes + Math.min(deltaTime || 16.7, 50) / 1000 * S.ritmo * md.base;
    if (nuevo >= tFin()) { nuevo = tFin(); S.t = nuevo; setEstado('fin'); alTerminar(); return; }
    S.t = nuevo;
    eventos(antes, nuevo);
}
// Momentos clave: una vuelta completa (o el sello de la 2.ª ley)
function eventos(t0, t1) {
    if (t1 <= t0) return;
    const md = S.modo;
    if (md === 'newton') {
        const tr = S.n.tr; if (!tr.ligada || tr.tipo === 'cae') return;
        const v0 = vueltasDe(tr, t0), v1 = vueltasDe(tr, t1);
        if (v1 > v0 && v1 === 1) {
            S.anilloHasta = millis() + 3500;
            ponerSello(i18n.t('¡EN ÓRBITA!'), i18n.t('una vuelta en {T} min', { T: Math.round(tr.T / 60) }));
            anunciar({ tag: 'vuelta-' + Date.now(), txt: i18n.t('Una vuelta completa: la bala vuelve a pasar por el cañón.') });
            ganarRetoOrb('orbita');
            if (tr.tipo === 'circular') ganarRetoOrb('circular');
        }
    } else if (md === 'kepler') {
        const o = S.k.orb;
        if (Math.floor(t1 / o.T + 1e-9) > Math.floor(t0 / o.T + 1e-9)) {
            S.anilloHasta = millis() + 3000;
            if (S.k.ley === 2 && o.e > 0.05) {
                ponerSello(i18n.t('¡ÁREAS IGUALES!'), ES_UN_ANIO() ? i18n.t('un mes cerca del Sol = un mes lejos') : i18n.t('mismo tiempo, misma área'));
                if (o.e >= 0.5 - 1e-9 && S.k.tocado && Math.floor(t1 / o.T + 1e-9) === 1) ganarRetoOrb('areas');   // hay que elegir la órbita: la de partida ya vale
            } else if (S.k.ley === 3) ponerSello(i18n.t('¡UNA VUELTA!'), i18n.t('T = {T} años', { T: fx(o.T, 2) }));
            anunciar({ tag: 'kv-' + Date.now(), txt: i18n.t('Una vuelta completa: {T} años.', { T: fx(o.T, 2) }) });
        }
    } else if (md === 'sistema') {
        const i = S.s.sel, Tp = PLANETAS[i][3], a = Math.floor((t0 - S.s.t0) / Tp + 1e-9), b = Math.floor((t1 - S.s.t0) / Tp + 1e-9);
        if (b > a && b === 1) {
            ponerSello(i18n.t('¡UNA VUELTA!'), i18n.t('{p} tarda {T} años', { p: i18n.t(PLANETAS[i][0]), T: fx(Tp, 2) }));
            anunciar({ tag: 'sv-' + Date.now(), txt: i18n.t('{p} ha dado una vuelta al Sol: {T} años.', { p: i18n.t(PLANETAS[i][0]), T: fx(Tp, 2) }) });
            if (i === 7) ganarRetoOrb('neptuno');
        }
    } else {
        const s = S.d.sis;
        if (Math.floor(t1 / s.T + 1e-9) > Math.floor(t0 / s.T + 1e-9) && Math.floor(t1 / s.T + 1e-9) === 1) {
            S.anilloHasta = millis() + 3000;
            const igual = Math.abs(s.m1 - s.m2) < 0.05;
            ponerSello(i18n.t(igual ? '¡GEMELAS!' : '¡UNA VUELTA!'), i18n.t('las dos a la vez: {T} años', { T: fx(s.T, 2) }));
            if (igual) ganarRetoOrb('gemelas');
        }
    }
}
function alTerminar() {
    const tr = S.n.tr;
    if (S.modo !== 'newton') return;
    if (tr.tipo === 'cae') {
        const grados = tr.thFin * 180 / Math.PI;
        ponerSello(i18n.t('¡AL SUELO!'), i18n.t('a {d} km del cañón', { d: miles(R_T * tr.thFin) }));
        anunciar({ tag: 'suelo-' + Date.now(), txt: i18n.t('La bala ha caído a {d} km del cañón.', { d: miles(R_T * tr.thFin) }) });
        if (grados > 150) ganarRetoOrb('antipodas');
    } else if (tr.tipo === 'escapa') {
        ponerSello(i18n.t('¡ESCAPA!'), i18n.t('energía positiva: no vuelve'));
        anunciar({ tag: 'escapa-' + Date.now(), txt: i18n.t('La bala se escapa: no volverá.') });
        ganarRetoOrb('escapa');
    }
}
function setEstado(e) {
    S.estado = e;
    const nw = S.modo === 'newton';
    const txt = e === 'marcha' ? 'Pausa' : e === 'fin' ? (nw ? 'Otra vez' : 'Repetir') : e === 'listo' && nw ? 'Disparar' : 'Seguir';
    document.querySelectorAll('[data-accion="play"]').forEach(b => {
        b.querySelector('.ico-l').textContent = e === 'marcha' ? '❚❚' : '▶';
        b.querySelector('.txt-l').textContent = ' ' + i18n.t(txt);
        b.setAttribute('aria-label', i18n.t(txt));
        b.classList.toggle('active', e === 'marcha');
    });
    mostrarInstante();
}
function playPausa() {
    manosOrb();
    if (S.estado === 'marcha') { setEstado('pausa'); return; }
    if (S.estado === 'fin') { disparar(); return; }
    setEstado('marcha');
}
function disparar() {
    manosOrb();
    S.t = 0; S.sello = null; S.anilloHasta = -1e9;
    if (S.modo === 'sistema') S.s.t0 = 0;
    setEstado('marcha');
    if (S.modo === 'newton') anunciar({ tag: 'fuego-' + Date.now(), txt: i18n.t('¡Fuego! La bala sale a {v} km/s.', { v: fx(S.n.v0, 2) }) });
}
function reiniciar() {
    manosOrb();
    S.t = 0; S.sello = null; S.anilloHasta = -1e9;
    if (S.modo === 'sistema') S.s.t0 = 0;
    setEstado(S.modo === 'newton' ? 'listo' : 'marcha');
}
// Ir a un instante (paso a paso, deslizador, arrastrar sobre una gráfica)
function irA(t) {
    manosOrb();
    const antes = S.t;
    S.t = Math.max(0, Math.min(t, tFin()));
    if (S.t >= tFin() - 1e-9) { setEstado('fin'); if (antes < S.t) alTerminar(); return; }
    if (S.t > antes) eventos(antes, S.t);
    setEstado('pausa');
}
function paso(d) {
    irA(S.t + d * MODO[S.modo].paso);
    anunciar({ tag: 'paso-' + Date.now(), txt: 't = ' + MODO[S.modo].fmt(S.t) });
}

// ═════════ LEER LOS MANDOS Y CALCULAR ═════════
function recalcular() {
    S.n.tr = trayectoria(S.n.v0);
    S.k.orb = orbitaKepler(S.k.a, S.k.e);
    S.d.sis = sistemaDoble(S.d.m1, S.d.m2, S.d.sep);
}

// ═════════ ENLACE PARA CLASE ═════════
const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function urlClase() {
    const p = new URLSearchParams(), num = (v) => String(+(+v).toFixed(3));
    p.set('modo', S.modo);
    if (S.modo === 'newton') { p.set('velocidad', num(S.n.v0)); if (!S.n.estela) p.set('estela', '0'); }
    if (S.modo === 'kepler') { p.set('ley', String(S.k.ley)); p.set('a', num(S.k.a)); p.set('e', num(S.k.e)); if (!S.k.tierra) p.set('tierra', '0'); }
    if (S.modo === 'sistema') { p.set('planeta', sinTildes(PLANETAS[S.s.sel][0])); if (S.s.zoom !== 1) p.set('zoom', String(S.s.zoom)); }
    if (S.modo === 'dobles') { p.set('m1', num(S.d.m1)); p.set('m2', num(S.d.m2)); p.set('separacion', num(S.d.sep)); if (!S.d.flechas) p.set('flechas', '0'); }
    if (S.ritmo !== MODO[S.modo].ritmo) p.set('ritmo', String(S.ritmo));
    if (S.t > 0) { p.set('t', S.modo === 'newton' ? num(S.t / 60) : num(S.t)); if (S.estado !== 'marcha') p.set('pausa', '1'); }
    return 'https://simulaciencia.es/simulaciones/orbitas/?' + p.toString();
}
function notaEnlace() {
    const partes = [];
    if (S.modo === 'newton') partes.push(i18n.t('abrirá la bala de Newton disparada a {v} km/s', { v: fx(S.n.v0, 2) }));
    else if (S.modo === 'kepler') partes.push(i18n.t('abrirá la {l} ley de Kepler con a = {a} ua y e = {e}', { l: i18n.t(['', '1.ª', '2.ª', '3.ª'][S.k.ley]), a: fx(S.k.a, 2), e: fx(S.k.e, 2) }));
    else if (S.modo === 'sistema') partes.push(i18n.t('abrirá el Sistema Solar con {p} elegido', { p: i18n.t(PLANETAS[S.s.sel][0]) }));
    else partes.push(i18n.t('abrirá las estrellas dobles con {a} y {b} M☉', { a: fx(S.d.m1, 1), b: fx(S.d.m2, 1) }));
    if (S.ritmo !== MODO[S.modo].ritmo) partes.push(i18n.t('a ritmo {r}', { r: RITMO_TXT[S.ritmo] || String(S.ritmo) }));
    if (S.t > 0) partes.push(i18n.t(S.estado !== 'marcha' ? 'en pausa en t = {t}' : 'desde t = {t}', { t: MODO[S.modo].fmt(S.t) }));
    return i18n.t('Pégalo en el aula virtual o en la ficha: {p}.', { p: partes.join(', ') });
}
function abrirEnlace() {
    const url = urlClase();
    $('enlace-url').value = url;
    $('enlace-nota').textContent = notaEnlace();
    const marcarCopiado = (ok) => { $('enlace-titulo').textContent = ok ? '✓ ' + i18n.t('Enlace copiado: abre la simulación tal como está ahora') : i18n.t('Enlace para clase: abre la simulación tal como está ahora'); };
    marcarCopiado(false);
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(() => marcarCopiado(true), () => marcarCopiado(false)); } catch (e) { /* nada */ }
    anunciar({ tag: 'enlace-' + Date.now(), txt: i18n.t('Enlace para clase preparado.') });
}

// ═════════ BUCLE ═════════
function setup() {
    if (document.fonts) { document.fonts.load('600 16px Fredoka'); document.fonts.load('700 16px Fredoka'); }
    recalcular();
    calcularEscena();
    const cv = createCanvas(CV_W, CV_H);
    cv.parent('canvas-container');
    // redimensionar vacía el lienzo: el siguiente fotograma se dibuja siempre
    const redimensionar = window.resizeCanvas;
    window.resizeCanvas = function () { ORB.firma = ''; return redimensionar.apply(this, arguments); };
    cv.elt.setAttribute('role', 'img');
    cv.elt.setAttribute('tabindex', '0');
    cv.elt.setAttribute('aria-label', i18n.t('Escena: el cielo con la Tierra y la bala de Newton, el Sol con un planeta en su elipse, los ocho planetas o dos estrellas que giran juntas, con flechas de velocidad y de fuerza; a la derecha, el panel de estado y dos gráficas. Los cambios importantes se leen en voz alta.'));
    frameRate(60);
    iniciarSelectorTema();
    poblarMandos();
    iniciarEventos(cv.elt);
    cambiarModo('newton', true);
    fitCanvas();
    aplicarUrl();
    if (window.ResizeObserver) new ResizeObserver(() => { colocarSello(); colocarMarcasV(); }).observe($('escena'));
    window.addEventListener('resize', colocarSello);
    // Con la pestaña oculta o la escena fuera de la vista no se dibuja; al volver, deltaTime (acotado a 50 ms en avanzar) no dispara la animación
    document.addEventListener('visibilitychange', vigilarVistaOrb);
    if (window.IntersectionObserver) new IntersectionObserver((es) => { ORB.enVista = es[es.length - 1].isIntersecting; vigilarVistaOrb(); }).observe($('escena'));
    setTimeout(() => { colocarSello(); ajustarAltoMandos(); colocarMarcasV(); }, 60);
}
function vigilarVistaOrb() {
    const quieto = document.hidden || !ORB.enVista;
    if (quieto && !ORB.parado) { ORB.parado = true; noLoop(); }
    else if (!quieto && ORB.parado) { ORB.parado = false; loop(); }
}
// En pausa y sin sellos ni anillos animándose, un fotograma idéntico al anterior no se vuelve a dibujar
function firmaEstadoOrb() {
    return [S.modo, S.estado, S.t, S.ritmo, S.zoom, S.vista.vectores, S.vista.rotulos, S.vista.sellos, S.sello ? S.sello.t : '', S.tSello,
        S.n.v0, S.n.estela, S.k.a, S.k.e, S.k.ley, S.k.tierra, S.s.sel, S.s.zoom, S.d.m1, S.d.m2, S.d.sep, S.d.flechas,
        CV_W, CV_H, LAY.movil, LAY.mandos.y, LAY.mandos.h, LAY.graf.y, LAY.graf.h, pixelDensity(), ORB.claseTema, fuentesOrb(), i18n.lang].join('|');
}
function animandoOrb() { const ms = millis(); return ms < S.anilloHasta || (S.sello && ms - S.tSello < 4700) || ms - S.tagT0 < 500; }
function draw() {
    const clase = document.body.className;
    if (clase !== ORB.claseTema) { ORB.claseTema = clase; actualizarTema(TEMA_PROPIO); }
    vigilarRendimiento();
    avanzar();
    if (S.estado !== 'marcha' && !animandoOrb()) {
        const f = firmaEstadoOrb();
        if (f === ORB.firma) return;
        ORB.firma = f;
    } else ORB.firma = '';
    if (!capaFondoOrb()) { clear(); pintarFondoOrb(); }
    if (!(S.zoom && !LAY.movil)) dibujarMundo();       // con la gráfica ampliada sobre el cielo (escritorio), el mundo queda tapado
    if (!LAY.movil) forma(`M0 ${LAY.mandos.y}H${LAY.mandos.w}`, { s: THEME.cardEdge, sw: 1.5 });
    dibujarPanel();
    dibujarGraficas();
    if (frameCount % 4 === 0) mostrarInstante();
}

// ═════════ INTERFAZ ═════════
function marcar(sel, activo, attr = 'aria-checked') {
    document.querySelectorAll(sel).forEach(b => { const on = activo(b); b.classList.toggle('active', on); if (b.hasAttribute(attr)) b.setAttribute(attr, String(on)); });
}
function mostrarInstante() {
    // solo se toca el DOM cuando el valor cambia
    const txt = MODO[S.modo].fmt(S.t);
    if (!ORB.elInst) { ORB.elInst = $('val-instante'); ORB.elSlInst = $('slider-instante'); }
    if (txt !== ORB.instTxt) { ORB.instTxt = txt; ORB.elInst.textContent = txt; }
    const sl = ORB.elSlInst, v = String(Math.round(S.t / MODO[S.modo].paso));
    if (document.activeElement !== sl && sl.value !== v) sl.value = v;
}
function actualizarInsignias() {
    const v = S.n.v0;
    $('val-v').textContent = i18n.t('{v} km/s', { v: fx(v, 2) }) + (LAY && LAY.movil ? '' : ' · ' + i18n.t('{n} km/h', { n: miles(v * 3600) }));
    $('val-a').textContent = fx(S.k.a, 2) + ' ' + UA;
    $('val-e').textContent = fx(S.k.e, 2);
    $('val-m1').textContent = i18n.t('{m} M☉', { m: fx(S.d.m1, 1) });
    $('val-m2').textContent = i18n.t('{m} M☉', { m: fx(S.d.m2, 1) });
    $('val-d').textContent = fx(S.d.sep, 1) + ' ' + UA;
    $('val-zoom').textContent = S.s.zoom + ':1';
    document.querySelectorAll('#mandos input[type=range]').forEach(pintarRelleno);
}
function actualizarUI() {
    const b = document.body.classList;
    ['newton', 'sistema', 'kepler', 'dobles'].forEach(k => b.toggle('modo-' + k, k === S.modo));
    marcar('[data-modo]', x => x.dataset.modo === S.modo, 'aria-selected');
    marcar('[data-ritmo]', x => +x.dataset.ritmo === S.ritmo);
    marcar('[data-ejn]', x => x.dataset.ejn === S.n.ej);
    marcar('[data-ley]', x => +x.dataset.ley === S.k.ley);
    marcar('[data-ejd]', x => x.dataset.ejd === S.d.ej);
    marcar('[data-planeta]', x => +x.dataset.planeta === S.s.sel);
    $('sw-estela').setAttribute('aria-checked', String(S.n.estela));
    $('sw-tierra').setAttribute('aria-checked', String(S.k.tierra));
    $('sw-flechas-d').setAttribute('aria-checked', String(S.d.flechas));
    $('sl-v').value = S.n.v0; $('sl-a').value = S.k.a; $('sl-e').value = S.k.e;
    $('sl-m1').value = S.d.m1; $('sl-m2').value = S.d.m2; $('sl-d').value = S.d.sep;
    $('sel-kepler').value = S.k.ej || '';
    $('zoom-menos').disabled = S.s.zoom <= 1; $('zoom-mas').disabled = S.s.zoom >= 8;
    document.querySelectorAll('[data-accion="atras"]').forEach(x => { x.title = i18n.t('Retroceder {p} (tecla «,»)', { p: i18n.t(MODO[S.modo].pasoTxt) }); });
    document.querySelectorAll('[data-accion="adelante"]').forEach(x => { x.title = i18n.t('Avanzar {p} (tecla «.»)', { p: i18n.t(MODO[S.modo].pasoTxt) }); });
    actualizarInsignias();
    escribirFrase();
    nombresZoom();
}
function escribirFrase() {
    let f1 = '', f2 = '';
    const lento = S.ritmo < 1 ? i18n.t('Cámara lenta (ritmo {r}): ⏭ o la tecla «.» avanzan {p}.', { r: RITMO_TXT[S.ritmo], p: i18n.t(MODO[S.modo].pasoTxt) }) : '';
    if (S.modo === 'newton') { f1 = i18n.t('Más rápido, cae más lejos… hasta que nunca llega al suelo.'); f2 = lento || i18n.t('Sin aire: solo la gravedad curva el camino.'); }
    else if (S.modo === 'kepler') {
        f1 = i18n.t(['', 'La órbita es una elipse con el Sol en un foco.', 'En tiempos iguales, la línea Sol‑planeta barre la misma área.', 'Cuanto mayor es la órbita, más tarda: T² = a³.'][S.k.ley]);
        f2 = lento || i18n.t(['', 'r₁ + r₂ = 2a en todos los puntos de la elipse.', 'Cámara lenta (ritmo ¼) y ⏭ para avanzar paso a paso.', 'T en años y a en ua, como en el Sistema Solar.'][S.k.ley]);
    } else if (S.modo === 'sistema') { f1 = i18n.t('Cuanto más lejos del Sol, más tarda en dar la vuelta y más despacio va.'); f2 = i18n.t('En todos los planetas T² / a³ = 1 (T en años, a en ua): 3.ª ley de Kepler.'); }
    else { f1 = i18n.t('Las dos estrellas se atraen con la misma fuerza y giran juntas.'); f2 = lento || i18n.t('Alrededor del centro de masas, más cerca de la que tiene más masa.'); }
    const fr = $('frase');
    if (fr.dataset.f1 === f1 && fr.dataset.f2 === f2) return;
    fr.dataset.f1 = f1; fr.dataset.f2 = f2;
    fr.innerHTML = `<strong></strong><em></em>`;
    fr.querySelector('strong').textContent = f1;
    fr.querySelector('em').textContent = f2;
}
function pintarRitmos() {
    const md = MODO[S.modo];
    document.querySelectorAll('.carril.ritmo').forEach(c => {
        c.innerHTML = '';
        md.ritmos.forEach(r => {
            const b = document.createElement('button');
            b.type = 'button'; b.className = 'carril-btn'; b.dataset.ritmo = String(r);
            b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(r === S.ritmo));
            b.textContent = RITMO_TXT[r] || String(r);
            b.setAttribute('aria-label', i18n.t('Ritmo {r}', { r: RITMO_TXT[r] || String(r) }));
            c.appendChild(b);
        });
    });
}
function poblarMandos() {
    const sel = $('sel-kepler');
    sel.innerHTML = '';
    const o0 = document.createElement('option'); o0.value = ''; o0.textContent = i18n.t('elige uno'); sel.appendChild(o0);
    Object.entries(EJ_KEPLER).forEach(([k, ej]) => { const o = document.createElement('option'); o.value = k; o.textContent = i18n.t(ej.txt); sel.appendChild(o); });
    const car = document.querySelector('.carril.planetas');
    car.innerHTML = '';
    PLANETAS.forEach(([nom, , , , , , col], i) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'carril-btn'; b.dataset.planeta = String(i);
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false');
        b.innerHTML = `<span class="punto-pl" style="--col:${col}" aria-hidden="true"></span><span class="nom-pl"></span>`;
        b.querySelector('.nom-pl').textContent = i18n.t(nom);
        car.appendChild(b);
    });
}
function cambiarModo(m, forzar) {
    if (m === S.modo && !forzar) return;
    manosOrb();
    S.modo = m;
    S.zoom = null; S.sello = null;
    S.ritmo = MODO[m].ritmo;
    pintarRitmos();
    actualizarUI();
    reiniciar();
    ALTO_MANDOS_M = 0;
    rehacerComposicion();
    colocarSello();
    setTimeout(() => { ajustarAltoMandos(); colocarMarcasV(); }, 0);
}
function rehacerComposicion() {
    calcularEscena();
    if (typeof resizeCanvas === 'function' && document.querySelector('#canvas-container canvas')) resizeCanvas(CV_W, CV_H);
    fitCanvas();
    actualizarInsignias();
}
// Cambios de los mandos
function ponerV(v, ej) {
    manosOrb();
    S.n.v0 = Math.max(V_MIN, Math.min(V_MAX, v)); S.n.ej = ej || '';
    recalcular(); actualizarUI(); reiniciar();
}
function ponerKepler(a, e, ej) {
    manosOrb();
    S.k.a = Math.max(0.35, Math.min(1.3, a)); S.k.e = Math.max(0, Math.min(0.9, e)); S.k.ej = ej || '';
    recalcular(); actualizarUI();
    S.t = 0; S.sello = null; setEstado(S.estado === 'pausa' ? 'pausa' : 'marcha');
    if (S.k.ley === 3 && Math.abs(S.k.orb.T - 0.5) < 0.01 && !S.k.medio) {
        S.k.medio = true; ganarRetoOrb('medio');
        ponerSello(i18n.t('¡MEDIO AÑO!'), i18n.t('a = {a} ua → T = {T} años', { a: fx(S.k.a, 2), T: fx(S.k.orb.T, 2) }));
    }
    if (Math.abs(S.k.orb.T - 0.5) >= 0.01) S.k.medio = false;
}
function ponerDobles(m1, m2, d, ej) {
    manosOrb();
    S.d.m1 = Math.max(0.5, Math.min(5, m1)); S.d.m2 = Math.max(0.5, Math.min(5, m2)); S.d.sep = Math.max(0.8, Math.min(3, d)); S.d.ej = ej || '';
    recalcular(); actualizarUI();
    S.t = 0; S.sello = null; setEstado(S.estado === 'pausa' ? 'pausa' : 'marcha');
}
function elegirPlaneta(i) {
    manosOrb();
    S.s.sel = i; S.s.t0 = S.t; S.sello = null;
    actualizarUI();
    anunciar({ tag: 'pl-' + i + '-' + Date.now(), txt: i18n.t('{p}: a = {a} ua, T = {T} años.', { p: i18n.t(PLANETAS[i][0]), a: fx(PLANETAS[i][2], 2), T: fx(PLANETAS[i][3], 2) }) });
}
function coordsLienzo(e) {
    const cv = document.querySelector('#canvas-container canvas'), r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * CV_W, y: (e.clientY - r.top) / r.height * CV_H };
}
function graficaEn(p) { return S.graf.find(g => g.o && p.x >= g.L - 8 && p.x <= g.Rr + 8 && p.y >= g.Tp && p.y <= g.B); }
function moverInstante(p, g) {
    const o = g.o, xv = o.x0 + (p.x - g.L) / (g.Rr - g.L) * (o.x1 - o.x0);
    irA(Math.max(o.x0, Math.min(o.x1, xv)) * MODO[S.modo].unidadX);
}
function planetaEn(p) {
    if (S.modo !== 'sistema' || S.zoom || p.x > LAY.mundo.w || p.y > LAY.mundo.h) return -1;
    const V = vistaSistema();
    let mejor = -1, dm = 1e9;
    PLANETAS.forEach((P, i) => { const q = posPlaneta(V, i, S.t), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < Math.max(18, P[4] + 10) && d < dm) { dm = d; mejor = i; } });
    return mejor;
}
function iniciarEventos(cv) {
    document.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
    document.querySelectorAll('.carril.ritmo').forEach(c => c.addEventListener('click', (e) => {
        const b = e.target.closest('[data-ritmo]'); if (!b) return;
        manosOrb(); S.ritmo = +b.dataset.ritmo; actualizarUI();
    }));
    document.querySelectorAll('[data-accion]').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.accion;
        if (a === 'play') playPausa(); else if (a === 'atras') paso(-1); else paso(1);
    }));
    $('btn-disparar').addEventListener('click', disparar);
    $('btn-reiniciar').addEventListener('click', reiniciar);
    // Bala de Newton
    $('sl-v').addEventListener('input', (e) => ponerV(+e.target.value));
    document.querySelectorAll('[data-ejn]').forEach(b => b.addEventListener('click', () => ponerV(EJ_NEWTON[b.dataset.ejn], b.dataset.ejn)));
    $('sw-estela').addEventListener('click', () => { S.n.estela = !S.n.estela; actualizarUI(); });
    // Kepler
    document.querySelectorAll('[data-ley]').forEach(b => b.addEventListener('click', () => {
        S.k.ley = +b.dataset.ley; S.t = 0; S.sello = null;
        if (S.estado !== 'pausa') setEstado('marcha');
        actualizarUI(); ponerKepler(S.k.a, S.k.e, S.k.ej);
    }));
    $('sl-a').addEventListener('input', (e) => { S.k.tocado = true; ponerKepler(+e.target.value, S.k.e); });
    $('sl-e').addEventListener('input', (e) => { S.k.tocado = true; ponerKepler(S.k.a, +e.target.value); });
    $('sel-kepler').addEventListener('change', (e) => { const ej = EJ_KEPLER[e.target.value]; if (ej) { S.k.tocado = true; ponerKepler(ej.a, ej.e, e.target.value); } });
    $('sw-tierra').addEventListener('click', () => { S.k.tierra = !S.k.tierra; actualizarUI(); });
    // Sistema Solar
    document.querySelector('.carril.planetas').addEventListener('click', (e) => { const b = e.target.closest('[data-planeta]'); if (b) elegirPlaneta(+b.dataset.planeta); });
    $('zoom-menos').addEventListener('click', () => { S.s.zoom = Math.max(1, S.s.zoom / 2); actualizarUI(); });
    $('zoom-mas').addEventListener('click', () => { S.s.zoom = Math.min(8, S.s.zoom * 2); actualizarUI(); });
    // Estrellas dobles
    $('sl-m1').addEventListener('input', (e) => ponerDobles(+e.target.value, S.d.m2, S.d.sep));
    $('sl-m2').addEventListener('input', (e) => ponerDobles(S.d.m1, +e.target.value, S.d.sep));
    $('sl-d').addEventListener('input', (e) => ponerDobles(S.d.m1, S.d.m2, +e.target.value));
    document.querySelectorAll('[data-ejd]').forEach(b => b.addEventListener('click', () => { const [a, c, d] = EJ_DOBLES[b.dataset.ejd]; ponerDobles(a, c, d, b.dataset.ejd); }));
    $('sw-flechas-d').addEventListener('click', () => { S.d.flechas = !S.d.flechas; actualizarUI(); });
    // ⚙ vista
    [['check-vectores', 'vectores'], ['check-rotulos', 'rotulos'], ['check-sellos', 'sellos']].forEach(([id, k]) => $(id).addEventListener('change', (e) => { S.vista[k] = e.target.checked; if (k === 'sellos' && !e.target.checked) S.sello = null; }));
    $('btn-pantalla').addEventListener('click', () => {
        try {
            if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
            else if (document.fullscreenElement) document.exitFullscreen();
        } catch (err) { /* nada */ }
    });
    // instante
    const sl = $('slider-instante');
    sl.addEventListener('input', () => irA(+sl.value * MODO[S.modo].paso));
    $('btn-menos').addEventListener('click', () => { const p = MODO[S.modo].pasoI; irA(Math.ceil(S.t / p - 1e-6) * p - p); });
    $('btn-mas').addEventListener('click', () => { const p = MODO[S.modo].pasoI; irA(Math.floor(S.t / p + 1e-6) * p + p); });
    // la línea del instante se arrastra sobre las gráficas; en el Sistema Solar, se toca un planeta
    cv.style.touchAction = 'pan-y';
    cv.addEventListener('pointerdown', (e) => {
        const p = coordsLienzo(e), pl = planetaEn(p);
        if (pl >= 0) { elegirPlaneta(pl); return; }
        const g = graficaEn(p);
        if (!g) return;
        if (S.modo === 'newton' && S.estado === 'listo') S.estado = 'pausa';
        S.arrastre = g; moverInstante(p, g);
        cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    });
    cv.addEventListener('pointermove', (e) => {
        const p = coordsLienzo(e);
        if (S.arrastre) { moverInstante(p, S.arrastre); return; }
        cv.style.cursor = graficaEn(p) ? 'ew-resize' : planetaEn(p) >= 0 ? 'pointer' : 'default';
    });
    const soltarP = () => { S.arrastre = false; };
    cv.addEventListener('pointerup', soltarP); cv.addEventListener('pointercancel', soltarP);
    // gráficas ampliables
    ['g1', 'g2'].forEach(k => $('zoom-' + k).addEventListener('click', () => ampliar(k)));
    $('zoom-cerrar').addEventListener('click', () => { if (S.zoom) ampliar(S.zoom); });
    // paneles
    iniciarPopover('btn-ayuda', 'panel-ayuda');
    iniciarPopover('btn-enlace', 'panel-enlace');
    $('btn-enlace').addEventListener('click', () => { if (!$('panel-enlace').hidden) abrirEnlace(); });
    $('btn-copiar-enlace').addEventListener('click', () => { $('enlace-url').select(); try { navigator.clipboard.writeText($('enlace-url').value); } catch (e) { /* nada */ } $('enlace-titulo').textContent = '✓ ' + i18n.t('Enlace copiado: abre la simulación tal como está ahora'); });
    document.querySelectorAll('[data-reenvia]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); $(b.dataset.reenvia).click(); }));
    // teclado: espacio (seguir o pausar), «,» y «.» (paso a paso), Intro (disparar), R (reiniciar), Esc (gráfica ampliada)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && S.zoom && !document.querySelector('.panel-flotante:not([hidden]), .panel-retos:not([hidden])')) { ampliar(S.zoom); return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target.closest('input:not([type=range]), select, textarea')) return;
        if (e.key === ',') { e.preventDefault(); paso(-1); return; }
        if (e.key === '.') { e.preventDefault(); paso(1); return; }
        if (e.key === 'r' || e.key === 'R') { reiniciar(); return; }      // R vale con el foco en un botón o un deslizador
        if (e.target.closest('button, summary, a, input')) return;       // en ellos, Espacio e Intro hacen lo suyo
        if (e.key === ' ') { e.preventDefault(); playPausa(); }
        else if (e.key === 'Enter' && S.modo === 'newton') { e.preventDefault(); disparar(); }
    });
    // en los carriles, las flechas pasan a la opción vecina
    document.querySelectorAll('.carril[role="radiogroup"], .carril[role="tablist"]').forEach(grupo => {
        grupo.addEventListener('keydown', (e) => {
            const pasoK = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!pasoK) return;
            const bs = [...grupo.querySelectorAll('.carril-btn')].filter(x => x.offsetParent), i = bs.indexOf(document.activeElement);
            if (i < 0) return;
            e.preventDefault(); const b = bs[(i + pasoK + bs.length) % bs.length]; b.focus(); b.click();
        });
    });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { fitCanvas(); colocarSello(); }); document.querySelectorAll('.barra-sup, .barra-sus').forEach(n => ro.observe(n)); }
    document.addEventListener('fullscreenchange', () => { $('btn-pantalla').setAttribute('aria-pressed', String(!!document.fullscreenElement)); setTimeout(() => { fitCanvas(); colocarSello(); colocarMarcasV(); }, 100); });
    document.querySelectorAll('.theme-opt').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('sim-orbitas-tema', b.dataset.theme); } catch (e) { /* nada */ } }));
    const t = temaActual(), clave = { pizarra: 'dark', dia: 'light', marca: 'marca', contraste: 'contrast' }[t];
    document.querySelectorAll('.theme-opt').forEach(b => b.classList.toggle('active', b.dataset.theme === clave));
}
// Dirección con ajustes: los parámetros de la versión anterior (fichas del alumnado) y los del «Enlace para clase»
function aplicarUrl() {
    const q = new URLSearchParams(location.search);
    const si = (v) => ['1', 'si', 'sí', 'true'].includes(v);
    const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
    let tUrl = null, pausa = false;
    const casilla = (id) => (v) => { const el = $(id); if (el && el.checked !== si(v)) el.click(); };
    ORB.cargando = true;
    aplicarParametrosUrl({
        tema:       (v) => { const k = { simulaciencia: 'marca', marca: 'marca', claro: 'light', oscuro: 'dark', contraste: 'contrast' }[v]; const b = k && document.querySelector(`.theme-opt[data-theme="${k}"]`); if (b) b.click(); },
        modo:       (v) => { const k = { newton: 'newton', planets: 'sistema', planetas: 'sistema', 'sistema-solar': 'sistema', sistema: 'sistema', kepler: 'kepler', binary: 'dobles', binarias: 'dobles', dobles: 'dobles' }[v]; if (k) cambiarModo(k); },
        velocidad:  (v) => { const n = num(v); if (n !== null) ponerV(n, Object.keys(EJ_NEWTON).find(k => Math.abs(EJ_NEWTON[k] - n) < 1e-6)); },
        ejemplo:    (v) => { if (EJ_NEWTON[v] && S.modo === 'newton') ponerV(EJ_NEWTON[v], v); else if (EJ_DOBLES[v]) { const [a, c, d] = EJ_DOBLES[v]; ponerDobles(a, c, d, v); } else if (EJ_KEPLER[v]) ponerKepler(EJ_KEPLER[v].a, EJ_KEPLER[v].e, v); },
        estela:     (v) => { if (S.n.estela !== si(v)) $('sw-estela').click(); },
        ley:        (v) => { const b = document.querySelector(`[data-ley="${parseInt(v, 10)}"]`); if (b) b.click(); },
        a:          (v) => { const n = num(v); if (n !== null) ponerKepler(n, S.k.e); },
        e:          (v) => { const n = num(v); if (n !== null) ponerKepler(S.k.a, n); },
        tierra:     (v) => { if (S.k.tierra !== si(v)) $('sw-tierra').click(); },
        planeta:    (v) => { const i = PLANETAS.findIndex(P => sinTildes(P[0]) === sinTildes(v)); if (i >= 0) elegirPlaneta(i); },
        zoom:       (v) => { const n = num(v); if ([1, 2, 4, 8].includes(n)) { S.s.zoom = n; actualizarUI(); } },
        m1:         (v) => { const n = num(v); if (n !== null) ponerDobles(n, S.d.m2, S.d.sep); },
        m2:         (v) => { const n = num(v); if (n !== null) ponerDobles(S.d.m1, n, S.d.sep); },
        separacion: (v) => { const n = num(v); if (n !== null) ponerDobles(S.d.m1, S.d.m2, n); },
        flechas:    (v) => { if (S.d.flechas !== si(v)) $('sw-flechas-d').click(); },
        vectores:   casilla('check-vectores'),
        rotulos:    casilla('check-rotulos'),
        ritmo:      (v) => { const n = num(v); if (n && MODO[S.modo].ritmos.includes(n)) { S.ritmo = n; actualizarUI(); } },
        t:          (v) => { tUrl = num(v); },
        pausa:      (v) => { pausa = si(v); },
        retos:      (v) => { if (si(v)) abrirRetos(); },
    });
    if (tUrl !== null && tUrl > 0) {
        irA(S.modo === 'newton' ? tUrl * 60 : tUrl);
        S.sello = null;
        if (!pausa && S.estado !== 'fin') setEstado('marcha');
    }
    if (q.has('modo')) { rehacerComposicion(); setTimeout(ajustarAltoMandos, 0); }
    ORB.cargando = false;
    // Lo que deja puesto la dirección (velocidad, t, planeta…) no gana retos hasta que el alumnado toque algo
    ORB.deUrl = ['modo', 'velocidad', 'ejemplo', 'estela', 'ley', 'a', 'e', 'tierra', 'planeta', 'zoom', 'm1', 'm2', 'separacion', 'flechas', 'ritmo', 't', 'pausa'].some(k => q.has(k));
}

// ═════════ SELLO simulaciencia.es ═════════
// En escritorio, en vertical en el margen izquierdo junto a la escena si cabe; si no, abajo.
function colocarSello() {
    const a = document.querySelector('.sc-sello'), esc = $('escena');
    if (!a || !esc) return;
    const panel = a.offsetParent || esc.parentElement;
    const re = esc.getBoundingClientRect(), rp = panel.getBoundingClientRect();
    const libre = re.left - rp.left, alto = a.offsetHeight || 22, largo = a.offsetWidth || 130;
    if (!esMovil() && libre >= alto + 16) {
        a.classList.add('sc-vertical');
        const cx = libre - 10 - alto / 2;
        const cy = re.top - rp.top + re.height * 0.4;
        Object.assign(a.style, { left: (cx - largo / 2) + 'px', top: (cy - alto / 2) + 'px', right: 'auto', bottom: 'auto', transform: 'rotate(-90deg)' });
    } else {
        a.classList.remove('sc-vertical');
        ['left', 'top', 'right', 'bottom', 'transform'].forEach(k => { a.style[k] = ''; });
    }
}
