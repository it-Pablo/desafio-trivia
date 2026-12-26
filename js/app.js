/* Arranque: estado global, pantalla de carga y cambio entre panel y juego. */
window.DT = window.DT || {};
(function (DT) {
  'use strict';

  const DURACION_CARGA = 1700;
  const $panel = document.getElementById('panel');
  const $juego = document.getElementById('juego');
  let avisoGuardado = false;

  DT.app = {
    config: DT.storage.cargar(),

    guardar() {
      const ok = DT.storage.guardar(DT.app.config);
      DT.sonidos.configurar(DT.app.config.sonidos);
      if (!ok && !avisoGuardado) {
        avisoGuardado = true;
        DT.aviso('Este navegador no permite guardar datos. Exportá el CSV antes de cerrar la página.');
      }
    },

    reemplazarConfig(config) {
      DT.app.config = config;
      DT.app.guardar();
      DT.panel.render();
    },

    irAlJuego() {
      $panel.hidden = true;
      $juego.hidden = false;
      window.scrollTo(0, 0);
    },

    irAlPanel() {
      $juego.hidden = true;
      $panel.hidden = false;
      document.title = 'Desafío Trivia';
      DT.salirPantallaCompleta();
      DT.panel.render();
    }
  };

  function pantallaDeCarga() {
    const splash = document.getElementById('splash');
    let cerrada = false;
    const cerrar = (e) => {
      if (cerrada) return;
      cerrada = true;
      if (e && e.type === 'keydown') e.preventDefault();
      clearTimeout(reloj);
      document.removeEventListener('keydown', cerrar, true);
      splash.classList.add('splash-sale');
      setTimeout(() => splash.remove(), 400);
    };
    const reloj = setTimeout(cerrar, DURACION_CARGA);
    splash.addEventListener('pointerdown', cerrar);
    document.addEventListener('keydown', cerrar, true);
  }

  pantallaDeCarga();
  DT.sonidos.configurar(DT.app.config.sonidos);
  DT.panel.render();
  DT.tts.alCambiarVoces(() => DT.panel.actualizarVoces());
  window.addEventListener('pagehide', () => DT.tts.detener());
  window.addEventListener('beforeunload', (e) => {
    if (DT.juego.enCurso()) { e.preventDefault(); e.returnValue = ''; }
  });
})(window.DT);
