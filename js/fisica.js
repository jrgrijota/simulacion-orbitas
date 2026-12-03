// ═══════════════════════════════════════════════════════════════════
//  FÍSICA DE «ÓRBITAS Y GRAVITACIÓN»
//  Todo es analítico (ecuación de Kepler, elíptica e hiperbólica), sin
//  integración numérica: la posición en cualquier instante se calcula
//  directamente. Así el paso a paso (⏮ ⏭), arrastrar el instante en las
//  gráficas y el «Enlace para clase» con t valen en cualquier momento.
//
//  Unidades: Bala de Newton en km, s y km/s (μ de la Tierra); Leyes de
//  Kepler y Sistema Solar en ua y años (T² = a³ con la masa del Sol);
//  Estrellas dobles en ua, años y masas solares (G = 4π² ua³/(M☉·año²)).
// ═══════════════════════════════════════════════════════════════════

// ── Constantes ─────────────────────────────────────────────────────
const MU_T = 398600.4;                 // GM de la Tierra (km³/s²)
const R_T = 6371;                      // radio de la Tierra (km)
const H_MONTE = 2017;                  // montaña imaginaria de Newton (km), la de la versión anterior
const R0 = R_T + H_MONTE;              // distancia del cañón al centro de la Tierra (km)
const V_CIRC = Math.sqrt(MU_T / R0);   // 6,89 km/s: órbita circular a esa altura
const V_ESC = Math.sqrt(2 * MU_T / R0);// 9,75 km/s: escapa
const V_MIN = 0.6, V_MAX = 11.5;       // límites del deslizador (km/s)
const V_SUELO = Math.sqrt(2 * MU_T * R_T / (R0 * (R0 + R_T)));   // 6,41 km/s: por debajo, choca con el suelo
const E_CIRC = 0.02;                   // criterio único de «circular»: excentricidad menor que 0,02
const R_FIN = 60000;                   // si escapa, la animación acaba a 60 000 km del centro
const UA_KM = 1.495978707e8;
const ANIO_S = 365.25 * 86400;
const KMS = UA_KM / ANIO_S;            // 1 ua/año = 4,74 km/s
const V_TIERRA = 2 * Math.PI * KMS;    // 29,8 km/s
const G_SI = 6.674e-11, MSOL = 1.989e30, UA_M = 1.495978707e11;

// ── Ecuación de Kepler ─────────────────────────────────────────────
// Elíptica: E − e·sen E = M (M en [0, 2π))
function keplerE(M, e) {
    let E = e < 0.8 ? M : Math.PI;
    for (let i = 0; i < 50; i++) {
        const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
        E -= d;
        if (Math.abs(d) < 1e-12) break;
    }
    return E;
}
// Hiperbólica: e·senh H − H = M
function keplerH(M, e) {
    let H = Math.asinh(M / e);
    for (let i = 0; i < 60; i++) {
        const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1);
        H -= d;
        if (Math.abs(d) < 1e-12) break;
    }
    return H;
}
const DOS_PI = 2 * Math.PI;
const modulo = (x, m) => ((x % m) + m) % m;
// Anomalía verdadera ν (en [0, 2π)) a partir de la excéntrica E
function nuDeE(E, e) { return modulo(2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), DOS_PI); }
function EdeNu(nu, e) { return modulo(2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(nu / 2), Math.sqrt(1 + e) * Math.cos(nu / 2)), DOS_PI); }

// ═════════ BALA DE NEWTON ═════════
// Disparo horizontal desde la cima (r0 = R0) con rapidez v0. La cima es un ápside:
// el perigeo si v0 ≥ v_circular y el apogeo si no. θ es el ángulo recorrido desde
// la cima, en el sentido del disparo (hacia la derecha, como las agujas del reloj).
function trayectoria(v0) {
    if (Math.abs(v0 * v0 * R0 / MU_T - 2) < 1e-6) v0 += 1e-4;   // justo parabólica: se evita
    const h = R0 * v0, q = R0 * v0 * v0 / MU_T, p = h * h / MU_T;
    const perigeo = v0 >= V_CIRC;
    const e = Math.abs(q - 1), nu0 = perigeo ? 0 : Math.PI;
    const tr = { v0, h, p, e, nu0, ligada: e < 1, energia: v0 * v0 / 2 - MU_T / R0 };
    tr.tipo = e < 1 ? (e < E_CIRC ? 'circular' : 'eliptica') : 'escapa';
    if (tr.ligada) {
        tr.a = p / (1 - e * e);
        tr.rp = tr.a * (1 - e); tr.ra = tr.a * (1 + e);
        tr.n = Math.sqrt(MU_T / Math.pow(tr.a, 3));
        tr.T = DOS_PI / tr.n;
        tr.M0 = perigeo ? 0 : Math.PI;
        if (tr.rp < R_T) {             // choca: ν de impacto entre π y 2π (bajando)
            tr.tipo = 'cae';
            const nuI = DOS_PI - Math.acos(Math.max(-1, Math.min(1, (p / R_T - 1) / e)));
            const EI = EdeNu(nuI, e), MI = EI - e * Math.sin(EI);
            tr.tFin = (MI - Math.PI) / tr.n;
            tr.thFin = nuI - Math.PI;   // ángulo recorrido hasta el suelo
        }
    } else {
        tr.a = p / (1 - e * e);        // negativo
        tr.rp = R0; tr.ra = Infinity;
        tr.n = Math.sqrt(MU_T / Math.pow(-tr.a, 3));
        tr.T = Infinity;
        const nuF = Math.acos(Math.max(-1, Math.min(1, (p / R_FIN - 1) / e)));
        const HF = 2 * Math.atanh(Math.sqrt((e - 1) / (e + 1)) * Math.tan(nuF / 2));
        tr.tFin = (e * Math.sinh(HF) - HF) / tr.n;
    }
    // Estado en el instante t (s): r (km), θ acumulado (rad), componentes de v (km/s)
    tr.at = (t) => {
        let nu, r, th;
        if (tr.ligada) {
            const M = tr.M0 + tr.n * t, vuelta = Math.floor(M / DOS_PI);
            const E = keplerE(M - vuelta * DOS_PI, e);
            nu = nuDeE(E, e); r = tr.a * (1 - e * Math.cos(E));
            th = nu + vuelta * DOS_PI - tr.nu0;
        } else {
            const H = keplerH(tr.n * t, e);
            nu = 2 * Math.atan(Math.sqrt((e + 1) / (e - 1)) * Math.tanh(H / 2));
            r = tr.a * (1 - e * Math.cosh(H));
            th = nu;
        }
        const vr = MU_T / h * e * Math.sin(nu), vt = MU_T / h * (1 + e * Math.cos(nu));
        return { r, th, vr, vt, v: Math.hypot(vr, vt), alt: r - R_T, g: MU_T / (r * r) * 1000, ec: (vr * vr + vt * vt) / 2, ep: -MU_T / r };
    };
    return tr;
}
// Vueltas completas que lleva la bala en el instante t
function vueltasDe(tr, t) { return tr.ligada && tr.tipo !== 'cae' ? Math.max(0, Math.floor((tr.at(t).th + 1e-9) / DOS_PI)) : 0; }

