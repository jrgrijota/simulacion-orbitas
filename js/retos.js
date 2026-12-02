// ★ RETOS de la escena de Órbitas. Lo común está en js/retos-comun.js (crearRetos).
// Aquí solo van los retos; las condiciones que los cumplen están en js/escena.js.
const RETOS_ESCENA = crearRetos({
    clave: 'simulaciencia-orbitas-retos',
    retos: [
        { id: 'orbita', txt: 'En órbita: haz que la bala de Newton dé una vuelta completa a la Tierra sin tocar el suelo.', pista: 'Prueba con más de 6,4 km/s.' },
        { id: 'circular', txt: 'Órbita circular: dispara con la rapidez justa para que la bala vaya siempre a la misma altura (e < 0,02) y da una vuelta.', pista: 'La marca verde «circular» del deslizador.' },
        { id: 'antipodas', txt: 'Al otro lado: que la bala caiga en la cara opuesta de la Tierra (a más de 150° del cañón).' },
        { id: 'escapa', txt: 'Para no volver: haz que la bala escape de la Tierra.', pista: 'Su energía tiene que ser 0 o positiva.' },
        { id: 'areas', txt: 'Áreas iguales: con la 2.ª ley y una órbita muy alargada (e ≥ 0,5), completa los 12 sectores.' },
        { id: 'medio', txt: 'Medio año: encuentra una órbita cuyo periodo sea 0,50 años (con la 3.ª ley).', pista: 'T² = a³: ¿qué semieje da T = 0,5?' },
        { id: 'neptuno', txt: 'Paciencia: mira a Neptuno dar una vuelta entera (165 años terrestres).', pista: 'Elige Neptuno y sube el ritmo a 20.' },
        { id: 'gemelas', txt: 'Gemelas: consigue dos estrellas que recorran el mismo círculo.' },
    ],
});
