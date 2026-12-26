/* Preguntas de ejemplo de cultura general: 4 categorías × 4 niveles. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const VF = ['Verdadero', 'Falso'];

  // [enunciado, opciones, índice de la correcta, explicación]
  const EJEMPLOS = {
    'Geografía': [
      ['¿Cuál es el océano más grande del planeta?', ['Atlántico', 'Índico', 'Pacífico', 'Ártico'], 2, 'El Pacífico cubre cerca de un tercio de la superficie de la Tierra.'],
      ['El Sahara es el desierto cálido más extenso del mundo.', VF, 0, 'La Antártida es un desierto todavía más grande, pero frío.'],
      ['¿Cuál es la capital de Australia?', ['Sídney', 'Canberra', 'Melbourne', 'Perth'], 1, 'Canberra se construyó como capital para zanjar la rivalidad entre Sídney y Melbourne.'],
      ['¿Qué país abarca más husos horarios si se cuentan sus territorios de ultramar?', ['Rusia', 'Estados Unidos', 'China', 'Francia'], 3, 'Francia suma 12 husos horarios gracias a sus territorios repartidos por varios océanos.']
    ],
    'Historia': [
      ['¿En qué año llegó Cristóbal Colón a América por primera vez?', ['1453', '1492', '1516', '1810'], 1, 'Desembarcó el 12 de octubre de 1492 en una isla de las actuales Bahamas.'],
      ['¿Qué civilización construyó Machu Picchu?', ['Maya', 'Azteca', 'Inca'], 2, 'Se levantó en el siglo XV, en los Andes del actual Perú.'],
      ['¿Qué hecho del 14 de julio de 1789 simboliza el inicio de la Revolución francesa?', ['La toma de la Bastilla', 'La coronación de Napoleón', 'La ejecución de Luis XVI', 'La batalla de Waterloo'], 0, 'La Bastilla era una prisión que representaba el poder absoluto del rey.'],
      ['¿Qué imperio tuvo su capital en Constantinopla hasta 1453?', ['Persa', 'Mongol', 'Bizantino', 'Carolingio'], 2, 'Ese año la ciudad fue conquistada por los otomanos. Hoy es Estambul.']
    ],
    'Ciencia': [
      ['Las arañas son insectos.', VF, 1, 'Son arácnidos: tienen ocho patas, mientras que los insectos tienen seis.'],
      ['¿Cuál es el planeta más grande del sistema solar?', ['Júpiter', 'Saturno', 'Neptuno', 'La Tierra'], 0, 'Su diámetro es unas once veces el de la Tierra.'],
      ['¿Cuál es el símbolo químico del oro?', ['Ag', 'Or', 'Go', 'Au'], 3, 'Viene de «aurum», el nombre del oro en latín. Ag es la plata.'],
      ['¿Qué parte de la célula produce la mayor parte de su energía?', ['El núcleo', 'La mitocondria', 'El ribosoma'], 1, 'Las mitocondrias generan ATP, la molécula que la célula usa como energía.']
    ],
    'Arte y letras': [
      ['¿Quién pintó «La Gioconda»?', ['Leonardo da Vinci', 'Miguel Ángel', 'Rafael', 'Botticelli'], 0, 'También se la conoce como «Mona Lisa» y se exhibe en el Museo del Louvre.'],
      ['¿Quién escribió «Don Quijote de la Mancha»?', ['Lope de Vega', 'Francisco de Quevedo', 'Miguel de Cervantes'], 2, 'La primera parte se publicó en 1605 y la segunda en 1615.'],
      ['¿En qué museo se exhibe el «Guernica» de Picasso?', ['Museo del Prado', 'Museo Reina Sofía', 'Museo del Louvre', 'MoMA de Nueva York'], 1, 'Está en Madrid. Antes pasó décadas en el MoMA, hasta su regreso a España en 1981.'],
      ['¿Qué autor argentino publicó «Ficciones»?', ['Julio Cortázar', 'Ernesto Sabato', 'Adolfo Bioy Casares', 'Jorge Luis Borges'], 3, 'El libro es de 1944 e incluye «La biblioteca de Babel».']
    ]
  };

  DT.cargarEjemplos = function (config) {
    config.niveles = [100, 200, 300, 400].map((valor) => ({ id: DT.nuevoId('n'), valor }));
    config.preguntas = {};
    config.categorias = Object.keys(EJEMPLOS).map((nombre, i) => {
      const categoria = { id: DT.nuevoId('c'), nombre, color: DT.PALETA[i] };
      EJEMPLOS[nombre].forEach(([enunciado, opciones, correcta, explicacion], j) => {
        config.preguntas[DT.clave(categoria.id, config.niveles[j].id)] =
          { enunciado, opciones: opciones.slice(), correcta, explicacion };
      });
      return categoria;
    });
  };
})(window.DT);
