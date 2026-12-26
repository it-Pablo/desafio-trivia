/* Lectura y escritura de CSV sin librerías. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const COLUMNAS = ['categoria', 'puntaje', 'pregunta', 'opcion_a', 'opcion_b', 'opcion_c', 'opcion_d', 'correcta', 'explicacion'];
  const BOM = '\uFEFF';

  function claveColumna(texto) {
    return DT.normalizar(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s-]+/g, '_');
  }

  /* Cuenta separadores del primer renglón con contenido, ignorando lo que está entre comillas. */
  function detectarDelimitador(texto) {
    let comillas = false;
    let puntoYComa = 0;
    let coma = 0;
    for (const c of texto) {
      if (c === '"') comillas = !comillas;
      else if (!comillas && c === ';') puntoYComa += 1;
      else if (!comillas && c === ',') coma += 1;
      else if (!comillas && c === '\n' && puntoYComa + coma > 0) break;
    }
    return coma > puntoYComa ? ',' : ';';
  }

  function parsear(texto, delimitador) {
    const filas = [];
    let fila = [];
    let campo = '';
    let comillas = false;
    let inicioComillas = 0;
    const cerrarFila = () => { fila.push(campo); filas.push(fila); fila = []; campo = ''; };

    for (let i = 0; i < texto.length; i += 1) {
      const c = texto[i];
      if (comillas) {
        if (c === '"') {
          if (texto[i + 1] === '"') { campo += '"'; i += 1; } else comillas = false;
        } else campo += c;
      } else if (c === '"' && campo.trim() === '') {
        comillas = true;
        campo = '';
        inicioComillas = filas.length + 1;
      } else if (c === delimitador) {
        fila.push(campo);
        campo = '';
      } else if (c === '\n') cerrarFila();
      else campo += c;
    }
    if (campo !== '' || fila.length) cerrarFila();
    return { filas, sinCerrar: comillas ? inicioComillas : 0 };
  }

  /* Devuelve el índice (0 a 3) de la correcta o un mensaje de error. */
  function resolverCorrecta(valor, opciones) {
    const v = valor.trim();
    if (!v) return { error: 'falta indicar la respuesta correcta' };
    const porTexto = opciones.findIndex((o) => o && DT.normalizar(o) === DT.normalizar(v));
    let indice = -1;
    if (/^[a-d]$/i.test(v)) indice = DT.LETRAS.indexOf(v.toUpperCase());
    else if (/^[1-4]$/.test(v)) {
      indice = Number(v) - 1;
      if (porTexto !== -1 && porTexto !== indice) {
        return { error: `«${v}» es ambiguo: puede ser el número de opción o el texto de otra. Usá la letra (A, B, C o D)` };
      }
    } else indice = porTexto;
    if (indice === -1) return { error: `la respuesta correcta «${v}» no coincide con ninguna opción` };
    if (!opciones[indice]) return { error: `la respuesta correcta «${v}» apunta a una opción vacía` };
    return { indice };
  }

  function leerFila(campos, mapa) {
    const leer = (col) => String(mapa[col] === undefined ? '' : campos[mapa[col]] || '').trim();
    const categoria = leer('categoria').replace(/\s+/g, ' ');
    const puntaje = leer('puntaje');
    const opciones = ['opcion_a', 'opcion_b', 'opcion_c', 'opcion_d'].map(leer);
    const errores = [];

    if (!categoria) errores.push('falta la categoría');
    if (!/^\d{1,6}$/.test(puntaje) || Number(puntaje) === 0) errores.push('el puntaje debe ser un número entero mayor que 0');
    if (!leer('pregunta')) errores.push('falta el enunciado');
    if (opciones.filter(Boolean).length < 2) errores.push('hacen falta al menos 2 opciones');
    else if (!opciones[0] || !opciones[1]) errores.push('las opciones A y B son obligatorias');

    let correcta = null;
    if (opciones.some(Boolean)) {
      const r = resolverCorrecta(leer('correcta'), opciones);
      if (r.error) errores.push(r.error);
      else correcta = r.indice;
    }
    const llenas = opciones.filter(Boolean).map(DT.normalizar);
    if (new Set(llenas).size !== llenas.length) errores.push('hay opciones repetidas');

    // Una fila más larga que el encabezado suele ser una quinta opción o un separador sin comillas.
    const sobrante = campos.some((campo, i) => campo.trim() && (i >= mapa.total || mapa.extra.includes(i)));
    if (sobrante) errores.push('tiene más columnas de las esperadas: el máximo son 4 opciones, y los textos con el separador adentro van entre comillas');

    if (errores.length) return { errores };
    const e = DT.evaluar({ enunciado: leer('pregunta'), opciones, correcta, explicacion: leer('explicacion') });
    return {
      categoria,
      puntaje: Number(puntaje),
      pregunta: { enunciado: e.enunciado, opciones: e.opciones, correcta: e.correcta, explicacion: e.explicacion }
    };
  }

  /* Analiza el texto completo sin modificar el tablero. */
  function analizar(textoOriginal) {
    let texto = String(textoOriginal).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    const sep = texto.match(/^sep=([;,])\n/i);
    if (sep) texto = '\n' + texto.slice(sep[0].length);
    const delimitador = sep ? sep[1] : detectarDelimitador(texto);
    const { filas, sinCerrar } = parsear(texto, delimitador);
    const r = { delimitador, categorias: [], niveles: [], validas: [], errores: [], dos: 0, tresCuatro: 0 };

    const primera = filas.findIndex((f) => f.some((c) => c.trim()));
    if (primera === -1) {
      r.errores.push({ fila: 1, mensaje: 'el archivo está vacío' });
      return r;
    }
    const encabezado = filas[primera].map(claveColumna);
    const tieneEncabezado = encabezado.includes('categoria') && encabezado.includes('pregunta');
    const nombres = tieneEncabezado ? encabezado : COLUMNAS;
    const mapa = { total: nombres.length, extra: [] };
    nombres.forEach((n, i) => {
      if (COLUMNAS.includes(n)) mapa[n] = i;
      else if (/^opcion/.test(n)) mapa.extra.push(i);
    });
    const faltan = COLUMNAS.slice(0, 5).concat('correcta').filter((n) => mapa[n] === undefined);
    if (faltan.length) {
      r.errores.push({ fila: primera + 1, mensaje: 'faltan columnas en el encabezado: ' + faltan.join(', ') });
      return r;
    }

    const vistas = new Map();
    const nombresVistos = new Map();
    for (let i = tieneEncabezado ? primera + 1 : primera; i < filas.length; i += 1) {
      if (!filas[i].some((c) => c.trim())) continue;
      const fila = i + 1;
      if (fila === sinCerrar) {
        r.errores.push({ fila, mensaje: 'hay unas comillas que se abren y no se cierran' });
        continue;
      }
      const d = leerFila(filas[i], mapa);
      if (d.errores) {
        r.errores.push({ fila, mensaje: d.errores.join('; ') });
        continue;
      }
      const nombre = DT.normalizar(d.categoria);
      const k = nombre + '|' + d.puntaje;
      if (vistas.has(k)) {
        r.errores.push({ fila, mensaje: `repite la casilla ${d.categoria} ${d.puntaje}, que ya está en la fila ${vistas.get(k)}` });
        continue;
      }
      vistas.set(k, fila);
      if (!nombresVistos.has(nombre)) {
        nombresVistos.set(nombre, d.categoria);
        r.categorias.push(d.categoria);
      }
      if (!r.niveles.includes(d.puntaje)) r.niveles.push(d.puntaje);
      if (d.pregunta.opciones.length === 2) r.dos += 1; else r.tresCuatro += 1;
      r.validas.push(d);
    }
    r.niveles.sort((a, b) => a - b);
    return r;
  }

  /*
   * Devuelve una copia de la configuración con la importación aplicada,
   * o un error si el resultado no entra en el tablero.
   */
  function aplicar(config, analisis, modo) {
    const c = JSON.parse(JSON.stringify(config));
    if (modo === 'reemplazar' || DT.resumen(c).conDatos === 0) {
      c.categorias = [];
      c.niveles = [];
      c.preguntas = {};
    }
    let pisadas = 0;
    analisis.validas.forEach((d) => {
      let cat = c.categorias.find((x) => DT.normalizar(x.nombre) === DT.normalizar(d.categoria));
      if (!cat) {
        cat = { id: DT.nuevoId('c'), nombre: d.categoria, color: DT.colorLibre(c.categorias) };
        c.categorias.push(cat);
      }
      let niv = c.niveles.find((x) => x.valor === d.puntaje);
      if (!niv) {
        niv = { id: DT.nuevoId('n'), valor: d.puntaje };
        c.niveles.push(niv);
      }
      const k = DT.clave(cat.id, niv.id);
      if (!DT.evaluar(c.preguntas[k]).vacia) pisadas += 1;
      c.preguntas[k] = JSON.parse(JSON.stringify(d.pregunta));
    });
    DT.ordenarNiveles(c);
    let error = '';
    if (c.categorias.length > DT.MAX_CATEGORIAS) error = `Quedarían ${c.categorias.length} categorías y el máximo es ${DT.MAX_CATEGORIAS}.`;
    else if (c.niveles.length > DT.MAX_NIVELES) error = `Quedarían ${c.niveles.length} niveles de puntaje y el máximo es ${DT.MAX_NIVELES}.`;
    return { config: c, pisadas, error };
  }

  function escapar(valor) {
    const t = String(valor);
    return /[";,\n\r]|^\s|\s$/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }

  function armar(filas) {
    return BOM + [COLUMNAS].concat(filas).map((f) => f.map(escapar).join(';')).join('\r\n') + '\r\n';
  }

  /* Exporta solo preguntas completas: las incompletas no podrían volver a importarse. */
  function exportar(config) {
    const filas = [];
    config.categorias.forEach((c) => config.niveles.forEach((n) => {
      const e = DT.evaluar(config.preguntas[DT.clave(c.id, n.id)]);
      if (!e.ok) return;
      const [a, b, cc = '', d = ''] = e.opciones;
      filas.push([c.nombre.trim() || 'Sin nombre', n.valor, e.enunciado, a, b, cc, d, DT.LETRAS[e.correcta], e.explicacion]);
    }));
    return armar(filas);
  }

  function plantilla() {
    return armar([
      ['Naturaleza', 100, 'Los murciélagos son mamíferos.', 'Verdadero', 'Falso', '', '', 'A', 'Son los únicos mamíferos capaces de volar.'],
      ['Naturaleza', 200, '¿Qué gas absorben las plantas durante la fotosíntesis?', 'Oxígeno', 'Dióxido de carbono', 'Nitrógeno', 'Helio', 'B', 'A cambio, liberan oxígeno.'],
      ['Naturaleza', 300, '¿Cuál de estos animales es un anfibio?', 'Lagartija', 'Rana', 'Tortuga', '', 'Rana', ''],
      ['Lengua', 100, '¿Qué palabra es un sinónimo de "veloz"?', 'Lento', 'Pesado', 'Rápido', 'Alto', '3', ''],
      ['Lengua', 200, 'La palabra «ñandú» lleva tilde porque es aguda y termina en vocal.', 'Verdadero', 'Falso', '', '', 'Verdadero', 'Las agudas llevan tilde si terminan en n, s o vocal.'],
      ['Lengua', 300, '¿Qué tipo de palabra es "rápidamente"?', 'Adjetivo', 'Sustantivo', 'Verbo', 'Adverbio', 'D', 'Muchos adverbios de modo terminan en -mente; por ejemplo: lentamente, fácilmente.']
    ]);
  }

  function descargar(nombre, contenido) {
    const url = URL.createObjectURL(new Blob([contenido], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* Excel en español suele guardar en Windows-1252: si no es UTF-8 válido, se lee así. */
  function decodificar(buffer) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch (e) {
      return new TextDecoder('windows-1252').decode(buffer);
    }
  }

  DT.csv = { COLUMNAS, analizar, aplicar, exportar, plantilla, descargar, decodificar };
})(window.DT);
