const STORAGE_KEY = "conteo_javas_v2";
const THEME_KEY = "conteo_javas_tema";
const PROFILE_KEY = "conteo_javas_perfil_v1";
const HISTORY_KEY = "conteo_javas_historial_v1";
const MAX_HISTORY = 3;

function fechaHoyIso() {
  return new Date().toISOString().slice(0, 10);
}

let estado = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null") || {
  fecha: fechaHoyIso(),
  codigos: {},
  ultimaEntrega: null
};

let perfil = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null") || {
  anotador: "",
  grupo: "",
  recientes: []
};

let historial = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
if (!Array.isArray(historial)) historial = [];

let codigoActivoModal = null;
let ordenarNumerico = false;

const metaJornadaEl = document.getElementById("metaJornada");
const btnTema = document.getElementById("btnTema");
const avisoFechaBox = document.getElementById("avisoFechaBox");
const avisoFechaTexto = document.getElementById("avisoFechaTexto");
const btnArchivarFecha = document.getElementById("btnArchivarFecha");

const btnPerfil = document.getElementById("btnPerfil");
const btnHistorial = document.getElementById("btnHistorial");
const btnImprimir = document.getElementById("btnImprimir");

const formEntrega = document.getElementById("formEntrega");
const inputCodigo = document.getElementById("inputCodigo");
const inputCantidad = document.getElementById("inputCantidad");
const inputBuscar = document.getElementById("inputBuscar");
const btnOrdenar = document.getElementById("btnOrdenar");
const listaCodigos = document.getElementById("listaCodigos");
const totalDiaEl = document.getElementById("totalDia");
const totalCodigosEl = document.getElementById("totalCodigos");
const ultimaBox = document.getElementById("ultimaEntregaBox");
const ultimaTexto = document.getElementById("ultimaTexto");
const btnDeshacerUltima = document.getElementById("btnDeshacerUltima");
const btnExportar = document.getElementById("btnExportar");
const btnArchivarCerrar = document.getElementById("btnArchivarCerrar");
const btnReiniciar = document.getElementById("btnReiniciar");

const modalPerfil = document.getElementById("modalPerfil");
const formPerfil = document.getElementById("formPerfil");
const inputAnotador = document.getElementById("inputAnotador");
const inputGrupo = document.getElementById("inputGrupo");
const chipsRecientes = document.getElementById("chipsRecientes");

const modalDetalle = document.getElementById("modalDetalle");
const modalTitulo = document.getElementById("modalTitulo");
const modalResumen = document.getElementById("modalResumen");
const modalTandas = document.getElementById("modalTandas");
const btnCerrarModal = document.getElementById("btnCerrarModal");
const btnDesbloquearEdicion = document.getElementById("btnDesbloquearEdicion");
const panelEdicion = document.getElementById("panelEdicion");
const btnQuitarUltimaTanda = document.getElementById("btnQuitarUltimaTanda");
const btnBorrarCodigo = document.getElementById("btnBorrarCodigo");

const modalHistorial = document.getElementById("modalHistorial");
const btnCerrarHistorial = document.getElementById("btnCerrarHistorial");
const listaHistorial = document.getElementById("listaHistorial");
const detalleHistorial = document.getElementById("detalleHistorial");
const vistaImpresion = document.getElementById("vistaImpresion");

function aplicarTema(tema) {
  const esClaro = tema === "claro";
  document.body.classList.toggle("tema-claro", esClaro);
  btnTema.textContent = esClaro ? "Modo oscuro" : "Modo claro";
  localStorage.setItem(THEME_KEY, esClaro ? "claro" : "oscuro");
}

function horaActual() {
  return new Date().toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });
}

function guardar() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
  localStorage.setItem(PROFILE_KEY, JSON.stringify(perfil));
  localStorage.setItem(HISTORY_KEY, JSON.stringify(historial));
}

function sumaTandas(entry) {
  return (entry?.tandas || []).reduce((acc, t) => acc + t.cantidad, 0);
}

function calcularTotalDia(codigosObj = estado.codigos) {
  return Object.values(codigosObj).reduce((acc, entry) => acc + sumaTandas(entry), 0);
}

function limpiarEntero(valor) {
  const limpio = String(valor || "").replace(/[^0-9]/g, "");
  return parseInt(limpio, 10);
}

