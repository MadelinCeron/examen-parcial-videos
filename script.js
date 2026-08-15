const API = "https://backvideo-hpevgdenh7hygvfm.canadacentral-01.azurewebsites.net";

let loadedVideos = [];
let currentVideo = null;
let session = readSession();

const $ = (id) => document.getElementById(id);

const els = {
  registerForm: $("registerForm"),
  regCarne: $("regCarne"),
  regNombre: $("regNombre"),
  regCorreo: $("regCorreo"),
  regPassword: $("regPassword"),
  registerMsg: $("registerMsg"),
  loginForm: $("loginForm"),
  loginUsuario: $("loginUsuario"),
  loginPassword: $("loginPassword"),
  loginMsg: $("loginMsg"),
  sessionText: $("sessionText"),
  logoutBtn: $("logoutBtn"),
  categorySelect: $("categorySelect"),
  searchInput: $("searchInput"),
  catalogMsg: $("catalogMsg"),
  videoGrid: $("videoGrid"),
  videoModal: $("videoModal"),
  closeModalBtn: $("closeModalBtn"),
  playerBox: $("playerBox"),
  modalCategory: $("modalCategory"),
  modalTitle: $("modalTitle"),
  modalDescription: $("modalDescription"),
  modalMeta: $("modalMeta"),
  likeBtn: $("likeBtn"),
  likeCount: $("likeCount"),
  accessHint: $("accessHint"),
  commentForm: $("commentForm"),
  commentText: $("commentText"),
  commentMsg: $("commentMsg"),
  commentsList: $("commentsList")
};

function readSession() {
  try {
    return JSON.parse(localStorage.getItem("videoCampusUser"));
  } catch {
    return null;
  }
}

function saveSession(user) {
  session = user;

  if (user) {
    localStorage.setItem("videoCampusUser", JSON.stringify(user));
  } else {
    localStorage.removeItem("videoCampusUser");
  }

  updateSessionUI();
}

function setMessage(element, text, ok = false) {
  element.textContent = text || "";
  element.classList.remove("msg-ok", "msg-error");

  if (text) {
    element.classList.add(ok ? "msg-ok" : "msg-error");
  }
}

async function apiFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers
  });

  const raw = await response.text();
  let data = null;

  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!response.ok) {
    const message =
      data?.mensaje ||
      data?.message ||
      data?.error ||
      data?.title ||
      (typeof data === "string"
        ? data
        : `Error HTTP ${response.status}`);

    throw new Error(message);
  }

  return data;
}

function arrayFrom(data, keys = []) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.$values)) return data.$values;

  for (const key of keys) {
    const value = data?.[key];

    if (Array.isArray(value)) return value;
    if (Array.isArray(value?.$values)) return value.$values;
  }

  if (data?.data) {
    return arrayFrom(data.data, keys);
  }

  return [];
}

function firstObject(data) {
  if (!data) return {};

  if (data.data && !Array.isArray(data.data)) {
    return data.data;
  }

  if (data.video) {
    return data.video;
  }

  return data;
}

function videoId(v) {
  return (
    v?.id ??
    v?.videoId ??
    v?.idVideo ??
    v?.video_id ??
    v?.Id ??
    v?.VideoId
  );
}

function videoTitle(v) {
  return (
    v?.titulo ??
    v?.title ??
    v?.nombre ??
    v?.Titulo ??
    "Video sin título"
  );
}

function videoDescription(v) {
  return (
    v?.descripcion ??
    v?.description ??
    v?.Descripcion ??
    "Sin descripción disponible."
  );
}

function videoDuration(v) {
  return (
    v?.duracion ??
    v?.duration ??
    v?.Duracion ??
    "Duración no indicada"
  );
}

