/* Persistencia en localStorage, tolerante a datos dañados o almacenamiento bloqueado. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const CLAVE = 'desafio-trivia:config';
  const esColor = (c) => /^#[0-9a-f]{6}$/i.test(c);
  const texto = (v, defecto) => (typeof v === 'string' ? v : defecto);
  const booleano = (v, defecto) => (typeof v === 'boolean' ? v : defecto);
  const entre = (v, min, max, defecto) => (Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : defecto);

  /* Reconstruye la configuración campo por campo para no confiar en lo guardado. */
  function sanear(dato) {
    const c = DT.configInicial();
    if (!dato || typeof dato !== 'object') return c;
    c.titulo = texto(dato.titulo, c.titulo);
    c.cantidadEquipos = Math.round(entre(dato.cantidadEquipos, 2, 6, 2));
    if (Array.isArray(dato.equipos)) {
      c.equipos.forEach((e, i) => {
        const d = dato.equipos[i] || {};
        e.nombre = texto(d.nombre, e.nombre);
        if (esColor(d.color)) e.color = d.color;
      });
    }
    const t = dato.tiempo || {};
    c.tiempo.activo = booleano(t.activo, true);
    c.tiempo.segundos = Math.round(entre(t.segundos, 5, 600, 30));
    c.robo = booleano(dato.robo, true);
    c.sonidos = booleano(dato.sonidos, true);
    const v = dato.tts || {};
    c.tts.activo = booleano(v.activo, false);
    c.tts.voz = texto(v.voz, '');
    c.tts.velocidad = entre(v.velocidad, 0.8, 1.3, 1);

    if (Array.isArray(dato.categorias) && dato.categorias.length) {
      c.categorias = dato.categorias.slice(0, DT.MAX_CATEGORIAS).filter((x) => x && x.id).map((x, i) => ({
        id: String(x.id),
        nombre: texto(x.nombre, 'Categoría ' + (i + 1)),
        color: esColor(x.color) ? x.color : DT.PALETA[i % DT.PALETA.length]
      }));
    }
    if (Array.isArray(dato.niveles) && dato.niveles.length) {
      c.niveles = dato.niveles.slice(0, DT.MAX_NIVELES)
        .filter((x) => x && x.id && Number.isInteger(x.valor) && x.valor > 0)
        .map((x) => ({ id: String(x.id), valor: x.valor }));
    }
    if (!c.categorias.length || !c.niveles.length) {
      const base = DT.configInicial();
      if (!c.categorias.length) c.categorias = base.categorias;
      if (!c.niveles.length) c.niveles = base.niveles;
    }
    DT.ordenarNiveles(c);
    Object.keys(dato.preguntas || {}).forEach((k) => {
      const p = dato.preguntas[k];
      if (!p || !Array.isArray(p.opciones)) return;
      const opciones = p.opciones.slice(0, 4).map((o) => texto(o, ''));
      while (opciones.length < 2) opciones.push('');
      c.preguntas[k] = {
        enunciado: texto(p.enunciado, ''),
        opciones,
        correcta: Number.isInteger(p.correcta) && p.correcta >= 0 && p.correcta < opciones.length ? p.correcta : null,
        explicacion: texto(p.explicacion, '')
      };
    });
    DT.podar(c);
    return c;
  }

  DT.storage = {
    cargar() {
      try {
        return sanear(JSON.parse(localStorage.getItem(CLAVE)));
      } catch (e) {
        return DT.configInicial();
      }
    },
    /* Devuelve false si el navegador no permitió guardar. */
    guardar(config) {
      try {
        localStorage.setItem(CLAVE, JSON.stringify(config));
        return true;
      } catch (e) {
        return false;
      }
    },
    borrar() {
      try { localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
    }
  };
})(window.DT);
