/* ============================================================
   Tablas de la EOH: ordenar por cualquier columna.

   Cada encabezado ordenable tiene un botón con data-col (el índice
   de la celda en la fila). Al pulsarlo se ordenan las filas del
   cuerpo y se marca la columna con aria-sort; la fila de totales
   vive en <tfoot>, así que no se mueve.

   Los números se leen del texto ya renderizado por Flask: en
   español el punto separa miles y la coma los decimales, y al
   cambiar a inglés idioma.js los invierte. Se respeta el idioma
   para no confundir 77.458 con 77,458.

   Sin este script las tablas quedan con el orden del servidor,
   completas y legibles.
   ============================================================ */
(function () {
  "use strict";

  const seccion = document.getElementById("numeros");
  if (!seccion) return;

  const tablas = Array.prototype.slice.call(seccion.querySelectorAll("table.tabla-numeros"));
  if (!tablas.length) return;

  function enIngles() {
    return (document.documentElement.lang || "").slice(0, 2) === "en";
  }

  // "77.458" -> 77458, "22,1 %" -> 22.1, "1,91 noches" -> 1.91, "—" -> NaN
  function aNumero(texto) {
    const limpio = String(texto || "").replace(/[^\d.,-]/g, "");
    if (!/\d/.test(limpio)) return NaN;
    if (enIngles()) return parseFloat(limpio.replace(/,/g, ""));
    return parseFloat(limpio.replace(/\./g, "").replace(",", "."));
  }

  function preparar(tabla) {
    const cuerpo = tabla.tBodies[0];
    if (!cuerpo) return;

    const filas = Array.prototype.slice.call(cuerpo.rows);
    const botones = Array.prototype.slice.call(tabla.querySelectorAll("thead .th-orden"));
    if (filas.length < 2 || !botones.length) return;

    let orden = null;

    function valorDe(fila, columna, esTexto) {
      const celda = fila.cells[columna];
      if (!celda) return esTexto ? "" : NaN;
      return esTexto ? celda.textContent.trim() : aNumero(celda.textContent);
    }

    function ordenar(columna, direccion) {
      const esTexto = columna === 0;
      const idioma = document.documentElement.lang || "es";
      const signo = direccion === "asc" ? 1 : -1;

      filas.sort(function (a, b) {
        const va = valorDe(a, columna, esTexto);
        const vb = valorDe(b, columna, esTexto);

        if (esTexto) return signo * va.localeCompare(vb, idioma);

        const sinA = isNaN(va);
        const sinB = isNaN(vb);
        if (sinA && sinB) return 0;
        if (sinA) return 1;          // las celdas vacías van siempre al final
        if (sinB) return -1;
        return signo * (va - vb);
      });

      filas.forEach(function (fila) { cuerpo.appendChild(fila); });
    }

    function marcar(columna, direccion) {
      botones.forEach(function (boton) {
        const th = boton.closest("th");
        if (!th) return;
        if (Number(boton.dataset.col) === columna) {
          th.setAttribute("aria-sort", direccion === "asc" ? "ascending" : "descending");
        } else {
          th.removeAttribute("aria-sort");
        }
      });
    }

    botones.forEach(function (boton) {
      boton.addEventListener("click", function () {
        const columna = Number(boton.dataset.col);
        const mismaColumna = orden && orden.columna === columna;
        const direccion = mismaColumna && orden.direccion === "asc" ? "desc" : "asc";
        orden = { columna: columna, direccion: direccion };
        ordenar(columna, direccion);
        marcar(columna, direccion);
      });
    });

    // Si se cambia de idioma, los nombres de región cambian y el orden
    // alfabético se rearma con las etiquetas nuevas.
    if ("MutationObserver" in window) {
      new MutationObserver(function () {
        if (orden && orden.columna === 0) ordenar(0, orden.direccion);
      }).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["lang", "data-idioma"]
      });
    }
  }

  tablas.forEach(preparar);
})();