function categoryName(v) {
  const c =
    v?.categoria ??
    v?.category ??
    v?.Categoria ??
    v?.nombreCategoria ??
    v?.categoriaNombre;

  if (!c) return "General";

  if (typeof c === "string") {
    return c;
  }

  return (
    c?.nombre ??
    c?.name ??
    c?.descripcion ??
    c?.Nombre ??
    "General"
  );
}

function posterUrl(v) {
  const value =
    v?.poster ??
    v?.posterUrl ??
    v?.urlPoster ??
    v?.imagen ??
    v?.miniatura ??
    v?.thumbnail ??
    v?.Poster;

  return absoluteUrl(value);
}

function videoUrl(v) {
  const value =
    v?.urlVideo ??
    v?.videoUrl ??
    v?.rutaVideo ??
    v?.archivo ??
    v?.url ??
    v?.video ??
    v?.UrlVideo;

  return absoluteUrl(value);
}

function absoluteUrl(value) {
  if (!value || typeof value !== "string") {
    return "";
  }

  if (/^(https?:|data:|blob:)/i.test(value)) {
    return value;
  }

  try {
    return new URL(value, `${API}/`).href;
  } catch {
    return value;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getStudentName(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "object") {
    return (
      value.nombre ??
      value.estudiante ??
      value.name ??
      value.Nombre ??
      value.Estudiante ??
      ""
    );
  }

  return "";
}

function updateSessionUI() {
  if (session) {
    const name =
      getStudentName(session.nombre) ||
      getStudentName(session.estudiante) ||
      session.carne ||
      session.usuario ||
      "Estudiante";

    els.sessionText.textContent = `Sesión: ${name}`;
    els.logoutBtn.classList.remove("hidden");
  } else {
    els.sessionText.textContent = "Modo visitante";
    els.logoutBtn.classList.add("hidden");
  }

  updateAccessControls();
}

function updateAccessControls() {
  const isLogged = Boolean(session);

  els.likeBtn.classList.toggle("locked", !isLogged);
  els.commentText.classList.toggle("locked", !isLogged);

  els.accessHint.textContent = isLogged
    ? "Interacciones habilitadas."
    : "🔒 Inicia sesión para dar Me gusta o comentar.";
}

function requireLogin() {
  if (!session) {
    alert("Debes iniciar sesión para usar esta función.");

    const authSection = document.getElementById("authSection");

    if (authSection) {
      authSection.scrollIntoView({
        behavior: "smooth"
      });
    }

    return false;
  }

  if (!session.carne) {
    alert("La interacción requiere el carné. Cierra sesión y vuelve a ingresar usando tu carné.");
    return false;
  }

  return true;
}

/* REGISTRO */

els.registerForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  setMessage(els.registerMsg, "");

  const carne = els.regCarne.value.trim();
  const estudiante = els.regNombre.value.trim();
  const correo = els.regCorreo.value.trim();
  const password = els.regPassword.value.trim();

  if (!/^\d{4}-\d{2}-\d{5}$/.test(carne)) {
    return setMessage(
      els.registerMsg,
      "Carné inválido. Usa el formato 0000-00-00000."
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return setMessage(
      els.registerMsg,
      "Ingresa un correo válido."
    );
  }

  if (!/^\d+$/.test(password)) {
    return setMessage(
      els.registerMsg,
      "El PIN debe tener solamente números, sin letras ni espacios."
    );
  }

  if (!estudiante) {
    return setMessage(
      els.registerMsg,
      "Escribe el nombre del estudiante."
    );
  }

  try {
    await apiFetch("/api/estudiantes/registrar", {
      method: "POST",
      body: JSON.stringify({
        carne,
        estudiante,
        correo,
        password
      })
    });

    setMessage(
      els.registerMsg,
      "Registro realizado correctamente. Ya puedes iniciar sesión.",
      true
    );

    els.loginUsuario.value = carne;
    els.loginPassword.value = password;
  } catch (error) {
    setMessage(
      els.registerMsg,
      `No se pudo registrar: ${error.message}`
    );
  }
});

/* LOGIN */