function obtenerEntradasOrdenadas(codigosObj = estado.codigos) {
  const filtro = (inputBuscar.value || "").trim();

  return Object.entries(codigosObj)
    .filter(([codigo]) => !filtro || codigo.includes(filtro))
    .sort((a, b) => {
      if (ordenarNumerico) {
        return Number(a[0]) - Number(b[0]);
      }
      const ultimaA = a[1].tandas.at(-1);
      const ultimaB = b[1].tandas.at(-1);
      const tsDiff = (ultimaB?.ts || 0) - (ultimaA?.ts || 0);
      if (tsDiff !== 0) return tsDiff;
      const horaDiff = (ultimaB?.hora || "").localeCompare(ultimaA?.hora || "");
      if (horaDiff !== 0) return horaDiff;
      return Number(a[0]) - Number(b[0]);
    });
}

function archivarJornadaActual() {
  if (Object.keys(estado.codigos).length === 0) return;

  const registro = {
    fecha: estado.fecha,
    anotador: perfil.anotador || "Sin nombre",
    grupo: perfil.grupo || "Sin grupo",
    total: calcularTotalDia(estado.codigos),
    codigos: JSON.parse(JSON.stringify(estado.codigos))
  };

  historial = [registro, ...historial].slice(0, MAX_HISTORY);
  estado = { fecha: fechaHoyIso(), codigos: {}, ultimaEntrega: null };
  render();
}

function renderChipsRecientes() {
  chipsRecientes.innerHTML = "";
  (perfil.recientes || []).forEach((item) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip";
    btn.textContent = `${item.anotador} · Grupo ${item.grupo}`;
    btn.addEventListener("click", () => {
      inputAnotador.value = item.anotador;
      inputGrupo.value = item.grupo;
    });
    chipsRecientes.appendChild(btn);
  });
}

function abrirModalPerfil() {
  inputAnotador.value = perfil.anotador || "";
  inputGrupo.value = perfil.grupo || "";
  renderChipsRecientes();
  modalPerfil.showModal();
}

function render() {
  const firma = perfil.anotador && perfil.grupo
    ? `${perfil.anotador} · Grupo ${perfil.grupo}`
    : "Sin perfil";
  metaJornadaEl.textContent = `Jornada: ${estado.fecha} · ${firma}`;

  const hoy = fechaHoyIso();
  if (estado.fecha !== hoy && Object.keys(estado.codigos).length > 0) {
    avisoFechaTexto.textContent = `Tienes un conteo de ${estado.fecha} (${calcularTotalDia()} javas). Archívalo para iniciar ${hoy} limpio.`;
    avisoFechaBox.classList.remove("oculto");
  } else {
    avisoFechaBox.classList.add("oculto");
  }

  btnOrdenar.textContent = ordenarNumerico
    ? "Orden: Menor a mayor"
    : "Orden: Recientes (toca para menor a mayor)";

  const entradas = obtenerEntradasOrdenadas();
  listaCodigos.innerHTML = "";

  entradas.forEach(([codigo, entry]) => {
    const totalCodigo = sumaTandas(entry);
    const tandasTexto = entry.tandas.map((t) => t.cantidad).join(" + ");

    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "item";
    btn.innerHTML = `
      <div>
        <div class="item-codigo">Código ${codigo}</div>
        <div class="item-tandas">Tandas: ${tandasTexto || "0"} (toca para ver historial)</div>
      </div>
      <div class="item-total">${totalCodigo} javas</div>
    `;
    btn.addEventListener("click", () => abrirModal(codigo));
    li.appendChild(btn);
    listaCodigos.appendChild(li);
  });

  totalDiaEl.textContent = calcularTotalDia();
  totalCodigosEl.textContent = Object.keys(estado.codigos).length;

  if (estado.ultimaEntrega) {
    const u = estado.ultimaEntrega;
    ultimaTexto.textContent = `Código ${u.codigo}: +${u.cantidad} javas (${u.hora})`;
    ultimaBox.classList.remove("oculto");
  } else {
    ultimaBox.classList.add("oculto");
  }

  guardar();
}

