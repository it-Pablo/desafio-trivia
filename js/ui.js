/* Utilidades de interfaz: creación de elementos, íconos, diálogos y avisos. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  /* Crea un elemento. El texto siempre se inserta como texto, nunca como HTML. */
  function h(etiqueta, props, ...hijos) {
    const el = document.createElement(etiqueta);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'style') Object.entries(v).forEach(([p, x]) => el.style.setProperty(p, x));
      else if (k === 'value' || k === 'checked') el[k] = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    el.append(...hijos.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
    return el;
  }

  const TRAZOS = {
    jugar: 'M7 4.5v15l12-7.5z',
    pausa: 'M8 5v14M16 5v14',
    pantalla: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    turno: 'M5 21V4h13l-3 4.5 3 4.5H5',
    fin: 'M6 6h12v12H6z',
    voz: 'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
    callar: 'M4 9.5v5h4l5 4v-13l-5 4zM17 9.5l5 5M22 9.5l-5 5',
    ojo: 'M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12zM12 9.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z',
    mas: 'M12 5v14M5 12h14',
    menos: 'M5 12h14',
    cerrar: 'M6 6l12 12M18 6L6 18',
    listo: 'M5 12.5l4.5 4.5L19 7.5',
    sigue: 'M9 5l7 7-7 7',
    vuelve: 'M15 5l-7 7 7 7',
    bajar: 'M12 4v11M7 11l5 5 5-5M5 20h14',
    subir: 'M12 16V5M7 9l5-5 5 5M5 20h14',
    basura: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13'
  };

  function icono(nombre) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'icono');
    svg.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', TRAZOS[nombre]);
    svg.appendChild(p);
    return svg;
  }

  function boton(texto, alClic, opciones) {
    const o = opciones || {};
    return h('button', {
      type: 'button',
      class: 'btn ' + (o.clase || ''),
      onclick: alClic,
      title: o.titulo,
      'aria-label': o.etiqueta,
      disabled: o.inactivo
    }, o.icono && icono(o.icono), texto && h('span', null, texto));
  }

  function interruptor(texto, valor, alCambiar, nota) {
    return h('label', { class: 'interruptor' },
      h('input', { type: 'checkbox', role: 'switch', checked: valor, onchange: (e) => alCambiar(e.target.checked) }),
      h('span', { class: 'interruptor-pista' }),
      h('span', { class: 'interruptor-texto' }, texto, nota && h('small', null, nota)));
  }

  /* Diálogo modal con promesa. Esc o cerrar devuelve null. */
  function dialogo({ titulo, cuerpo, botones, clase }) {
    return new Promise((resolver) => {
      let valor = null;
      const d = h('dialog', { class: 'dialogo ' + (clase || ''), 'aria-label': titulo },
        h('h2', null, titulo),
        h('div', { class: 'dialogo-cuerpo' }, cuerpo),
        h('div', { class: 'dialogo-botones' }, botones.map((b) =>
          boton(b.texto, () => { valor = b.valor; d.close(); }, { clase: b.clase, inactivo: b.inactivo }))));
      d.addEventListener('close', () => { d.remove(); resolver(valor); });
      document.body.appendChild(d);
      d.showModal();
      const foco = d.querySelector('[data-foco]') || d.querySelector('.dialogo-botones .btn:last-child');
      if (foco) foco.focus();
    });
  }

  function confirmar(titulo, texto, aceptar, peligro) {
    return dialogo({
      titulo,
      cuerpo: h('p', null, texto),
      botones: [
        { texto: 'Cancelar', valor: null },
        { texto: aceptar, valor: true, clase: peligro ? 'btn-peligro' : 'btn-primario' }
      ]
    });
  }

  let avisoActual = null;
  function quitarAviso() {
    if (avisoActual) avisoActual.remove();
  }

  function aviso(texto) {
    quitarAviso();
    const abiertos = document.querySelectorAll('dialog[open]');
    const destino = abiertos.length ? abiertos[abiertos.length - 1] : document.body;
    const el = h('div', { class: 'aviso', role: 'status' }, texto);
    avisoActual = el;
    destino.appendChild(el);
    setTimeout(() => el.remove(), 4200);
  }

  const hayDialogo = () => Boolean(document.querySelector('dialog[open]'));

  function entrarPantallaCompleta() {
    try {
      const raiz = document.documentElement;
      if (document.fullscreenElement || !raiz.requestFullscreen) return;
      const p = raiz.requestFullscreen();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* el navegador no lo permite: se juega en ventana */ }
  }

  function salirPantallaCompleta() {
    try {
      if (!document.fullscreenElement) return;
      const p = document.exitFullscreen();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* nada que hacer */ }
  }

  function alternarPantallaCompleta() {
    if (document.fullscreenElement) salirPantallaCompleta();
    else entrarPantallaCompleta();
  }

  Object.assign(DT, {
    h, icono, boton, interruptor, dialogo, confirmar, aviso, quitarAviso, hayDialogo,
    entrarPantallaCompleta, salirPantallaCompleta, alternarPantallaCompleta
  });
})(window.DT);