els.loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  setMessage(els.loginMsg, "");

  const usuario = els.loginUsuario.value.trim();
  const password = els.loginPassword.value.trim();

  if (!usuario || !password) {
    return setMessage(
      els.loginMsg,
      "Completa usuario y PIN."
    );
  }

  if (!/^\d+$/.test(password)) {
    return setMessage(
      els.loginMsg,
      "El PIN debe ser numérico."
    );
  }

  try {
    const data = await apiFetch("/api/login", {
      method: "POST",
      body: JSON.stringify({
        usuario,
        password
      })
    });

    const payload = firstObject(data);

    const studentObject =
      payload?.estudiante &&
      typeof payload.estudiante === "object"
        ? payload.estudiante
        : null;

    const carne =
      studentObject?.carne ??
      studentObject?.carnet ??
      studentObject?.Carne ??
      payload?.carne ??
      payload?.carnet ??
      payload?.Carne ??
      data?.carne ??
      data?.carnet ??
      (/^\d{4}-\d{2}-\d{5}$/.test(usuario)
        ? usuario
        : null);

    const nombre =
      getStudentName(studentObject) ||
      getStudentName(payload?.estudiante) ||
      payload?.nombre ||
      payload?.name ||
      data?.nombre ||
      "Estudiante";

    saveSession({
      carne,
      nombre,
      usuario
    });

    setMessage(
      els.loginMsg,
      "Inicio de sesión correcto.",
      true
    );
  } catch (error) {
    setMessage(
      els.loginMsg,
      `No se pudo iniciar sesión: ${error.message}`
    );
  }
});

/* CERRAR SESIÓN */

els.logoutBtn.addEventListener("click", () => {
  saveSession(null);

  setMessage(
    els.loginMsg,
    "Sesión cerrada.",
    true
  );
});

/* CATEGORÍAS */

async function loadCategories() {
  try {
    const data = await apiFetch("/api/videos/categorias");

    const categories = arrayFrom(
      data,
      ["categorias", "categories"]
    );

    fillCategories(categories);
  } catch (error) {
    console.warn(
      "No se cargaron categorías:",
      error.message
    );
  }
}

function fillCategories(categories) {
  const current = els.categorySelect.value;

  const names = [
    ...new Set(
      categories
        .map((c) => {
          if (typeof c === "string") {
            return c;
          }

          return (
            c?.nombre ??
            c?.name ??
            c?.categoria ??
            c?.Nombre ??
            ""
          );
        })
        .filter(Boolean)
    )
  ];

  els.categorySelect.innerHTML =
    '<option value="">Todas las categorías</option>' +
    names
      .map(
        (name) =>
          `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`
      )
      .join("");

  els.categorySelect.value = current;
}

/* VIDEOS */

async function loadVideos(category = "") {
  els.catalogMsg.textContent = "Cargando videos...";
  els.videoGrid.innerHTML = "";

  try {
    const path = category
      ? `/api/videos/categoria/${encodeURIComponent(category)}`
      : "/api/videos";

    const data = await apiFetch(path);

    loadedVideos = arrayFrom(
      data,
      ["videos", "items", "resultados"]
    );

    if (
      !category &&
      els.categorySelect.options.length <= 1
    ) {
      fillCategories(
        loadedVideos.map((v) =>
          categoryName(v)
        )
      );
    }

    applySearch();
  } catch (error) {
    els.catalogMsg.textContent =
      `No se pudo cargar el catálogo: ${error.message}`;
  }
}

/* BUSCADOR */

function applySearch() {
  const term =
    els.searchInput.value
      .trim()
      .toLowerCase();

  const filtered =
    loadedVideos.filter((v) =>
      videoTitle(v)
        .toLowerCase()
        .includes(term)
    );

  renderVideos(filtered);
}

/* MOSTRAR TARJETAS */