function abrirModal(codigo) {
  const entry = estado.codigos[codigo];
  if (!entry) return;
  codigoActivoModal = codigo;

  const total = sumaTandas(entry);
  modalTitulo.textContent = `Código ${codigo}`;
  modalResumen.textContent = `Total acumulado: ${total} javas en ${entry.tandas.length} tanda(s).`;

  modalTandas.innerHTML = "";
  [...entry.tandas].reverse().forEach((t, i) => {
    const li = document.createElement("li");
    const num = entry.tandas.length - i;
    li.innerHTML = `<span>Tanda #${num} (${t.hora || "--:--"})</span><strong>+${t.cantidad} javas</strong>`;
    modalTandas.appendChild(li);
  });

  panelEdicion.classList.add("oculto");
  btnDesbloquearEdicion.classList.remove("oculto");
  modalDetalle.showModal();
}

function abrirHistorial() {
  listaHistorial.innerHTML = "";
  detalleHistorial.classList.add("oculto");
  detalleHistorial.innerHTML = "";

  if (historial.length === 0) {
    listaHistorial.innerHTML = `<p class="modal-resumen">Aún no hay jornadas archivadas.</p>`;
  } else {
    historial.forEach((dia) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "historial-item";
      btn.innerHTML = `<strong>${dia.fecha}</strong> · Grupo ${dia.grupo} · ${dia.anotador}<br><small>Total: ${dia.total} javas</small>`;
      btn.addEventListener("click", () => {
        const filas = Object.entries(dia.codigos || {})
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .map(([cod, entry]) => {
            const det = (entry.tandas || []).map((t) => `${t.cantidad}(${t.hora || "--:--"})`).join(", ");
            return `<li><strong>Cód. ${cod}:</strong> ${sumaTandas(entry)} javas — ${det}</li>`;
          })
          .join("");
        detalleHistorial.innerHTML = `<strong>Detalle ${dia.fecha} (Solo lectura)</strong><ul>${filas || "<li>Sin registros</li>"}</ul>`;
        detalleHistorial.classList.remove("oculto");
      });
      listaHistorial.appendChild(btn);
    });
  }

  modalHistorial.showModal();
}

function prepararImpresion() {
  const entradas = Object.entries(estado.codigos).sort((a, b) => Number(a[0]) - Number(b[0]));
  const filas = entradas
    .map(([cod, entry]) => {
      const det = (entry.tandas || []).map((t) => `${t.cantidad} (${t.hora || "--:--"})`).join(", ");
      return `<tr><td>${cod}</td><td>${sumaTandas(entry)}</td><td>${det}</td></tr>`;
    })
    .join("");

  vistaImpresion.innerHTML = `
    <h1>Informe de Conteo de Javas</h1>
    <p><strong>Fecha:</strong> ${estado.fecha} | <strong>Anotador:</strong> ${perfil.anotador || "-"} | <strong>Grupo:</strong> ${perfil.grupo || "-"}</p>
    <p><strong>Códigos:</strong> ${entradas.length} | <strong>Total día:</strong> ${calcularTotalDia()} javas</p>
    <table>
      <thead><tr><th>Código</th><th>Total</th><th>Tandas (hora)</th></tr></thead>
      <tbody>${filas || "<tr><td colspan='3'>Sin registros</td></tr>"}</tbody>
    </table>
  `;
  window.print();
}

formPerfil.addEventListener("submit", (e) => {
  e.preventDefault();
  const anotador = inputAnotador.value.trim();
  const grupo = String(limpiarEntero(inputGrupo.value) || "");
  if (!anotador || !grupo) return;

  perfil.anotador = anotador;
  perfil.grupo = grupo;
  perfil.recientes = [
    { anotador, grupo },
    ...(perfil.recientes || []).filter((r) => !(r.anotador === anotador && r.grupo === grupo))
  ].slice(0, MAX_HISTORY);

  guardar();
  modalPerfil.close();
  render();
  inputCodigo.focus();
});

btnPerfil.addEventListener("click", abrirModalPerfil);
btnHistorial.addEventListener("click", abrirHistorial);
btnCerrarHistorial.addEventListener("click", () => modalHistorial.close());
btnImprimir.addEventListener("click", prepararImpresion);

btnArchivarFecha.addEventListener("click", () => {
  archivarJornadaActual();
});

btnArchivarCerrar.addEventListener("click", () => {
  if (Object.keys(estado.codigos).length === 0) return;
  if (!confirm("¿Archivar este día en Días anteriores y empezar en cero?")) return;
  archivarJornadaActual();
});

btnTema.addEventListener("click", () => {
  const esClaro = document.body.classList.contains("tema-claro");
  aplicarTema(esClaro ? "oscuro" : "claro");
});

btnOrdenar.addEventListener("click", () => {
  ordenarNumerico = !ordenarNumerico;
  render();
});

