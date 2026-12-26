/* Asistente en tres pasos para armar categorías, puntajes y preguntas. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const { h, boton } = DT;
  const PASOS = ['Categorías', 'Puntajes', 'Preguntas'];

  /* Etiqueta de robo para una casilla, según sus opciones y el modo activo. */
  DT.etiquetaRobo = function (config, evaluada) {
    if (evaluada.opciones.length === 2) return 'Sin robo (2 opciones)';
    if (DT.admiteRobo(config.robo, evaluada.opciones.length)) return 'Admite robo (½ pts)';
    return '';
  };

  DT.abrirAsistente = function ({ paso, celda }) {
    const config = DT.app.config;
    let actual = paso || 0;
    let foco = celda || null; // { c, n }: posición en la grilla
    const contenido = h('div', { class: 'asistente-contenido' });
    const pie = h('div', { class: 'asistente-pie' });
    const pestanas = h('nav', { class: 'asistente-pasos', 'aria-label': 'Pasos del asistente' });
    const d = h('dialog', { class: 'dialogo asistente', 'aria-label': 'Asistente de preguntas' },
      h('header', { class: 'asistente-cabecera' }, pestanas,
        boton('', () => d.close(), { icono: 'cerrar', etiqueta: 'Cerrar asistente', clase: 'btn-icono' })),
      contenido, pie);
    d.addEventListener('close', () => { d.remove(); DT.app.guardar(); DT.panel.render(); });

    function ir(n) { actual = n; render(); }

    function primeraIncompleta() {
      for (let c = 0; c < config.categorias.length; c += 1) {
        for (let n = 0; n < config.niveles.length; n += 1) {
          if (!DT.evaluar(config.preguntas[DT.clave(config.categorias[c].id, config.niveles[n].id)]).ok) return { c, n };
        }
      }
      return { c: 0, n: 0 };
    }

    function render() {
      pestanas.replaceChildren(...PASOS.map((nombre, i) => h('button', {
        type: 'button', class: 'paso', 'aria-current': i === actual ? 'step' : null, onclick: () => ir(i)
      }, h('b', null, String(i + 1)), nombre)));
      pie.replaceChildren();
      contenido.replaceChildren();
      [pasoCategorias, pasoNiveles, pasoPreguntas][actual]();
      contenido.scrollTop = 0;
    }

    const tieneDatos = (filtro) => Object.keys(config.preguntas)
      .some((k) => filtro(k) && !DT.evaluar(config.preguntas[k]).vacia);

    /* ---------- Paso 1 ---------- */
    function pasoCategorias() {
      const lleno = config.categorias.length >= DT.MAX_CATEGORIAS;
      contenido.append(
        h('h2', null, '¿Qué categorías va a tener el tablero?'),
        h('p', { class: 'ayuda' }, `Cada categoría es una columna. Podés tener hasta ${DT.MAX_CATEGORIAS}.`),
        h('ul', { class: 'lista-edicion' }, config.categorias.map((cat, i) => h('li', null,
          h('input', { type: 'color', value: cat.color, 'aria-label': 'Color de ' + cat.nombre,
            oninput: (e) => { cat.color = e.target.value; DT.app.guardar(); } }),
          h('input', { type: 'text', value: cat.nombre, maxlength: 60, 'aria-label': 'Nombre de la categoría ' + (i + 1),
            oninput: (e) => { cat.nombre = e.target.value; DT.app.guardar(); },
            onchange: (e) => { if (!cat.nombre.trim()) { cat.nombre = 'Categoría ' + (i + 1); e.target.value = cat.nombre; DT.app.guardar(); } } }),
          boton('', () => quitarCategoria(cat), {
            icono: 'basura', clase: 'btn-icono', etiqueta: 'Eliminar ' + cat.nombre, titulo: 'Eliminar', inactivo: config.categorias.length === 1 })))),
        boton('Agregar categoría', () => {
          config.categorias.push({ id: DT.nuevoId('c'), nombre: 'Categoría ' + (config.categorias.length + 1), color: DT.colorLibre(config.categorias) });
          DT.app.guardar();
          render();
          const campos = contenido.querySelectorAll('input[type=text]');
          campos[campos.length - 1].select();
        }, { icono: 'mas', inactivo: lleno }));
      pie.append(h('span'), boton('Seguir con los puntajes', () => ir(1), { clase: 'btn-primario' }));
    }

    async function quitarCategoria(cat) {
      if (tieneDatos((k) => k.startsWith(cat.id + '|')) &&
        !(await DT.confirmar('Eliminar categoría', `Se van a borrar también las preguntas de «${cat.nombre}».`, 'Eliminar', true))) return;
      config.categorias = config.categorias.filter((x) => x !== cat);
      foco = null;
      DT.podar(config);
      DT.app.guardar();
      render();
    }

    /* ---------- Paso 2 ---------- */
    function pasoNiveles() {
      contenido.append(
        h('h2', null, '¿Cuánto vale cada nivel?'),
        h('p', { class: 'ayuda' }, 'Cada nivel es una fila del tablero. Quien roba una respuesta suma la mitad, redondeada al entero más cercano.'),
        h('ul', { class: 'lista-edicion' }, config.niveles.map((niv, i) => h('li', null,
          h('input', { type: 'number', min: 1, max: 999999, step: 1, value: niv.valor, 'aria-label': 'Puntaje del nivel ' + (i + 1),
            onchange: (e) => cambiarNivel(niv, e.target) }),
          h('span', { class: 'ayuda' }, 'Robo: ' + DT.puntajeRobo(niv.valor) + ' pts'),
          boton('', () => quitarNivel(niv), {
            icono: 'basura', clase: 'btn-icono', etiqueta: 'Eliminar el nivel ' + niv.valor, titulo: 'Eliminar', inactivo: config.niveles.length === 1 })))),
        boton('Agregar nivel', () => {
          const v = config.niveles.map((x) => x.valor);
          const ultimo = v[v.length - 1];
          config.niveles.push({ id: DT.nuevoId('n'), valor: ultimo + (v.length > 1 ? ultimo - v[v.length - 2] : ultimo) });
          DT.app.guardar();
          render();
        }, { icono: 'mas', inactivo: config.niveles.length >= DT.MAX_NIVELES }));
      pie.append(boton('Volver', () => ir(0)), boton('Seguir con las preguntas', () => { foco = primeraIncompleta(); ir(2); }, { clase: 'btn-primario' }));
    }

    function cambiarNivel(niv, campo) {
      const v = Number(campo.value);
      if (!Number.isInteger(v) || v < 1 || v > 999999) {
        DT.aviso('El puntaje tiene que ser un número entero mayor que 0.');
        campo.value = niv.valor;
        return;
      }
      if (config.niveles.some((x) => x !== niv && x.valor === v)) {
        DT.aviso(`Ya hay un nivel de ${v} puntos.`);
        campo.value = niv.valor;
        return;
      }
      niv.valor = v;
      DT.ordenarNiveles(config);
      DT.app.guardar();
      // Se redibuja después de que el clic que quitó el foco llegue a su botón.
      setTimeout(() => { if (actual === 1 && d.open) render(); }, 200);
    }

    async function quitarNivel(niv) {
      if (tieneDatos((k) => k.endsWith('|' + niv.id)) &&
        !(await DT.confirmar('Eliminar nivel', `Se van a borrar también las preguntas de ${niv.valor} puntos.`, 'Eliminar', true))) return;
      config.niveles = config.niveles.filter((x) => x !== niv);
      foco = null;
      DT.podar(config);
      DT.app.guardar();
      render();
    }

    /* ---------- Paso 3 ---------- */
    function pasoPreguntas() {
      if (!foco || !config.categorias[foco.c] || !config.niveles[foco.n]) foco = primeraIncompleta();
      const cat = config.categorias[foco.c];
      const niv = config.niveles[foco.n];
      const k = DT.clave(cat.id, niv.id);
      const q = config.preguntas[k] || DT.preguntaVacia();
      const estado = h('p', { class: 'estado', role: 'status' });
      const mapa = h('div', { class: 'mapa', style: { '--cols': config.categorias.length } });
      const opciones = h('div', { class: 'opciones-edicion' });

      function dibujarMapa() {
        mapa.replaceChildren(
          ...config.categorias.map((c) => h('span', { class: 'mapa-cat', style: { '--color': c.color }, title: c.nombre }, c.nombre)),
          ...config.niveles.flatMap((n, ni) => config.categorias.map((c, ci) => {
            const e = DT.evaluar(config.preguntas[DT.clave(c.id, n.id)]);
            const texto = e.ok ? 'completa' : e.vacia ? 'vacía' : 'incompleta';
            return h('button', {
              type: 'button', class: 'mapa-celda ' + (e.ok ? 'ok' : e.vacia ? '' : 'a-medias'), style: { '--color': c.color },
              'aria-current': ci === foco.c && ni === foco.n ? 'true' : null,
              'aria-label': `${c.nombre}, ${n.valor}: ${texto}`, title: `${c.nombre} · ${n.valor} (${texto})`,
              onclick: () => { foco = { c: ci, n: ni }; render(); }
            }, String(n.valor));
          })));
      }

      function cambio() {
        config.preguntas[k] = q;
        const e = DT.evaluar(q);
        if (e.vacia) delete config.preguntas[k];
        DT.app.guardar();
        dibujarEstado(e);
        dibujarMapa();
      }

      function dibujarEstado(e) {
        const etiqueta = DT.etiquetaRobo(config, e);
        estado.className = 'estado ' + (e.ok ? 'ok' : '');
        estado.replaceChildren(
          h('b', null, e.ok ? 'Completa' : 'Incompleta'),
          e.ok ? '' : ': ' + e.errores.join(', '),
          etiqueta ? h('span', { class: 'etiqueta' }, etiqueta) : '');
      }

      function dibujarOpciones() {
        opciones.replaceChildren(
          ...q.opciones.map((texto, i) => h('div', { class: 'opcion-edicion' },
            h('label', { class: 'marca-correcta', title: 'Marcar como correcta' },
              h('input', { type: 'radio', name: 'correcta', checked: q.correcta === i, 'aria-label': 'La opción ' + DT.LETRAS[i] + ' es la correcta',
                onchange: () => { q.correcta = i; cambio(); } }),
              h('span', null, DT.LETRAS[i])),
            h('input', { type: 'text', value: texto, maxlength: 200, 'aria-label': 'Opción ' + DT.LETRAS[i],
              placeholder: i < 2 ? 'Obligatoria' : 'Opcional',
              oninput: (e) => { q.opciones[i] = e.target.value; cambio(); } }),
            i >= 2 && boton('', () => {
              q.opciones.splice(i, 1);
              if (q.correcta === i) q.correcta = null;
              else if (q.correcta > i) q.correcta -= 1;
              cambio();
              dibujarOpciones();
            }, { icono: 'cerrar', clase: 'btn-icono', etiqueta: 'Quitar la opción ' + DT.LETRAS[i], titulo: 'Quitar opción' }))),
          h('div', { class: 'fila-botones' },
            q.opciones.length < 4 && boton('Agregar opción', () => {
              q.opciones.push('');
              cambio();
              dibujarOpciones();
              const campos = opciones.querySelectorAll('input[type=text]');
              campos[campos.length - 1].focus();
            }, { icono: 'mas' }),
            boton('Modo Verdadero / Falso', async () => {
              const pierde = q.opciones.some((o) => o.trim() && !['verdadero', 'falso'].includes(DT.normalizar(o)));
              if (pierde && !(await DT.confirmar('Modo Verdadero / Falso', 'Se van a reemplazar las opciones que ya escribiste.', 'Reemplazar'))) return;
              q.opciones = ['Verdadero', 'Falso'];
              q.correcta = null;
              cambio();
              dibujarOpciones();
            })));
      }

      function mover(paso) {
        const total = config.categorias.length * config.niveles.length;
        const pos = foco.c * config.niveles.length + foco.n + paso;
        if (pos < 0 || pos >= total) return;
        foco = { c: Math.floor(pos / config.niveles.length), n: pos % config.niveles.length };
        render();
        contenido.querySelector('textarea').focus();
      }

      const primera = foco.c === 0 && foco.n === 0;
      const ultima = foco.c === config.categorias.length - 1 && foco.n === config.niveles.length - 1;

      contenido.append(h('div', { class: 'editor' },
        h('div', { class: 'editor-mapa' }, mapa,
          h('p', { class: 'ayuda' }, 'Las casillas con color están completas. Todo se guarda mientras escribís.')),
        h('div', { class: 'editor-form' },
          h('h2', null, h('span', { class: 'pildora', style: { '--color': cat.color } }, cat.nombre), ' ' + niv.valor + ' puntos'),
          estado,
          h('label', { class: 'campo' }, 'Pregunta',
            h('textarea', { rows: 3, maxlength: 600, value: q.enunciado, oninput: (e) => { q.enunciado = e.target.value; cambio(); } })),
          h('fieldset', { class: 'campo' },
            h('legend', null, 'Opciones (marcá la letra de la correcta)'), opciones),
          h('label', { class: 'campo' }, 'Explicación o dato extra (opcional)',
            h('textarea', { rows: 2, maxlength: 600, value: q.explicacion, oninput: (e) => { q.explicacion = e.target.value; cambio(); } })),
          h('div', { class: 'fila-botones' }, boton('Vaciar casilla', async () => {
            if (DT.evaluar(q).vacia) return;
            if (!(await DT.confirmar('Vaciar casilla', `Se va a borrar la pregunta de ${cat.nombre} por ${niv.valor} puntos.`, 'Vaciar', true))) return;
            delete config.preguntas[k];
            DT.app.guardar();
            render();
          }, { icono: 'basura' })))));

      dibujarOpciones();
      dibujarEstado(DT.evaluar(q));
      dibujarMapa();
      pie.append(
        boton('Anterior', () => mover(-1), { icono: 'vuelve', inactivo: primera }),
        ultima
          ? boton('Terminar', () => d.close(), { clase: 'btn-primario' })
          : h('div', { class: 'fila-botones' }, boton('Terminar', () => d.close()), boton('Pregunta siguiente', () => mover(1), { clase: 'btn-primario' })));
    }

    document.body.appendChild(d);
    render();
    d.showModal();
    const inicial = contenido.querySelector('textarea, input[type=text]');
    if (inicial) inicial.focus();
  };
})(window.DT);