function renderVideos(videos) {
  if (!videos.length) {
    els.catalogMsg.textContent =
      "No hay videos que coincidan con el filtro.";

    els.videoGrid.innerHTML = "";
    return;
  }

  els.catalogMsg.textContent =
    `${videos.length} video(s) encontrado(s).`;

  els.videoGrid.innerHTML =
    videos
      .map((v) => {
        const id = videoId(v);
        const poster = posterUrl(v);

        return `
          <article class="video-card">

            <div class="poster-wrap">

              ${
                poster
                  ? `
                    <img
                      src="${escapeHtml(poster)}"
                      alt="Poster de ${escapeHtml(videoTitle(v))}"
                      onerror="this.parentElement.innerHTML='<div class=&quot;poster-fallback&quot;>▶</div>'"
                    >
                  `
                  : `
                    <div class="poster-fallback">▶</div>
                  `
              }

            </div>

            <div class="card-body">

              <span class="badge">
                ${escapeHtml(categoryName(v))}
              </span>

              <h3>
                ${escapeHtml(videoTitle(v))}
              </h3>

              <p>
                ${escapeHtml(videoDescription(v)).slice(0, 150)}
                ${videoDescription(v).length > 150 ? "..." : ""}
              </p>

              <div class="card-footer">

                <small class="muted">
                  ${escapeHtml(videoDuration(v))}
                </small>

                <button
                  class="btn btn-dark btn-small"
                  type="button"
                  data-video-id="${escapeHtml(id)}"
                >
                  Ver video
                </button>

              </div>

            </div>

          </article>
        `;
      })
      .join("");

  document
    .querySelectorAll("[data-video-id]")
    .forEach((button) => {
      button.addEventListener(
        "click",
        () =>
          openVideo(button.dataset.videoId)
      );
    });
}

els.categorySelect.addEventListener(
  "change",
  () => {
    loadVideos(
      els.categorySelect.value
    );
  }
);

els.searchInput.addEventListener(
  "input",
  applySearch
);

/* ABRIR VIDEO */

async function openVideo(id) {
  els.videoModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";

  els.playerBox.innerHTML = "Cargando video...";
  els.commentsList.innerHTML = "";

  setMessage(
    els.commentMsg,
    ""
  );

  try {
    const data = await apiFetch(
      `/api/videos/${encodeURIComponent(id)}`
    );

    currentVideo = firstObject(data);

    if (!videoId(currentVideo)) {
      const fallback =
        loadedVideos.find(
          (v) =>
            String(videoId(v)) ===
            String(id)
        );

      if (fallback) {
        currentVideo = {
          ...fallback,
          ...currentVideo
        };
      }
    }

    renderVideoDetail(currentVideo);
  } catch (error) {
    const fallback =
      loadedVideos.find(
        (v) =>
          String(videoId(v)) ===
          String(id)
      );

    if (fallback) {
      currentVideo = fallback;

      renderVideoDetail(fallback);

      setMessage(
        els.commentMsg,
        `Detalle limitado: ${error.message}`
      );
    } else {
      els.playerBox.innerHTML =
        `<p>No se pudo abrir el video: ${escapeHtml(error.message)}</p>`;
    }
  }
}

/* DETALLE DEL VIDEO */

function renderVideoDetail(v) {
  els.modalCategory.textContent =
    categoryName(v);

  els.modalTitle.textContent =
    videoTitle(v);

  els.modalDescription.textContent =
    videoDescription(v);

  els.modalMeta.textContent =
    `Duración: ${videoDuration(v)}`;

  const src = videoUrl(v);

  if (src) {
    els.playerBox.innerHTML = `
      <video
        controls
        preload="metadata"
        src="${escapeHtml(src)}"
      >
        Tu navegador no soporta video HTML5.
      </video>
    `;
  } else {
    els.playerBox.innerHTML =
      `<p>Este registro no incluye una URL de video reconocible.</p>`;
  }

  const likes =
    v?.cantidadLikes ??
    v?.totalLikes ??
    v?.likes ??
    v?.meGusta ??
    v?.likeCount ??
    "";

  els.likeCount.textContent =
    likes === ""
      ? ""
      : `(${likes})`;

  renderComments(
    extractComments(v)
  );

  updateAccessControls();
}

