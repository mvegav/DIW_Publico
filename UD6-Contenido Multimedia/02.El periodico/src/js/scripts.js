const video = document.getElementById("video");
const lista = document.getElementById("lista-capitulos");

const archivoCapitulos = "assets/subtitles/chapters-es.vtt";

// Convierte el tiempo WebVTT a segundos
function convertirTiempo(tiempo) {
  const partes = tiempo.trim().split(":");

  if (partes.length === 3) {
    return (
      Number(partes[0]) * 3600 + Number(partes[1]) * 60 + Number(partes[2])
    );
  }

  return Number(partes[0]) * 60 + Number(partes[1]);
}

// Convierte segundos a mm:ss
function formatearTiempo(segundos) {
  const minutos = Math.floor(segundos / 60);
  const resto = Math.floor(segundos % 60);

  return `${minutos}:${String(resto).padStart(2, "0")}`;
}

// Realiza el salto al punto indicado
function saltarA(segundos) {
  function realizarSalto() {
    if (!Number.isFinite(video.duration)) {
      console.error("No se conoce la duración del vídeo.");
      return;
    }

    if (segundos > video.duration) {
      console.error("El capítulo supera la duración del vídeo.");
      return;
    }

    video.currentTime = segundos;

    video.play().catch((error) => {
      console.error("No se pudo iniciar la reproducción:", error);
    });
  }

  // Esperamos a que el vídeo cargue sus metadatos
  if (video.readyState >= 1) {
    realizarSalto();
  } else {
    video.addEventListener("loadedmetadata", realizarSalto, { once: true });

    video.load();
  }
}

// Carga los capítulos del archivo VTT
async function cargarCapitulos() {
  try {
    const respuesta = await fetch(archivoCapitulos);

    if (!respuesta.ok) {
      throw new Error(`Error HTTP: ${respuesta.status}`);
    }

    const contenido = await respuesta.text();

    const bloques = contenido
      .replace(/\r/g, "")
      .split(/\n\s*\n/)
      .filter((bloque) => bloque.trim() !== "");

    const capitulos = [];

    bloques.forEach((bloque) => {
      const lineas = bloque.trim().split("\n");

      const indiceTiempo = lineas.findIndex((linea) => linea.includes("-->"));

      if (indiceTiempo === -1) return;

      const tiempos = lineas[indiceTiempo].split("-->");

      const inicio = convertirTiempo(tiempos[0]);

      const titulo = lineas
        .slice(indiceTiempo + 1)
        .join(" ")
        .trim();

      if (!titulo || !Number.isFinite(inicio)) return;

      capitulos.push({
        inicio,
        titulo,
      });
    });

    capitulos.sort((a, b) => a.inicio - b.inicio);

    mostrarCapitulos(capitulos);
  } catch (error) {
    console.error("Error cargando capítulos:", error);
    lista.innerHTML = "<li>Error al cargar los capítulos.</li>";
  }
}

// Genera la lista de capítulos
function mostrarCapitulos(capitulos) {
  lista.innerHTML = "";

  capitulos.forEach((capitulo, indice) => {
    const li = document.createElement("li");
    const boton = document.createElement("button");

    boton.type = "button";

    boton.innerHTML = `
            <span class="tiempo">
                ${formatearTiempo(capitulo.inicio)}
            </span>
            ${capitulo.titulo}
        `;

    boton.addEventListener("click", () => {
      saltarA(capitulo.inicio);
      actualizarCapitulo(indice);
    });

    li.appendChild(boton);
    lista.appendChild(li);
  });

  // Detecta el capítulo durante la reproducción
  video.addEventListener("timeupdate", () => {
    let capituloActual = -1;

    capitulos.forEach((capitulo, indice) => {
      if (video.currentTime >= capitulo.inicio) {
        capituloActual = indice;
      }
    });

    actualizarCapitulo(capituloActual);
  });
}

// Resalta el capítulo activo
function actualizarCapitulo(indiceActivo) {
  const botones = lista.querySelectorAll("button");

  botones.forEach((boton, indice) => {
    boton.classList.toggle("activo", indice === indiceActivo);
  });
}

const botonCapitulos = document.getElementById("boton-capitulos");
const flecha = document.getElementById("flecha");

// Mostrar u ocultar los capítulos
botonCapitulos.addEventListener("click", () => {
  const listaOculta = lista.hidden;

  lista.hidden = !listaOculta;

  botonCapitulos.setAttribute("aria-expanded", listaOculta);

  flecha.textContent = listaOculta ? "▲" : "▼";
});

// Arranca la aplicación
cargarCapitulos();