formEntrega.addEventListener("submit", (e) => {
  e.preventDefault();
  const codigo = String(limpiarEntero(inputCodigo.value) || "");
  const cantidad = limpiarEntero(inputCantidad.value);
  if (!codigo || !cantidad || cantidad < 1) return;

  const hora = horaActual();
  const ts = Date.now();
  if (!estado.codigos[codigo]) {
    estado.codigos[codigo] = { tandas: [] };
  }
  estado.codigos[codigo].tandas.push({ cantidad, hora, ts });
  estado.ultimaEntrega = { codigo, cantidad, hora, ts };

  inputCodigo.value = "";
  inputCantidad.value = "";
  inputCodigo.focus();
  render();
});

btnDeshacerUltima.addEventListener("click", () => {
  const u = estado.ultimaEntrega;
  if (!u || !estado.codigos[u.codigo]) return;
  if (!confirm(`¿Deshacer la última entrega de Código ${u.codigo} (+${u.cantidad} javas)?`)) return;

  const tandas = estado.codigos[u.codigo].tandas;
  const idx = tandas.findIndex((t) => t.cantidad === u.cantidad && (!u.ts || t.ts === u.ts));
  if (idx !== -1) tandas.splice(idx, 1);
  else tandas.pop();
  if (tandas.length === 0) delete estado.codigos[u.codigo];

  estado.ultimaEntrega = null;
  render();
});

btnDesbloquearEdicion.addEventListener("click", () => {
  if (!confirm("¿Habilitar edición/borrado para este código ya registrado?")) return;
  panelEdicion.classList.remove("oculto");
  btnDesbloquearEdicion.classList.add("oculto");
});

btnQuitarUltimaTanda.addEventListener("click", () => {
  if (!codigoActivoModal || !estado.codigos[codigoActivoModal]) return;
  const tandas = estado.codigos[codigoActivoModal].tandas;
  const ultima = tandas.at(-1);
  if (!ultima) return;
  if (!confirm(`¿Quitar la última tanda (+${ultima.cantidad} javas) del Código ${codigoActivoModal}?`)) return;

  tandas.pop();
  if (tandas.length === 0) {
    delete estado.codigos[codigoActivoModal];
    modalDetalle.close();
  } else {
    abrirModal(codigoActivoModal);
  }
  estado.ultimaEntrega = null;
  render();
});

btnBorrarCodigo.addEventListener("click", () => {
  if (!codigoActivoModal || !estado.codigos[codigoActivoModal]) return;
  if (!confirm(`¿Borrar por completo el Código ${codigoActivoModal} y todas sus tandas?`)) return;

  delete estado.codigos[codigoActivoModal];
  if (estado.ultimaEntrega?.codigo === codigoActivoModal) estado.ultimaEntrega = null;
  modalDetalle.close();
  render();
});

btnCerrarModal.addEventListener("click", () => modalDetalle.close());
inputBuscar.addEventListener("input", render);

btnExportar.addEventListener("click", async () => {
  const entradas = obtenerEntradasOrdenadas();
  const lineas = [
    `Resumen javas (${estado.fecha}) - ${perfil.anotador || "Sin perfil"} | Grupo ${perfil.grupo || "-"}`,
    `Orden: ${ordenarNumerico ? "Menor a mayor" : "Recientes"}`
  ];
  let total = 0;

  entradas.forEach(([codigo, entry]) => {
    const sum = sumaTandas(entry);
    total += sum;
    const detalle = entry.tandas.map((t) => t.cantidad).join("+");
    lineas.push(`Cod ${codigo}: ${sum} (${detalle})`);
  });

  lineas.push(`TOTAL DIA: ${total}`);
  const texto = lineas.join("\n");

  try {
    await navigator.clipboard.writeText(texto);
    alert("Resumen copiado al portapapeles.");
  } catch {
    alert(texto);
  }
});

btnReiniciar.addEventListener("click", () => {
  if (Object.keys(estado.codigos).length === 0) return;
  if (!confirm("¿Seguro que quieres reiniciar todo el conteo del día SIN archivar?")) return;
  estado = { fecha: fechaHoyIso(), codigos: {}, ultimaEntrega: null };
  render();
});

aplicarTema(localStorage.getItem(THEME_KEY) || "oscuro");
render();
if (!perfil.anotador || !perfil.grupo) {
  abrirModalPerfil();
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}