/* COMENTARIOS */

function extractComments(v) {
  return arrayFrom(
    v,
    [
      "comentarios",
      "comments",
      "Comentarios"
    ]
  );
}

function commentId(c) {
  return (
    c?.id ??
    c?.comentarioId ??
    c?.idComentario ??
    c?.Id ??
    c?.ComentarioId
  );
}

function commentText(c) {
  return (
    c?.texto ??
    c?.text ??
    c?.comentario ??
    c?.Texto ??
    ""
  );
}

function commentCarne(c) {
  return (
    c?.carne ??
    c?.carnet ??
    c?.autorCarne ??
    c?.estudiante?.carne ??
    c?.Carne ??
    ""
  );
}

function commentAuthor(c) {
  return (
    c?.estudiante?.nombre ??
    c?.estudiante ??
    c?.autor ??
    c?.nombre ??
    commentCarne(c) ??
    "Estudiante"
  );
}

function commentReplies(c) {
  return arrayFrom(
    c,
    [
      "respuestas",
      "replies",
      "Respuestas"
    ]
  );
}

function renderComments(comments) {
  if (!comments.length) {
    els.commentsList.innerHTML =
      '<p class="empty">Aún no hay comentarios visibles para este video.</p>';

    return;
  }

  els.commentsList.innerHTML =
    comments
      .map((c) => {
        const id =
          commentId(c);

        const authorCarne =
          commentCarne(c);

        const canDelete =
          Boolean(
            session?.carne &&
            authorCarne &&
            String(session.carne) ===
            String(authorCarne)
          );

        const replies =
          commentReplies(c);

        return `
          <article class="comment">

            <div class="comment-head">

              <strong>
                ${escapeHtml(commentAuthor(c))}
              </strong>

              <small class="muted">
                ${escapeHtml(authorCarne)}
              </small>

            </div>

            <p>
              ${escapeHtml(commentText(c))}
            </p>

            <div class="comment-actions">

              ${
                id
                  ? `
                    <button
                      class="btn btn-link btn-reply"
                      type="button"
                      data-reply-id="${escapeHtml(id)}"
                    >
                      Responder
                    </button>
                  `
                  : ""
              }

              ${
                canDelete && id
                  ? `
                    <button
                      class="btn btn-link btn-delete"
                      type="button"
                      data-delete-id="${escapeHtml(id)}"
                    >
                      Eliminar
                    </button>
                  `
                  : ""
              }

            </div>

            ${replies
              .map(
                (r) => `
                  <div class="reply">

                    <strong>
                      ${escapeHtml(commentAuthor(r))}
                    </strong>

                    <p>
                      ${escapeHtml(commentText(r))}
                    </p>

                  </div>
                `
              )
              .join("")}

          </article>
        `;
      })
      .join("");

  document
    .querySelectorAll("[data-reply-id]")
    .forEach((btn) => {
      btn.addEventListener(
        "click",
        () =>
          replyToComment(
            btn.dataset.replyId
          )
      );
    });

  document
    .querySelectorAll("[data-delete-id]")
    .forEach((btn) => {
      btn.addEventListener(
        "click",
        () =>
          deleteComment(
            btn.dataset.deleteId
          )
      );
    });
}

/* LIKE */

