/* Efectos de sonido con Web Audio API y lectura en voz alta con la voz del sistema. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  /* ---------- Efectos ---------- */
  let contexto = null;
  let habilitado = true;

  // [frecuencia, inicio, duración, onda, volumen]
  const EFECTOS = {
    tic: [[1100, 0, 0.05, 'square', 0.05]],
    tiempo: [[330, 0, 0.22, 'triangle', 0.22], [247, 0.24, 0.45, 'triangle', 0.22]],
    acierto: [[523, 0, 0.14, 'triangle', 0.2], [659, 0.11, 0.14, 'triangle', 0.2], [784, 0.22, 0.14, 'triangle', 0.2], [1047, 0.33, 0.4, 'triangle', 0.2]],
    error: [[262, 0, 0.2, 'sine', 0.24], [196, 0.18, 0.4, 'sine', 0.24]],
    robo: [[587, 0, 0.1, 'triangle', 0.2], [880, 0.13, 0.1, 'triangle', 0.2], [587, 0.26, 0.1, 'triangle', 0.2], [880, 0.39, 0.22, 'triangle', 0.2]]
  };

  function sonar(nombre) {
    if (!habilitado) return;
    try {
      const Clase = window.AudioContext || window.webkitAudioContext;
      if (!Clase) return;
      contexto = contexto || new Clase();
      if (contexto.state === 'suspended') contexto.resume().catch(() => {});
      const ahora = contexto.currentTime + 0.01;
      EFECTOS[nombre].forEach(([frecuencia, inicio, duracion, onda, volumen]) => {
        const oscilador = contexto.createOscillator();
        const ganancia = contexto.createGain();
        const t = ahora + inicio;
        oscilador.type = onda;
        oscilador.frequency.value = frecuencia;
        ganancia.gain.setValueAtTime(0.0001, t);
        ganancia.gain.exponentialRampToValueAtTime(volumen, t + 0.012);
        ganancia.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
        oscilador.connect(ganancia).connect(contexto.destination);
        oscilador.start(t);
        oscilador.stop(t + duracion + 0.02);
      });
    } catch (e) { /* el juego sigue aunque no haya audio */ }
  }

  DT.sonidos = { sonar, configurar(activo) { habilitado = activo; } };

  /* ---------- Texto a voz ---------- */
  const sintesis = window.speechSynthesis;
  const PRIORIDAD = ['es-ar', 'es-es', 'es-mx', 'es-419', 'es-us', 'es-uy', 'es-cl', 'es-co'];
  let turno = 0;
  let enCurso = []; // referencia viva: algunos navegadores descartan frases sin referencia

  const idioma = (voz) => String(voz.lang || '').toLowerCase().replace('_', '-');
  const esEspanol = (voz) => /^es(-|$)/.test(idioma(voz));
  function peso(voz) {
    const i = PRIORIDAD.indexOf(idioma(voz));
    return i === -1 ? PRIORIDAD.length : i;
  }

  function voces() {
    if (!sintesis) return { espanol: [], otras: [] };
    const todas = Array.from(sintesis.getVoices() || []);
    return {
      espanol: todas.filter(esEspanol).sort((a, b) => peso(a) - peso(b) || a.name.localeCompare(b.name)),
      otras: todas.filter((v) => !esEspanol(v)).sort((a, b) => idioma(a).localeCompare(idioma(b)) || a.name.localeCompare(b.name))
    };
  }

  function detener() {
    turno += 1;
    enCurso = [];
    if (sintesis) sintesis.cancel();
  }

  /* Lee una lista de frases cortas: dividir evita que algunos navegadores corten textos largos. */
  function leer(frases, ajustes) {
    if (!sintesis) return;
    detener();
    const mio = turno;
    // Chrome puede ignorar un speak() inmediato después de cancel().
    setTimeout(() => {
      if (mio !== turno) return;
      const { espanol, otras } = voces();
      const voz = espanol.concat(otras).find((v) => v.voiceURI === ajustes.voz) || espanol[0] || null;
      enCurso = frases.filter(Boolean).map((frase) => {
        const u = new SpeechSynthesisUtterance(frase);
        if (voz) u.voice = voz;
        u.lang = voz ? voz.lang : 'es';
        u.rate = ajustes.velocidad;
        return u;
      });
      enCurso.forEach((u) => sintesis.speak(u));
    }, 80);
  }

  DT.tts = {
    disponible: Boolean(sintesis && window.SpeechSynthesisUtterance),
    voces,
    leer,
    detener,
    alCambiarVoces(fn) {
      if (sintesis && sintesis.addEventListener) sintesis.addEventListener('voiceschanged', fn);
    }
  };
})(window.DT);
