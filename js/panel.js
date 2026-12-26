/* Panel de configuración: ajustes de la partida, equipos, tablero y CSV. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const { h, boton, interruptor } = DT;
  const raiz = document.getElementById('panel');
  const RAPIDOS = [15, 20, 30, 45, 60];
  let selectorVoz = null;
  let avisoVoz = null;

  const cfg = () => DT.app.config;
  const guardar = () => DT.app.guardar();

  function render() {
    const y = window.scrollY;
    raiz.replaceChildren(
      h('header', { class: 'cabecera' },
        h('img', { src: 'assets/logo-compacto.svg', alt: 'Desafío Trivia', class: 'cabecera-logo' }),
        h('span', { class: 'cabecera-nota' }, 'Los cambios se guardan solos en este navegador'),
        boton('Reiniciar / Limpiar datos', reiniciar, { clase: 'btn-discreto' }),
        boton('Jugar', jugar, { clase: 'btn-jugar', icono: 'jugar' })),
      h('div', { class: 'panel-cuerpo' },
        h('div', { class: 'ajustes' }, seccionPartida(), seccionEquipos(), seccionTiempo(), seccionVoz()),
        seccionTablero()));
    window.scrollTo(0, y);
  }

  function seccion(titulo, ...hijos) {
    return h('section', { class: 'seccion' }, h('h2', null, titulo), hijos);
  }

  /* ---------- Ajustes ---------- */
  function seccionPartida() {
    return seccion('Partida',
      h('label', { class: 'campo' }, 'Título del juego',
        h('input', { type: 'text', id: 'titulo', maxlength: 80, value: cfg().titulo, placeholder: 'Desafío Trivia',
          oninput: (e) => { cfg().titulo = e.target.value; guardar(); } })),
      interruptor('Permitir robo de puntos cuando un equipo responde mal', cfg().robo, (v) => { cfg().robo = v; guardar(); render(); },
        'Solo para preguntas de 3 o 4 opciones, no para las de 2 (como Verdadero/Falso). El equipo que roba la respuesta suma la mitad de los puntos.'),
      interruptor('Efectos de sonido', cfg().sonidos, (v) => { cfg().sonidos = v; guardar(); if (v) DT.sonidos.sonar('acierto'); }));
  }

  function seccionEquipos() {
    const n = cfg().cantidadEquipos;
    return seccion('Equipos',
      h('div', { class: 'segmentos', role: 'group', 'aria-label': 'Cantidad de equipos' }, [2, 3, 4, 5, 6].map((x) =>
        h('button', { type: 'button', 'aria-pressed': String(x === n), onclick: () => { cfg().cantidadEquipos = x; guardar(); render(); } }, String(x)))),
      h('ul', { class: 'lista-edicion' }, cfg().equipos.slice(0, n).map((e, i) => h('li', null,
        h('input', { type: 'color', value: e.color, 'aria-label': 'Color del equipo ' + (i + 1), oninput: (ev) => { e.color = ev.target.value; guardar(); } }),
        h('input', { type: 'text', value: e.nombre, maxlength: 40, 'aria-label': 'Nombre del equipo ' + (i + 1), placeholder: 'Equipo ' + (i + 1),
          oninput: (ev) => { e.nombre = ev.target.value; guardar(); } })))));
  }

  function seccionTiempo() {
    const t = cfg().tiempo;
    const fijar = (s) => { t.activo = true; t.segundos = s; guardar(); render(); };
    return seccion('Tiempo para responder',
      h('div', { class: 'segmentos', role: 'group', 'aria-label': 'Segundos por pregunta' },
        RAPIDOS.map((s) => h('button', { type: 'button', 'aria-pressed': String(t.activo && t.segundos === s), onclick: () => fijar(s) }, s + ' s')),
        h('button', { type: 'button', 'aria-pressed': String(!t.activo), onclick: () => { t.activo = false; guardar(); render(); } }, 'Sin límite')),
      h('label', { class: 'campo campo-linea' }, 'Otro valor, en segundos',
        h('input', { type: 'number', id: 'segundos', min: 5, max: 600, value: t.segundos,
          onchange: (e) => fijar(Math.min(600, Math.max(5, Math.round(Number(e.target.value)) || 30))) })));
  }

  function seccionVoz() {
    const v = cfg().tts;
    if (!DT.tts.disponible) {
      return seccion('Lectura en voz alta', h('p', { class: 'ayuda' }, 'Este navegador no incluye lectura en voz alta. El resto del juego funciona igual.'));
    }
    selectorVoz = h('select', { id: 'voz', onchange: (e) => { v.voz = e.target.value; guardar(); } });
    avisoVoz = h('p', { class: 'nota-aviso', hidden: true });
    actualizarVoces();
    const lectura = h('output', null, v.velocidad.toFixed(1) + 'x');
    return seccion('Lectura en voz alta',
      interruptor('Leer cada pregunta y sus opciones al abrirla', v.activo, (x) => { v.activo = x; guardar(); }),
      h('label', { class: 'campo' }, 'Voz', selectorVoz),
      avisoVoz,
      h('label', { class: 'campo' }, h('span', { class: 'campo-titulo' }, 'Velocidad', lectura),
        h('input', { type: 'range', id: 'velocidad', min: 0.8, max: 1.3, step: 0.1, value: v.velocidad,
          oninput: (e) => { v.velocidad = Number(e.target.value); lectura.textContent = v.velocidad.toFixed(1) + 'x'; guardar(); } })),
      boton('Probar voz', () => DT.tts.leer(['Hola. Así van a sonar las preguntas de Desafío Trivia.'], v), { icono: 'voz' }));
  }

  /* Los navegadores cargan las voces de forma diferida: se llama otra vez cuando avisan. */
  function actualizarVoces() {
    if (!selectorVoz) return;
    const { espanol, otras } = DT.tts.voces();
    const opcion = (x) => h('option', { value: x.voiceURI }, `${x.name} (${x.lang})`);
    selectorVoz.replaceChildren(
      h('option', { value: '' }, espanol.length ? 'Automática (mejor voz en español)' : 'Automática'),
      ...(espanol.length ? [h('optgroup', { label: 'Español' }, espanol.map(opcion))] : []),
      ...(otras.length ? [h('optgroup', { label: 'Otros idiomas' }, otras.map(opcion))] : []));
    selectorVoz.value = cfg().tts.voz;
    if (selectorVoz.selectedIndex === -1) selectorVoz.value = '';
    avisoVoz.hidden = espanol.length > 0;
    avisoVoz.textContent = 'No encontramos voces en español. Podés instalar una desde los ajustes de idioma de tu sistema, o probar con otro navegador.';
  }

  /* ---------- Tablero ---------- */
  function seccionTablero() {
    const c = cfg();
    const r = DT.resumen(c);
    const archivo = h('input', { type: 'file', id: 'archivo-csv', accept: '.csv,text/csv,text/plain', hidden: true, onchange: (e) => importar(e.target) });
    return h('section', { class: 'seccion tablero-edicion' },
      h('div', { class: 'tablero-titulo' },
        h('h2', null, 'Preguntas'),
        h('p', { class: 'progreso' }, h('b', null, `${r.completas} de ${r.total}`), ' casillas completas'),
        boton('Abrir asistente', () => DT.abrirAsistente({ paso: 0 }), { clase: 'btn-primario' }),
        boton('Cargar preguntas de ejemplo', cargarEjemplos)),
      h('div', { class: 'grilla-scroll' }, h('div', { class: 'grilla-edicion', style: { '--cols': c.categorias.length } },
        c.categorias.map((cat) => h('button', { type: 'button', class: 'pildora', style: { '--color': cat.color }, title: 'Editar categorías',
          onclick: () => DT.abrirAsistente({ paso: 0 }) }, cat.nombre)),
        c.niveles.map((niv, n) => c.categorias.map((cat, ci) => celda(cat, niv, ci, n))))),
      h('p', { class: 'ayuda' }, 'Tocá una casilla para editar su pregunta. ', h('span', { class: 'leyenda ok' }, 'Completa'), h('span', { class: 'leyenda a-medias' }, 'A medias'), h('span', { class: 'leyenda' }, 'Vacía')),
      h('div', { class: 'csv' },
        h('div', null, h('h3', null, 'Cargar muchas preguntas juntas'),
          h('p', { class: 'ayuda' }, 'Completá la plantilla en Excel o Google Sheets e importala. Exportá tu tablero para guardarlo o pasárselo a otro docente.')),
        h('div', { class: 'fila-botones' },
          boton('Descargar plantilla CSV', () => DT.csv.descargar('plantilla_desafio_trivia.csv', DT.csv.plantilla()), { icono: 'bajar' }),
          boton('Importar CSV', () => archivo.click(), { icono: 'subir' }),
          boton('Exportar CSV', exportar, { icono: 'bajar' }),
          archivo)));
  }

  function celda(cat, niv, c, n) {
    const e = DT.evaluar(cfg().preguntas[DT.clave(cat.id, niv.id)]);
    const estado = e.ok ? 'completa' : e.vacia ? 'vacía' : 'incompleta';
    const etiqueta = e.vacia ? '' : DT.etiquetaRobo(cfg(), e);
    return h('button', {
      type: 'button', class: 'celda-edicion ' + (e.ok ? 'ok' : e.vacia ? '' : 'a-medias'), style: { '--color': cat.color },
      'aria-label': `${cat.nombre}, ${niv.valor} puntos: ${estado}. ${etiqueta}`, title: e.enunciado || 'Escribir la pregunta',
      onclick: () => DT.abrirAsistente({ paso: 2, celda: { c, n } })
    },
    h('span', { class: 'celda-puntaje' }, String(niv.valor)),
    h('span', { class: 'celda-texto' }, e.enunciado || (e.vacia ? 'Vacía' : 'Falta la pregunta')),
    h('span', { class: 'celda-etiqueta' }, e.ok || e.vacia ? etiqueta : 'Incompleta'));
  }

  async function cargarEjemplos() {
    if (DT.resumen(cfg()).conDatos > 0 &&
      !(await DT.confirmar('Cargar preguntas de ejemplo', 'Van a reemplazar las categorías, los puntajes y las preguntas que tenés ahora. Si querés conservarlos, exportá antes el CSV.', 'Reemplazar', true))) return;
    DT.cargarEjemplos(cfg());
    guardar();
    render();
    DT.aviso('Listo: 16 preguntas de cultura general cargadas.');
  }

  /* ---------- CSV ---------- */
  function exportar() {
    const r = DT.resumen(cfg());
    if (!r.completas) { DT.aviso('Todavía no hay preguntas completas para exportar.'); return; }
    DT.csv.descargar('desafio_trivia.csv', DT.csv.exportar(cfg()));
    const faltan = r.conDatos - r.completas;
    DT.aviso(`Exportadas: ${r.completas}.` + (faltan ? ` Quedaron afuera ${faltan} sin terminar.` : ''));
  }

  async function importar(campo) {
    const archivo = campo.files[0];
    campo.value = '';
    if (!archivo) return;
    let texto;
    try {
      texto = DT.csv.decodificar(await archivo.arrayBuffer());
    } catch (e) {
      DT.aviso('No se pudo leer el archivo. Probá guardarlo de nuevo e importarlo otra vez.');
      return;
    }
    const a = DT.csv.analizar(texto);
    const hay = a.validas.length > 0;
    const reemplazo = DT.csv.aplicar(cfg(), a, 'reemplazar');
    const fusion = DT.csv.aplicar(cfg(), a, 'fusionar');
    const dato = (n, t) => h('li', null, h('b', null, String(n)), ' ' + t);

    const cuerpo = [
      h('p', { class: 'ayuda' }, `${archivo.name}, separado con «${a.delimitador}»`),
      h('ul', { class: 'resumen-csv' },
        dato(a.validas.length, a.validas.length === 1 ? 'pregunta válida' : 'preguntas válidas'),
        dato(a.dos, 'de 2 opciones (sin robo)'),
        dato(a.tresCuatro, 'de 3 o 4 opciones'),
        dato(a.errores.length, a.errores.length === 1 ? 'fila con errores' : 'filas con errores')),
      hay && h('p', null, h('b', null, 'Categorías: '), a.categorias.join(', ')),
      a.errores.length > 0 && h('div', null,
        h('p', null, h('b', null, 'Estas filas no se van a importar:')),
        h('ul', { class: 'errores-csv' }, a.errores.map((e) => h('li', null, h('b', null, 'Fila ' + e.fila + ': '), e.mensaje)))),
      hay && reemplazo.error && h('p', { class: 'nota-aviso' }, 'No se puede reemplazar. ' + reemplazo.error),
      hay && fusion.error && h('p', { class: 'nota-aviso' }, 'No se puede agregar. ' + fusion.error),
      hay && !fusion.error && fusion.pisadas > 0 && h('p', { class: 'nota-aviso' },
        `Si las agregás a lo existente, ${fusion.pisadas === 1 ? 'una casilla que ya tenía pregunta va' : fusion.pisadas + ' casillas que ya tenían pregunta van'} a tomar la del archivo.`)
    ];
    const modo = await DT.dialogo({
      titulo: hay ? 'Revisá antes de importar' : 'No hay preguntas para importar',
      cuerpo,
      clase: 'dialogo-ancho',
      botones: hay ? [
        { texto: 'Cancelar', valor: null },
        { texto: 'Agregar a lo existente', valor: fusion, inactivo: Boolean(fusion.error) },
        { texto: 'Reemplazar tablero actual', valor: reemplazo, clase: 'btn-primario', inactivo: Boolean(reemplazo.error) }
      ] : [{ texto: 'Cerrar', valor: null }]
    });
    if (!modo) return;
    DT.app.reemplazarConfig(modo.config);
    DT.aviso(`Importadas: ${a.validas.length}.`);
  }

  async function reiniciar() {
    if (!(await DT.confirmar('Reiniciar / Limpiar datos', 'Se van a borrar las preguntas, los equipos y los ajustes guardados en este navegador. No se puede deshacer.', 'Borrar todo', true))) return;
    DT.storage.borrar();
    DT.app.reemplazarConfig(DT.configInicial());
    DT.aviso('Todo volvió a los valores iniciales.');
  }

  /* ---------- Jugar ---------- */
  async function jugar() {
    const r = DT.resumen(cfg());
    if (!r.completas) {
      const que = await DT.dialogo({
        titulo: 'Todavía no hay preguntas',
        cuerpo: h('p', null, 'Para jugar hace falta al menos una pregunta completa. Podés escribir las tuyas o probar con las de ejemplo.'),
        botones: [
          { texto: 'Cancelar', valor: null },
          { texto: 'Escribir preguntas', valor: 'escribir' },
          { texto: 'Cargar las de ejemplo', valor: 'ejemplo', clase: 'btn-primario' }
        ]
      });
      if (que === 'escribir') DT.abrirAsistente({ paso: 2 });
      if (que === 'ejemplo') cargarEjemplos();
      return;
    }
    const faltan = r.total - r.completas;
    if (faltan) {
      const que = await DT.dialogo({
        titulo: faltan === 1 ? 'Hay una casilla sin completar' : `Hay ${faltan} casillas sin completar`,
        cuerpo: h('p', null, `Podés jugar con las ${r.completas} que están listas (las demás no aparecen en el tablero) o completarlas ahora.`),
        botones: [
          { texto: 'Cancelar', valor: null },
          { texto: 'Completarlas', valor: 'completar' },
          { texto: 'Ocultarlas y jugar', valor: 'jugar', clase: 'btn-primario' }
        ]
      });
      if (que === 'completar') DT.abrirAsistente({ paso: 2 });
      if (que !== 'jugar') return;
    }
    DT.tts.detener();
    DT.juego.iniciar(cfg());
  }

  DT.panel = { render, actualizarVoces };
})(window.DT);
