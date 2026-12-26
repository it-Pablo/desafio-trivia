/* Modelo de datos: valores por defecto, validación y reglas de puntaje. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const PALETA = ['#6B6BD6', '#EC407A', '#FFC107', '#00AEEF', '#2ECC71', '#FF7043', '#AB47BC', '#26A69A'];
  const EQUIPOS = [
    ['Equipo Rojo', '#E53935'],
    ['Equipo Azul', '#1E88E5'],
    ['Equipo Verde', '#43A047'],
    ['Equipo Amarillo', '#FDD835'],
    ['Equipo Violeta', '#8E5BD0'],
    ['Equipo Naranja', '#FB8C00']
  ];
  const LETRAS = ['A', 'B', 'C', 'D'];
  const MAX_CATEGORIAS = 8;
  const MAX_NIVELES = 8;

  let contador = 0;
  function nuevoId(prefijo) {
    contador += 1;
    return prefijo + Date.now().toString(36) + contador.toString(36);
  }

  function normalizar(texto) {
    return String(texto == null ? '' : texto).trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
  }

  function configInicial() {
    return {
      version: 1,
      titulo: 'Desafío Trivia',
      cantidadEquipos: 2,
      equipos: EQUIPOS.map(([nombre, color]) => ({ nombre, color })),
      tiempo: { activo: true, segundos: 30 },
      robo: true,
      sonidos: true,
      tts: { activo: false, voz: '', velocidad: 1 },
      categorias: [1, 2, 3, 4].map((n, i) => ({ id: nuevoId('c'), nombre: 'Categoría ' + n, color: PALETA[i] })),
      niveles: [100, 200, 300, 400].map((valor) => ({ id: nuevoId('n'), valor })),
      preguntas: {}
    };
  }

  function preguntaVacia() {
    return { enunciado: '', opciones: ['', '', '', ''], correcta: null, explicacion: '' };
  }

  function clave(categoriaId, nivelId) {
    return categoriaId + '|' + nivelId;
  }

  /* Primer color de la paleta que todavía no usa ninguna categoría. */
  function colorLibre(categorias) {
    const usados = categorias.map((c) => c.color.toLowerCase());
    return PALETA.find((c) => !usados.includes(c.toLowerCase())) || PALETA[categorias.length % PALETA.length];
  }

  /*
   * Revisa una pregunta y devuelve la versión lista para jugar.
   * Las opciones C y D vacías se descartan y el índice de la correcta se ajusta.
   */
  function evaluar(pregunta) {
    const q = pregunta || preguntaVacia();
    const textos = q.opciones.map((o) => String(o || '').trim());
    const enunciado = String(q.enunciado || '').trim();
    const errores = [];

    if (!enunciado) errores.push('falta el enunciado');
    if (!textos[0] || !textos[1]) errores.push('faltan las opciones A y B');

    const llenas = textos.map((texto, i) => ({ texto, i })).filter((o) => o.texto);
    if (new Set(llenas.map((o) => normalizar(o.texto))).size !== llenas.length) {
      errores.push('hay opciones repetidas');
    }
    const correcta = llenas.findIndex((o) => o.i === q.correcta);
    if (correcta === -1) errores.push('falta marcar la respuesta correcta');

    return {
      ok: errores.length === 0,
      vacia: !enunciado && llenas.length === 0,
      errores,
      enunciado,
      opciones: llenas.map((o) => o.texto),
      correcta,
      explicacion: String(q.explicacion || '').trim()
    };
  }

  function puntajeRobo(puntaje) {
    return Math.round(puntaje / 2);
  }

  /* El robo necesita al menos dos opciones en pie después del primer error. */
  function admiteRobo(modoRobo, cantidadOpciones) {
    return Boolean(modoRobo) && cantidadOpciones >= 3;
  }

  function ordenarNiveles(config) {
    config.niveles.sort((a, b) => a.valor - b.valor);
  }

  function resumen(config) {
    let completas = 0;
    let conDatos = 0;
    config.categorias.forEach((c) => config.niveles.forEach((n) => {
      const e = evaluar(config.preguntas[clave(c.id, n.id)]);
      if (e.ok) completas += 1;
      if (!e.vacia) conDatos += 1;
    }));
    return { completas, conDatos, total: config.categorias.length * config.niveles.length };
  }

  /* Quita preguntas que quedaron sin categoría o sin nivel. */
  function podar(config) {
    const validas = new Set();
    config.categorias.forEach((c) => config.niveles.forEach((n) => validas.add(clave(c.id, n.id))));
    Object.keys(config.preguntas).forEach((k) => { if (!validas.has(k)) delete config.preguntas[k]; });
  }

  function textoSobre(hex) {
    const canal = (i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    };
    const l = 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
    return l > 0.179 ? '#000' : '#fff';
  }

  Object.assign(DT, {
    PALETA, LETRAS, MAX_CATEGORIAS, MAX_NIVELES,
    nuevoId, normalizar, configInicial, preguntaVacia, clave, colorLibre, evaluar,
    puntajeRobo, admiteRobo, ordenarNiveles, resumen, podar, textoSobre
  });
})(window.DT);
