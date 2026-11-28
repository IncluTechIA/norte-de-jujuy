/* ============================================================
   Sección «Turismo en números»: selector de indicador, barras que
   se animan al entrar en pantalla y tooltips con el valor exacto.

   Las cifras salen de estadisticas.json, embebido en la página como
   JSON. Si el navegador no ejecuta este script, queda tal cual la
   versión que arma Flask: barras, valores y tablas completas.
   ============================================================ */
(function () {
  "use strict";

  const seccion = document.getElementById("numeros");
  const datosEl = document.getElementById("numeros-datos");
  const lista = document.getElementById("barras-regiones");
  if (!seccion || !datosEl || !lista) return;

  let datos = null;
  try {
    datos = JSON.parse(datosEl.textContent);
  } catch (err) {
    return;
  }
  if (!datos || !Array.isArray(datos.regiones) || !datos.regiones.length) return;

  // Cada indicador: el campo de estadisticas.json que se dibuja, cómo se
  // formatea y, si la barra representa una parte del total provincial, de
  // qué total sale esa parte.
  const METRICAS = {
    pernoctaciones: { campo: "pernoctaciones", tipo: "miles", parte: "pernoctaciones" },
    viajeros: { campo: "viajeros", tipo: "miles", parte: "viajeros" },
    no_residentes_pct: { campo: "no_residentes_pct", tipo: "pct" },
    ocupacion_plazas: { campo: "ocupacion_plazas", tipo: "pct" }
  };

  const total = datos.total || {};
  const filas = Array.prototype.slice.call(lista.querySelectorAll("li[data-region]"));
  if (!filas.length) return;

  let metrica = "pernoctaciones";

  function enIngles() {
    return (document.documentElement.lang || "").slice(0, 2) === "en";
  }

  function numero(valor, decimales) {
    if (typeof valor !== "number" || !isFinite(valor)) return "—";
    const opciones = decimales
      ? { minimumFractionDigits: decimales, maximumFractionDigits: decimales }
      : {};
    return valor.toLocaleString(enIngles() ? "en-US" : "es-AR", opciones);
  }

  function valorDe(region, cfg) {
    const v = region[cfg.campo];
    return typeof v === "number" && isFinite(v) ? v : null;
  }

  function parteDe(region, cfg) {
    if (!cfg.parte) return null;
    const v = valorDe(region, cfg);
    const t = total[cfg.parte];
    if (v === null || typeof t !== "number" || !t) return null;
    return (v / t) * 100;
  }

  function ancho(region, cfg) {
    if (cfg.tipo === "pct") {
      const v = valorDe(region, cfg);
      return v === null ? 0 : Math.max(0, Math.min(100, v));
    }
    const parte = parteDe(region, cfg);
    return parte === null ? 0 : parte;
  }

  function principal(region, cfg) {
    const v = valorDe(region, cfg);
    if (v === null) return "—";
    return cfg.tipo === "pct" ? numero(v, 1) + " %" : numero(v);
  }

  function secundario(region, cfg) {
    const parte = parteDe(region, cfg);
    return parte === null ? null : numero(parte, 1) + " %";
  }

  function regionDe(fila) {
    return datos.regiones.filter(function (r) { return r.id === fila.dataset.region; })[0] || null;
  }

  // El tooltip se rearma siempre desde el DOM: así los nombres de región
  // siguen al idioma que elija la persona.
  function pintarTips() {
    const cfg = METRICAS[metrica];
    filas.forEach(function (fila) {
      const region = regionDe(fila);
      const nombre = fila.querySelector(".barra-nombre");
      if (!region || !nombre) return;
      const partes = [nombre.textContent.trim(), principal(region, cfg)];
      const extra = secundario(region, cfg);
      if (extra) partes.push(extra);
      fila.dataset.tip = partes.join(" · ");
    });
  }

  function pintar() {
    const cfg = METRICAS[metrica];
    filas.forEach(function (fila) {
      const region = regionDe(fila);
      if (!region) return;
      fila.style.setProperty("--p", ancho(region, cfg).toFixed(1) + "%");
      const caja = fila.querySelector(".barra-valor");
      const extra = secundario(region, cfg);
      if (caja) {
        caja.textContent = principal(region, cfg);
        if (extra) {
          const small = document.createElement("small");
          small.textContent = " " + extra;
          caja.appendChild(small);
        }
      }
    });
    pintarTips();
  }

  const botones = Array.prototype.slice.call(seccion.querySelectorAll(".num-tools [data-metrica]"));
  botones.forEach(function (boton) {
    boton.addEventListener("click", function () {
      const nueva = boton.dataset.metrica;
      if (!METRICAS[nueva] || METRICAS[nueva] === METRICAS[metrica]) return;
      metrica = nueva;
      botones.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b === boton));
      });
      pintar();
    });
  });

  // Tooltips y foco de teclado en el gráfico de noches por mes.
  Array.prototype.slice.call(document.querySelectorAll(".barras-mes li")).forEach(function (fila) {
    const nombre = fila.querySelector(".mes-nombre");
    const valor = fila.querySelector(".mes-valor");
    if (!nombre || !valor) return;
    fila.dataset.tip = nombre.textContent.trim() + " · " + valor.textContent.trim();
    fila.tabIndex = 0;
  });

  // Las barras arrancan en cero y crecen cuando la sección entra en pantalla.
  seccion.classList.add("js-anim");
  const mostrar = function () { seccion.classList.add("num-visible"); };
  if ("IntersectionObserver" in window) {
    const observador = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (!entrada.isIntersecting) return;
        mostrar();
        observador.disconnect();
      });
    }, { threshold: 0.15 });
    observador.observe(seccion);
  } else {
    mostrar();
  }

  // Al cambiar de idioma se reformatean los números y los tooltips.
  if ("MutationObserver" in window) {
    new MutationObserver(pintar).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["lang", "data-idioma"]
    });
    new MutationObserver(pintarTips).observe(lista, {
      childList: true,
      characterData: true,
      subtree: true
    });
  }

  pintar();
})();
