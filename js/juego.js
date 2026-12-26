/* Partida: turnos, tablero, pregunta, robo de puntos y podio. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const { h, boton } = DT;
  const raiz = document.getElementById('juego');
  const PAUSA_ROBO = 350; // evita que un doble clic elija por error la segunda opción

  let P = null; // partida en curso
  let Q = null; // pregunta abierta
  let escena = null; // zona central
  let barra = null; // marcadores
  let cerrarAviso = null; // función que cierra el aviso de turno visible

  /* ---------- Inicio ---------- */
  function iniciar(config) {
    const c = JSON.parse(JSON.stringify(config));
    const celdas = {};
    c.categorias.forEach((cat) => c.niveles.forEach((niv) => {
      const e = DT.evaluar(c.preguntas[DT.clave(cat.id, niv.id)]);
      if (e.ok) celdas[DT.clave(cat.id, niv.id)] = { cat, valor: niv.valor, pregunta: e, usada: false };
    }));
    P = {
      titulo: c.titulo.trim() || 'Desafío Trivia',
      robo: c.robo,
      tiempo: c.tiempo,
      tts: c.tts,
      celdas,
      categorias: c.categorias.filter((cat) => c.niveles.some((n) => celdas[DT.clave(cat.id, n.id)])),
      niveles: c.niveles.filter((n) => c.categorias.some((cat) => celdas[DT.clave(cat.id, n.id)])),
      equipos: c.equipos.slice(0, c.cantidadEquipos).map((e, i) => ({ nombre: e.nombre.trim() || 'Equipo ' + (i + 1), color: e.color, puntos: 0 })),
      turno: 0,
      terminada: false
    };
    P.paso = pasoDeAjuste(P.niveles.map((n) => n.valor));
    document.title = P.titulo;
    DT.quitarAviso();
    DT.app.irAlJuego();
    DT.entrarPantallaCompleta();
    armarMarco();
    empezarTurno();
  }

  function reiniciarPartida() {
    P.equipos.forEach((e) => { e.puntos = 0; });
    Object.values(P.celdas).forEach((c) => { c.usada = false; });
    P.turno = 0;
    P.terminada = false;
    armarMarco();
    empezarTurno();
  }

  /* Paso de los botones + y −: el mayor que permite llegar a cualquier puntaje posible. */
  function pasoDeAjuste(valores) {
    const mcd = (a, b) => (b ? mcd(b, a % b) : a);
    return valores.concat(valores.map(DT.puntajeRobo)).reduce(mcd);
  }

  const equipoEnTurno = () => P.equipos[P.turno];
  const quedanCeldas = () => Object.values(P.celdas).some((c) => !c.usada);

  /* ---------- Marco fijo: título, controles y marcadores ---------- */
  function armarMarco() {
    escena = h('div', { class: 'escena' });
    barra = h('div', { class: 'marcadores', 'aria-label': 'Puntajes' });
    raiz.replaceChildren(
      h('header', { class: 'juego-cabecera' },
        h('h1', null, P.titulo),
        boton('Mostrar turno', () => mostrarTurno(), { icono: 'turno', clase: 'btn-discreto', titulo: 'Volver a mostrar de quién es el turno' }),
        boton('Pantalla completa', DT.alternarPantallaCompleta, { icono: 'pantalla', clase: 'btn-discreto', titulo: 'Entrar o salir de pantalla completa' }),
        boton('Finalizar juego', pedirFinal, { icono: 'fin', clase: 'btn-discreto' })),
      escena, barra);
    dibujarBarra();
  }

  function dibujarBarra() {
    barra.replaceChildren(...P.equipos.map((e, i) => h('div', {
      class: 'marcador' + (i === P.turno ? ' en-turno' : ''), style: { '--color': e.color, '--sobre': DT.textoSobre(e.color) }
    },
    boton('', () => sumar(i, -P.paso), { icono: 'menos', clase: 'btn-ajuste', etiqueta: `Restar ${P.paso} a ${e.nombre}`, titulo: '−' + P.paso }),
    h('button', { type: 'button', class: 'marcador-datos', title: 'Escribir otro puntaje', onclick: () => editarPuntaje(i) },
      h('span', { class: 'marcador-nombre' }, e.nombre), h('span', { class: 'marcador-puntos' }, String(e.puntos))),
    boton('', () => sumar(i, P.paso), { icono: 'mas', clase: 'btn-ajuste', etiqueta: `Sumar ${P.paso} a ${e.nombre}`, titulo: '+' + P.paso }))));
  }

  function sumar(i, puntos) {
    P.equipos[i].puntos += puntos;
    dibujarBarra();
  }

  async function editarPuntaje(i) {
    const e = P.equipos[i];
    const campo = h('input', { type: 'number', step: 1, value: e.puntos, 'data-foco': true });
    const seguir = congelar();
    const promesa = DT.dialogo({
      titulo: 'Puntaje de ' + e.nombre,
      cuerpo: h('label', { class: 'campo' }, 'Puntos', campo),
      botones: [{ texto: 'Cancelar', valor: null }, { texto: 'Guardar', valor: true, clase: 'btn-primario' }]
    });
    campo.select();
    campo.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); campo.closest('dialog').querySelector('.btn-primario').click(); }
    });
    const ok = await promesa;
    const v = Math.round(Number(campo.value));
    if (ok && campo.value !== '' && Number.isFinite(v)) { e.puntos = v; dibujarBarra(); }
    seguir();
  }

  /* Detiene el cronómetro mientras hay un diálogo abierto y devuelve cómo reanudarlo. */
  function congelar() {
    const pregunta = Q;
    const corria = Boolean(Q && Q.crono && Q.crono.corriendo);
    if (corria) pausar(true);
    return () => { if (corria && Q === pregunta) pausar(false); };
  }

  /* ---------- Turno y tablero ---------- */
  function empezarTurno() {
    dibujarBarra();
    dibujarTablero();
    mostrarTurno();
  }

  function mostrarTurno() {
    if (cerrarAviso) cerrarAviso();
    const seguir = congelar();
    const e = equipoEnTurno();
    const capa = h('div', { class: 'aviso-turno', role: 'status', style: { '--color': e.color, '--sobre': DT.textoSobre(e.color) } },
      h('p', null, 'Le toca elegir a:'), h('strong', null, e.nombre));
    const cerrar = () => {
      clearTimeout(reloj);
      capa.remove();
      cerrarAviso = null;
      seguir();
    };
    const reloj = setTimeout(cerrar, 2000);
    capa.addEventListener('click', cerrar);
    cerrarAviso = cerrar;
    raiz.appendChild(capa);
  }

  function dibujarTablero() {
    Q = null;
    escena.replaceChildren(h('div', {
      class: 'tablero', style: { '--cols': P.categorias.length, '--filas': P.niveles.length }
    },
    P.categorias.map((c) => h('div', { class: 'pildora' + (c.nombre.length > 16 ? ' larga' : ''), style: { '--color': c.color } }, h('span', null, c.nombre))),
    P.niveles.map((n) => P.categorias.map((c) => {
      const k = DT.clave(c.id, n.id);
      const celda = P.celdas[k];
      if (!celda) return h('span', { 'aria-hidden': 'true' });
      return h('button', {
        type: 'button', class: 'tarjeta', style: { '--color': c.color, '--digitos': Math.max(3, String(n.valor).length) }, disabled: celda.usada,
        'aria-label': `${c.nombre} por ${n.valor}` + (celda.usada ? ', ya respondida' : ''),
        onclick: () => abrir(k)
      }, String(n.valor));
    }))));
  }

  /* ---------- Pregunta ---------- */
  function abrir(k) {
    const celda = P.celdas[k];
    if (!celda || celda.usada || Q) return;
    const p = celda.pregunta;
    Q = {
      celda, p,
      fase: 'primero', // primero | robo | elegir | cerrada
      robo: DT.puntajeRobo(celda.valor),
      admiteRobo: DT.admiteRobo(P.robo, p.opciones.length),
      descartadas: [],
      desde: 0,
      crono: null
    };
    const e = equipoEnTurno();
    const u = Q.ui = {
      numero: h('div', { class: 'crono-numero', role: 'timer' }),
      relleno: h('i'),
      mensaje: h('div', { class: 'mensaje', 'aria-live': 'polite' }),
      controles: h('div', { class: 'controles' })
    };
    u.opciones = p.opciones.map((texto, i) => h('button', { type: 'button', class: 'opcion', onclick: () => responder(i) },
      h('span', { class: 'opcion-letra' }, DT.LETRAS[i]), h('span', { class: 'opcion-texto' }, texto)));
    u.vista = h('div', { class: 'pregunta', style: { '--color': celda.cat.color } },
      h('div', { class: 'pregunta-datos' },
        h('span', { class: 'pildora' }, celda.cat.nombre),
        h('span', { class: 'pregunta-valor' }, celda.valor + ' pts'),
        h('span', { class: 'pregunta-equipo', style: { '--color': e.color } }, e.nombre),
        (Q.admiteRobo || p.opciones.length === 2) && h('span', { class: 'etiqueta' }, Q.admiteRobo ? 'Admite robo (½ pts)' : 'Sin robo (2 opciones)'),
        P.tiempo.activo && u.numero),
      P.tiempo.activo && h('div', { class: 'crono-barra', 'aria-hidden': 'true' }, u.relleno),
      h('p', { class: 'enunciado' }, p.enunciado),
      h('div', { class: 'opciones', 'data-n': p.opciones.length }, u.opciones),
      u.mensaje, u.controles);
    escena.replaceChildren(u.vista);
    if (P.tiempo.activo) arrancarCrono();
    dibujarControles();
    ajustarTexto();
    if (P.tts.activo) leerPregunta();
  }

  /* Achica el texto lo justo para que la pregunta entre sin desplazamiento. */
  function ajustarTexto() {
    if (!Q) return;
    const v = Q.ui.vista;
    v.classList.remove('desborda');
    for (let escala = 1; escala >= 0.35; escala -= 0.05) {
      v.style.setProperty('--escala', escala.toFixed(2));
      if (v.scrollHeight <= v.clientHeight + 1 && v.scrollWidth <= v.clientWidth + 1) return;
    }
    v.classList.add('desborda');
  }

  function leerPregunta() {
    const frases = [Q.p.enunciado];
    Q.p.opciones.forEach((o, i) => { if (!Q.descartadas.includes(i)) frases.push(`Opción ${DT.LETRAS[i]}: ${o}`); });
    DT.tts.leer(frases, P.tts);
  }

  const respondiendo = () => Boolean(Q && (Q.fase === 'primero' || Q.fase === 'robo'));

  function dibujarControles() {
    const u = Q.ui;
    const lista = [];
    if (respondiendo()) {
      if (Q.crono) {
        lista.push(
          boton(Q.crono.corriendo ? 'Pausar' : 'Reanudar', () => pausar(Q.crono.corriendo), { icono: Q.crono.corriendo ? 'pausa' : 'jugar', titulo: 'Atajo: barra espaciadora' }),
          boton('+10 s', () => { Q.crono.resto += 10; Q.crono.total = Math.max(Q.crono.total, Q.crono.resto); dibujarCrono(); }));
      }
      if (DT.tts.disponible) {
        lista.push(
          boton('Leer / Repetir', leerPregunta, { icono: 'voz' }),
          boton('Detener lectura', DT.tts.detener, { icono: 'callar' }));
      }
      lista.push(h('span', { class: 'separador' }), Q.fase === 'robo'
        ? boton('Nadie roba / Revelar respuesta', () => cerrar({ texto: 'Nadie robó — Ningún equipo suma', tipo: 'neutro' }), { icono: 'ojo', clase: 'btn-claro' })
        : boton('Revelar respuesta', () => cerrar({ texto: 'Respuesta revelada — Ningún equipo suma', tipo: 'neutro' }), { icono: 'ojo' }));
    } else {
      lista.push(h('span', { class: 'separador' }), boton(quedanCeldas() ? 'Siguiente turno' : 'Ver resultados', siguienteTurno, {
        clase: 'btn-primario btn-grande', icono: 'sigue', inactivo: Q.fase !== 'cerrada'
      }));
    }
    u.controles.replaceChildren(...lista);
    if (Q.fase === 'cerrada') u.controles.querySelector('.btn-primario').focus();
  }

  function mostrarMensaje(tipo, texto, ...extra) {
    Q.ui.mensaje.className = 'mensaje ' + tipo;
    Q.ui.mensaje.replaceChildren(h('p', { class: 'mensaje-titulo' }, texto), ...extra.filter(Boolean));
  }

  const explicacion = () => (Q.p.explicacion ? h('p', { class: 'explicacion' }, Q.p.explicacion) : null);

  function responder(i) {
    if (!respondiendo() || !Q.p.opciones[i] || Q.descartadas.includes(i)) return;
    if (performance.now() < Q.desde) return;
    const acierto = i === Q.p.correcta;

    if (Q.fase === 'primero') {
      if (acierto) {
        sumar(P.turno, Q.celda.valor);
        cerrar({ texto: `¡Correcto! +${Q.celda.valor} pts para ${equipoEnTurno().nombre}`, tipo: 'bien', sonido: 'acierto' });
      } else {
        descartar(i);
        if (Q.admiteRobo) {
          abrirRobo(`Respuesta incorrecta — Oportunidad de robo por ${Q.robo} pts (mitad): elegí una segunda opción o pulsá "Nadie roba"`, 'robo');
        } else cerrar({ texto: 'Respuesta incorrecta — Ningún equipo suma', tipo: 'mal', sonido: 'error' });
      }
      return;
    }
    if (acierto) elegirLadron();
    else {
      descartar(i);
      cerrar({ texto: 'Puntos perdidos — Ningún equipo suma', tipo: 'mal', sonido: 'error' });
    }
  }

  function descartar(i) {
    Q.descartadas.push(i);
    Q.ui.opciones[i].classList.add('incorrecta');
    Q.ui.opciones[i].disabled = true;
  }

  function abrirRobo(texto, sonido) {
    DT.tts.detener();
    Q.fase = 'robo';
    Q.desde = performance.now() + PAUSA_ROBO;
    DT.sonidos.sonar(sonido);
    mostrarMensaje('robo', texto);
    if (Q.crono) arrancarCrono();
    dibujarControles();
    ajustarTexto();
  }

  /* Marca la tarjeta como usada, frena todo y muestra la opción correcta. */
  function resolver(sonido) {
    detenerCrono();
    DT.tts.detener();
    Q.celda.usada = true;
    Q.ui.opciones.forEach((b, i) => {
      b.disabled = true;
      if (i === Q.p.correcta) b.classList.add('correcta');
      else if (!Q.descartadas.includes(i)) b.classList.add('apagada');
    });
    if (sonido) DT.sonidos.sonar(sonido);
  }

  function cerrar({ texto, tipo, sonido }) {
    Q.fase = 'cerrada';
    resolver(sonido);
    mostrarMensaje(tipo, texto, explicacion());
    dibujarControles();
    ajustarTexto();
  }

  function elegirLadron() {
    Q.fase = 'elegir';
    resolver('acierto');
    const elegir = (i) => {
      if (!Q || Q.fase !== 'elegir') return;
      Q.fase = 'cerrada';
      if (i === null) mostrarMensaje('neutro', 'Ningún equipo suma', explicacion());
      else {
        sumar(i, Q.robo);
        mostrarMensaje('bien', `+${Q.robo} pts para ${P.equipos[i].nombre}`, explicacion());
      }
      dibujarControles();
      ajustarTexto();
    };
    mostrarMensaje('bien', `¡Respuesta correcta! ¿Qué equipo robó los ${Q.robo} pts?`,
      h('div', { class: 'ladrones' },
        P.equipos.map((e, i) => i !== P.turno && h('button', {
          type: 'button', class: 'ladron', style: { '--color': e.color, '--sobre': DT.textoSobre(e.color) }, onclick: () => elegir(i)
        }, e.nombre)),
        h('button', { type: 'button', class: 'ladron ninguno', onclick: () => elegir(null) }, 'Ninguno')),
      explicacion());
    dibujarControles();
    ajustarTexto();
  }

  function siguienteTurno() {
    if (!Q || Q.fase !== 'cerrada') return;
    avanzarTurno();
    if (quedanCeldas()) empezarTurno();
    else mostrarPodio();
  }

  function avanzarTurno() {
    P.turno = (P.turno + 1) % P.equipos.length;
    Q = null;
  }

  /* ---------- Cronómetro ---------- */
  function arrancarCrono() {
    detenerCrono();
    Q.crono = { total: P.tiempo.segundos, resto: P.tiempo.segundos, corriendo: true, marca: performance.now(), reloj: 0 };
    Q.crono.reloj = setInterval(avanzarCrono, 100);
    dibujarCrono();
  }

  function detenerCrono() {
    if (Q && Q.crono) {
      clearInterval(Q.crono.reloj);
      Q.crono.corriendo = false;
    }
  }

  function pausar(si) {
    if (!respondiendo() || !Q.crono) return;
    Q.crono.corriendo = !si;
    Q.crono.marca = performance.now();
    Q.ui.vista.classList.toggle('en-pausa', si);
    dibujarControles();
  }

  function avanzarCrono() {
    const c = Q && Q.crono;
    if (!c || !c.corriendo) return;
    const ahora = performance.now();
    const antes = Math.ceil(c.resto);
    c.resto = Math.max(0, c.resto - (ahora - c.marca) / 1000);
    c.marca = ahora;
    const queda = Math.ceil(c.resto);
    if (queda !== antes && queda > 0 && queda <= 5) DT.sonidos.sonar('tic');
    dibujarCrono();
    if (c.resto <= 0) agotarTiempo();
  }

  function dibujarCrono() {
    const c = Q.crono;
    const s = Math.ceil(c.resto);
    Q.ui.numero.textContent = String(s);
    Q.ui.relleno.style.transform = `scaleX(${c.resto / c.total})`;
    const nivel = s <= 5 ? 'rojo' : s <= Math.min(10, c.total / 2) ? 'amarillo' : '';
    Q.ui.numero.dataset.nivel = nivel;
    Q.ui.relleno.dataset.nivel = nivel;
  }

  function agotarTiempo() {
    if (Q.fase === 'primero' && Q.admiteRobo) {
      abrirRobo(`Tiempo agotado — ¿Otro equipo intenta robar por ${Q.robo} pts?`, 'tiempo');
    } else if (Q.fase === 'primero') {
      cerrar({ texto: 'Tiempo agotado — Ningún equipo suma', tipo: 'mal', sonido: 'tiempo' });
    } else {
      cerrar({ texto: 'Tiempo agotado — Puntos perdidos', tipo: 'mal', sonido: 'tiempo' });
    }
  }

  /* ---------- Final ---------- */
  async function pedirFinal() {
    if (cerrarAviso) cerrarAviso();
    const seguir = congelar();
    const si = await DT.confirmar('Finalizar juego', 'Se va a mostrar el podio con los puntajes actuales. Después podés volver al tablero si quedaron preguntas.', 'Finalizar juego');
    if (!si) { seguir(); return; }
    if (Q) {
      detenerCrono();
      DT.tts.detener();
      // Una pregunta con respuesta dada cuenta como jugada; una recién abierta vuelve al tablero.
      if (Q.fase !== 'primero') { Q.celda.usada = true; avanzarTurno(); }
      Q = null;
    }
    mostrarPodio();
  }

  function posiciones() {
    const orden = P.equipos.slice().sort((a, b) => b.puntos - a.puntos);
    return orden.map((e) => ({ ...e, puesto: 1 + orden.filter((x) => x.puntos > e.puntos).length }));
  }

  function mostrarPodio() {
    P.terminada = true;
    const lista = posiciones();
    const nombres = lista.filter((e) => e.puesto === 1).map((e) => e.nombre);
    const titular = nombres.length === 1 ? `¡Ganó ${nombres[0]}!`
      : `¡Empate entre ${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}!`;
    const enPodio = [2, 1, 3].flatMap((n) => lista.filter((e) => e.puesto === n));
    const resto = lista.filter((e) => e.puesto > 3);

    raiz.replaceChildren(h('div', { class: 'podio-vista' },
      h('img', { class: 'podio-logo', src: 'assets/logo-compacto.svg', alt: 'Desafío Trivia' }),
      P.titulo !== 'Desafío Trivia' && h('p', { class: 'podio-juego' }, P.titulo),
      h('h1', null, titular),
      h('ol', { class: 'podio' }, enPodio.map((e) => h('li', {
        class: 'puesto puesto-' + e.puesto, style: { '--color': e.color, '--sobre': DT.textoSobre(e.color) }
      }, h('span', { class: 'puesto-nombre' }, e.nombre),
      h('div', { class: 'puesto-bloque' }, h('b', null, e.puesto + '.º'), h('span', null, e.puntos + ' pts'))))),
      resto.length > 0 && h('ul', { class: 'podio-resto' }, resto.map((e) =>
        h('li', { style: { '--color': e.color } }, h('b', null, e.puesto + '.º'), ` ${e.nombre} `, h('span', null, e.puntos + ' pts')))),
      h('div', { class: 'fila-botones' },
        boton('Volver al panel de configuración', () => { P = null; raiz.replaceChildren(); DT.app.irAlPanel(); }),
        boton('Volver al tablero', () => { P.terminada = false; armarMarco(); dibujarTablero(); if (quedanCeldas()) mostrarTurno(); }),
        boton('Jugar de nuevo (mismas preguntas)', reiniciarPartida, { clase: 'btn-primario' }))));
    DT.sonidos.sonar('acierto');
  }

  /* ---------- Teclado ---------- */
  document.addEventListener('keydown', (e) => {
    if (!P || raiz.hidden || DT.hayDialogo() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (cerrarAviso) {
      if (!['Shift', 'Control', 'Alt', 'Meta', 'F11'].includes(e.key)) { e.preventDefault(); cerrarAviso(); }
      return;
    }
    if (!respondiendo() || e.repeat) return;
    if (/^[1-4]$/.test(e.key)) {
      e.preventDefault();
      responder(Number(e.key) - 1);
    } else if (e.key === ' ' && Q.crono) {
      // Sin foco, la barra no activa además el último botón tocado.
      e.preventDefault();
      if (document.activeElement) document.activeElement.blur();
      pausar(Q.crono.corriendo);
    }
  });

  window.addEventListener('resize', ajustarTexto);

  DT.juego = { iniciar, enCurso: () => Boolean(P && !P.terminada) };
})(window.DT);