// ═════════ LEYES DE KEPLER (ua, años; el Sol en el foco) ═════════
function orbitaKepler(a, e) {
    const T = Math.pow(a, 1.5), b = a * Math.sqrt(1 - e * e);
    const o = { a, e, b, T, rp: a * (1 - e), ra: a * (1 + e), area: Math.PI * a * b };
    // El planeta sale del perihelio (a la derecha del Sol) y gira en sentido antihorario
    o.at = (t) => {
        const M = DOS_PI * t / T, vuelta = Math.floor(M / DOS_PI);
        const E = keplerE(M - vuelta * DOS_PI, e), nu = nuDeE(E, e), r = a * (1 - e * Math.cos(E));
        return { nu, r, x: r * Math.cos(nu), y: r * Math.sin(nu), v: V_TIERRA * Math.sqrt(Math.max(0, 2 / r - 1 / a)), vuelta };
    };
    return o;
}

// ═════════ SISTEMA SOLAR (datos reales; órbitas dibujadas como círculos) ═════════
// [nombre, dibujo, a (ua), T (años), radio dibujado, ángulo inicial (°), color]
const PLANETAS = [
    ['Mercurio', 'mercurio', 0.387, 0.241, 4.5, 200, '#b9b2a8'],
    ['Venus', 'venus', 0.723, 0.615, 6.5, 40, '#e8cd8e'],
    ['Tierra', 'tierra', 1.000, 1.000, 7, 300, '#4b9be0'],
    ['Marte', 'marte', 1.524, 1.881, 6, 128, '#d0603a'],
    ['Júpiter', 'jupiter', 5.203, 11.86, 16, 22, '#d8b48a'],
    ['Saturno', 'saturno', 9.537, 29.46, 12.5, 232, '#e3cc8e'],
    ['Urano', 'urano', 19.19, 84.01, 10, 330, '#9fe0ea'],
    ['Neptuno', 'neptuno', 30.07, 164.8, 10, 152, '#3f6fe0'],
];
const angPlaneta = (i, t) => PLANETAS[i][5] * Math.PI / 180 + DOS_PI * t / PLANETAS[i][3];
const vMediaPlaneta = (i) => DOS_PI * PLANETAS[i][2] * UA_KM / (PLANETAS[i][3] * ANIO_S);

// ═════════ ESTRELLAS DOBLES (circulares, alrededor del centro de masas) ═════════
function sistemaDoble(m1, m2, d) {
    const M = m1 + m2, T = Math.sqrt(d * d * d / M), r1 = d * m2 / M, r2 = d * m1 / M;
    const v1 = DOS_PI * r1 / T * KMS, v2 = DOS_PI * r2 / T * KMS;
    const dm = d * UA_M, k1 = m1 * MSOL, k2 = m2 * MSOL;
    const F = G_SI * k1 * k2 / (dm * dm);                       // N
    const ep = -G_SI * k1 * k2 / dm;                            // J
    const ec = 0.5 * k1 * Math.pow(v1 * 1000, 2) + 0.5 * k2 * Math.pow(v2 * 1000, 2);
    return { m1, m2, d, M, T, r1, r2, v1, v2, F, ep, ec, a1: F / k1, a2: F / k2,
        ang: (t) => 35 * Math.PI / 180 + DOS_PI * t / T };
}

// ── Escalas «bonitas» para los ejes ────────────────────────────────
function pasoBonito(rango, n = 4) {
    // el más cercano (en escala logarítmica) de 1, 2, 2,5, 5 y 10 por una potencia de 10
    const bruto = rango / n, p = Math.pow(10, Math.floor(Math.log10(bruto))), f = bruto / p;
    let mejor = 1, dm = 1e9;
    [1, 2, 2.5, 5, 10].forEach(c => { const d = Math.abs(Math.log(c / f)); if (d < dm) { dm = d; mejor = c; } });
    return mejor * p;
}
function techo(v, paso) { return Math.ceil(v / paso - 1e-9) * paso; }