els.likeBtn.addEventListener(
  "click",
  async () => {
    if (
      !requireLogin() ||
      !currentVideo
    ) {
      return;
    }

    try {
      const data = await apiFetch(
        `/api/interaccionvideo/${encodeURIComponent(
          videoId(currentVideo)
        )}/like`,
        {
          method: "POST",

          body: JSON.stringify({
            carne: session.carne
          })
        }
      );

      const likes =
        data?.cantidadLikes ??
        data?.totalLikes ??
        data?.likes ??
        data?.likeCount;

      if (likes !== undefined) {
        els.likeCount.textContent =
          `(${likes})`;
      } else {
        await refreshCurrentVideo();
      }
    } catch (error) {
      alert(
        `No se pudo cambiar el Me gusta: ${error.message}`
      );
    }
  }
);

/* PUBLICAR COMENTARIO */

els.commentForm.addEventListener(
  "submit",
  async (e) => {
    e.preventDefault();

    if (
      !requireLogin() ||
      !currentVideo
    ) {
      return;
    }

    const texto =
      els.commentText.value.trim();

    if (!texto) {
      return setMessage(
        els.commentMsg,
        "Escribe un comentario antes de publicar."
      );
    }

    try {
      await apiFetch(
        `/api/interaccionvideo/${encodeURIComponent(
          videoId(currentVideo)
        )}/comentario`,
        {
          method: "POST",

          body: JSON.stringify({
            carne: session.carne,
            texto
          })
        }
      );

      els.commentText.value = "";

      setMessage(
        els.commentMsg,
        "Comentario publicado.",
        true
      );

      await refreshCurrentVideo();
    } catch (error) {
      setMessage(
        els.commentMsg,
        `No se pudo comentar: ${error.message}`
      );
    }
  }
);

/* RESPONDER */

async function replyToComment(id) {
  if (!requireLogin()) return;

  const texto = prompt(
    "Escribe tu respuesta:"
  );

  if (!texto?.trim()) {
    return;
  }

  try {
    await apiFetch(
      `/api/interaccionvideo/comentario/${encodeURIComponent(
        id
      )}/responder`,
      {
        method: "POST",

        body: JSON.stringify({
          carne: session.carne,
          texto: texto.trim()
        })
      }
    );

    await refreshCurrentVideo();
  } catch (error) {
    alert(
      `No se pudo responder: ${error.message}`
    );
  }
}

/* ELIMINAR COMENTARIO */

async function deleteComment(id) {
  if (!requireLogin()) return;

  if (
    !confirm(
      "¿Eliminar este comentario?"
    )
  ) {
    return;
  }

  try {
    await apiFetch(
      `/api/interaccionvideo/comentario/${encodeURIComponent(
        id
      )}?carne=${encodeURIComponent(
        session.carne
      )}`,
      {
        method: "DELETE"
      }
    );

    await refreshCurrentVideo();
  } catch (error) {
    alert(
      `No se pudo eliminar: ${error.message}`
    );
  }
}

/* REFRESCAR VIDEO */

async function refreshCurrentVideo() {
  if (!currentVideo) {
    return;
  }

  const id =
    videoId(currentVideo);

  try {
    const data = await apiFetch(
      `/api/videos/${encodeURIComponent(id)}`
    );

    currentVideo =
      firstObject(data);

    renderVideoDetail(
      currentVideo
    );
  } catch (error) {
    console.warn(
      "No se pudo refrescar el detalle:",
      error.message
    );
  }
}

/* CERRAR MODAL */

function closeModal() {
  els.videoModal.classList.add(
    "hidden"
  );

  document.body.style.overflow =
    "";

  els.playerBox.innerHTML = "";

  currentVideo = null;
}

els.closeModalBtn.addEventListener(
  "click",
  closeModal
);

els.videoModal.addEventListener(
  "click",
  (e) => {
    if (
      e.target === els.videoModal
    ) {
      closeModal();
    }
  }
);

document.addEventListener(
  "keydown",
  (e) => {
    if (
      e.key === "Escape" &&
      !els.videoModal.classList.contains(
        "hidden"
      )
    ) {
      closeModal();
    }
  }
);

/* INICIAR */

updateSessionUI();

/* Los videos se cargan siempre, incluso en modo visitante */
loadCategories();
loadVideos();