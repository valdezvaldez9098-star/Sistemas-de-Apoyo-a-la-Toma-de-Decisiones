/* ============================================================
   CarFinder - Lógica de la aplicación e interfaz
   ============================================================ */

let DB = loadDB();
let activeView = "inicio";
let modalCarId = null;

const filters = {
  q: "",
  category: "todas",
  brand: "todas",
  sort: "relevancia",
  maxPrice: 1300000
};

/* ---------- Utilidades ---------- */

function $(sel, root) { return (root || document).querySelector(sel); }
function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function money(n) {
  return "$" + Number(n).toLocaleString("es-MX");
}

function fmtKm(n) {
  return Number(n).toLocaleString("es-MX") + " km";
}

function initials(name) {
  return String(name || "?")
    .trim().split(/\s+/).slice(0, 2)
    .map(function (w) { return w.charAt(0).toUpperCase(); })
    .join("");
}

function currentUser() {
  return getCurrentUser(DB);
}

function hashStr(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

const PALETTES = [
  ["#0f766e", "#14b8a6"],
  ["#1e3a8a", "#3b82f6"],
  ["#7c2d12", "#ea580c"],
  ["#3730a3", "#6366f1"],
  ["#831843", "#db2777"],
  ["#134e4a", "#0d9488"],
  ["#3f3f46", "#71717a"],
  ["#713f12", "#ca8a04"]
];

/* Ilustración SVG de respaldo por auto (por si una foto no carga).
   Incluye marca, modelo, categoría y año. */
function carSvg(car) {
  const p = PALETTES[hashStr(car.brand + car.model) % PALETTES.length];
  const brand = escapeHtml(car.brand);
  const model = escapeHtml(car.model);
  const lbl = escapeHtml(car.category + " · " + car.year);
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">' +
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
    '<stop offset="0" stop-color="' + p[0] + '"/>' +
    '<stop offset="1" stop-color="' + p[1] + '"/></linearGradient></defs>' +
    '<rect width="640" height="400" fill="url(#g)"/>' +
    '<circle cx="540" cy="70" r="140" fill="rgba(255,255,255,0.08)"/>' +
    '<circle cx="90" cy="330" r="100" fill="rgba(255,255,255,0.06)"/>' +
    '<g fill="rgba(255,255,255,0.94)">' +
    '<path d="M96 246 q8 -52 58 -66 l52 -12 q64 -36 150 -32 q62 4 100 46 l30 34 q22 4 34 18 q14 18 12 36 l-6 22 q-4 14 -20 14 l-42 0 q-8 -42 -48 -42 q-40 0 -48 42 l-142 0 q-8 -42 -48 -42 q-40 0 -48 42 l-20 0 q-20 0 -18 -22 z"/>' +
    '</g>' +
    '<g fill="rgba(15,23,42,0.85)">' +
    '<circle cx="238" cy="302" r="34"/><circle cx="454" cy="302" r="34"/></g>' +
    '<g fill="rgba(255,255,255,0.92)">' +
    '<circle cx="238" cy="302" r="14"/><circle cx="454" cy="302" r="14"/></g>' +
    '<text x="40" y="70" font-family="Arial, sans-serif" font-size="30" font-weight="bold" fill="rgba(255,255,255,0.97)">' + brand + '</text>' +
    '<text x="40" y="104" font-family="Arial, sans-serif" font-size="22" fill="rgba(255,255,255,0.82)">' + model + '</text>' +
    '<rect x="40" y="332" width="200" height="40" rx="20" fill="rgba(255,255,255,0.16)"/>' +
    '<text x="60" y="358" font-family="Arial, sans-serif" font-size="16" fill="#ffffff">' + lbl + '</text>' +
    '</svg>';
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

/* Devuelve la foto real del auto (local) o, si no existe, el SVG. */
function carImage(car) {
  if (typeof CAR_IMAGES !== "undefined" && CAR_IMAGES[car.id] && CAR_IMAGES[car.id].url) {
    return CAR_IMAGES[car.id].url;
  }
  return carSvg(car);
}

/* Respaldo: si una foto local falla, se usa el SVG del auto. */
function imgFallback(img) {
  if (img.getAttribute("data-fallback-done")) return;
  img.setAttribute("data-fallback-done", "1");
  const car = (typeof CARS !== "undefined")
    ? CARS.find(function (c) { return c.id === img.getAttribute("data-car-id"); })
    : null;
  if (car) img.src = carSvg(car);
}
window.imgFallback = imgFallback;

/* Crédito de la fuente de la fotografía (Wikimedia Commons). */
function imageCredit(car) {
  const rec = (typeof CAR_IMAGES !== "undefined") ? CAR_IMAGES[car.id] : null;
  if (!rec) return "";
  let url;
  if (rec.file) {
    url = "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(rec.file);
  } else {
    url = "https://en.wikipedia.org/wiki/" + encodeURIComponent(String(rec.source).replace(/ /g, "_"));
  }
  return '<p class="img-credit">Foto: <a href="' + url +
    '" target="_blank" rel="noopener">Wikimedia Commons</a></p>';
}

function starsHtml(value, showValue) {
  const rounded = Math.round(value * 2) / 2;
  let html = '<span class="stars">';
  for (let i = 1; i <= 5; i++) {
    let cls = "star";
    if (rounded >= i) cls += " full";
    else if (rounded >= i - 0.5) cls += " half";
    html += '<span class="' + cls + '">★</span>';
  }
  html += "</span>";
  if (showValue && value > 0) {
    html += '<span class="rating-value">' + value.toFixed(1) + "</span>";
  }
  return html;
}

/* ---------- Render: tarjetas de auto ---------- */

function carCard(car, opts) {
  opts = opts || {};
  const stats = carRatingStats(DB, car.id);
  let badge = "";
  if (opts.badge) badge = '<span class="reco-badge">' + escapeHtml(opts.badge) + "</span>";

  let scoreLine = "";
  if (opts.score != null) {
    scoreLine = '<div class="reco-score">Afinidad estimada <strong>' +
      opts.score.toFixed(1) + " / 5</strong></div>";
  }
  let reasonLine = "";
  if (opts.reason) {
    reasonLine = '<p class="reco-reason">' + escapeHtml(opts.reason) + "</p>";
  }

  return '' +
    '<article class="car-card" data-car="' + car.id + '" tabindex="0" role="button">' +
      '<div class="car-thumb">' +
        '<img src="' + carImage(car) + '" data-car-id="' + car.id + '" onerror="imgFallback(this)" alt="' + escapeHtml(car.title) + '" loading="lazy" />' +
        '<span class="cat-badge">' + escapeHtml(car.category) + "</span>" +
        badge +
      "</div>" +
      '<div class="car-body">' +
        "<h3>" + escapeHtml(car.title) + "</h3>" +
        '<div class="car-meta">' + car.year + " · " + fmtKm(car.km) + " · " + escapeHtml(car.transmission) + "</div>" +
        '<div class="rating-row">' + starsHtml(stats.average, false) +
          '<span class="rating-count">' + (stats.count ? stats.average.toFixed(1) + " (" + stats.count + ")" : "Sin calificaciones") + "</span>" +
        "</div>" +
        reasonLine +
        scoreLine +
        '<div class="car-foot">' +
          '<span class="price">' + money(car.price) + "</span>" +
          '<span class="link-detail">Ver detalle →</span>' +
        "</div>" +
      "</div>" +
    "</article>";
}

/* ---------- Render: header / usuario ---------- */

function renderUserArea() {
  const area = $("#userArea");
  const user = currentUser();
  if (user) {
    area.innerHTML =
      '<div class="user-chip" title="' + escapeHtml(user.name) + '">' +
        '<span class="avatar-sm">' + escapeHtml(initials(user.name)) + "</span>" +
        '<span class="user-name">' + escapeHtml(user.name) + "</span>" +
      "</div>" +
      '<button class="btn btn-ghost btn-sm" id="logoutBtn">Salir</button>';
  } else {
    area.innerHTML =
      '<button class="btn btn-primary btn-sm" id="loginBtn">Ingresar / Registrarse</button>';
  }
}

/* ---------- Render: inicio ---------- */

function renderHero() {
  const stats = $("#heroStats");
  if (stats) {
    stats.innerHTML =
      '<div class="stat"><strong>' + DB.cars.length + "</strong><span>autos</span></div>" +
      '<div class="stat"><strong>' + DB.users.filter(function (u) { return u.simulated; }).length + "</strong><span>usuarios simulados</span></div>" +
      '<div class="stat"><strong>' + CATEGORIES.length + "</strong><span>categorías</span></div>";
  }
  const art = $("#heroCarArt");
  if (art) {
    const car = DB.cars.find(function (c) { return c.model === "718 Cayman"; }) || DB.cars[0];
    art.innerHTML = '<img src="' + carImage(car) + '" data-car-id="' + car.id + '" onerror="imgFallback(this)" alt="' + escapeHtml(car.title) + '" />';
  }
}

function renderHome() {
  const ranked = DB.cars.map(function (c) {
    const s = carRatingStats(DB, c.id);
    const p = carPopularity(DB, c.id);
    return { car: c, value: s.average * 0.7 + Math.min(p, 24) * 0.15 };
  }).sort(function (a, b) { return b.value - a.value; });

  $("#homePopular").innerHTML = ranked.slice(0, 8)
    .map(function (r) { return carCard(r.car, {}); }).join("");
}

/* ---------- Render: catálogo ---------- */

function populateFilters() {
  const cat = $("#categoryFilter");
  cat.innerHTML = '<option value="todas">Todas</option>' +
    CATEGORIES.map(function (c) { return '<option value="' + c + '">' + c + "</option>"; }).join("");

  const brands = [];
  DB.cars.forEach(function (c) { if (brands.indexOf(c.brand) === -1) brands.push(c.brand); });
  brands.sort();
  const bf = $("#brandFilter");
  bf.innerHTML = '<option value="todas">Todas</option>' +
    brands.map(function (b) { return '<option value="' + escapeHtml(b) + '">' + escapeHtml(b) + "</option>"; }).join("");

  const range = $("#priceRange");
  range.max = 1300000;
  range.value = 1300000;
  $("#priceLabel").textContent = money(1300000);
}

function getFilteredCars() {
  const q = filters.q.trim().toLowerCase();
  let list = DB.cars.filter(function (c) {
    if (filters.category !== "todas" && c.category !== filters.category) return false;
    if (filters.brand !== "todas" && c.brand !== filters.brand) return false;
    if (c.price > filters.maxPrice) return false;
    if (q) {
      const hay = (c.title + " " + c.description + " " + c.brand + " " + c.model + " " + c.category).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  });

  if (filters.sort === "precio-asc") list.sort(function (a, b) { return a.price - b.price; });
  else if (filters.sort === "precio-desc") list.sort(function (a, b) { return b.price - a.price; });
  else if (filters.sort === "anio-desc") list.sort(function (a, b) { return b.year - a.year; });
  else if (filters.sort === "km-asc") list.sort(function (a, b) { return a.km - b.km; });
  else {
    list.sort(function (a, b) {
      const sa = carRatingStats(DB, a.id);
      const sb = carRatingStats(DB, b.id);
      if (sb.average !== sa.average) return sb.average - sa.average;
      return carPopularity(DB, b.id) - carPopularity(DB, a.id);
    });
  }
  return list;
}

function renderCatalog() {
  const list = getFilteredCars();
  $("#catalogCount").textContent =
    "Mostrando " + list.length + " de " + DB.cars.length + " autos";
  const grid = $("#catalogGrid");
  if (!list.length) {
    grid.innerHTML = '<div class="empty-state">No hay autos que coincidan con tu búsqueda. Prueba con otros filtros.</div>';
    return;
  }
  grid.innerHTML = list.map(function (c) { return carCard(c, {}); }).join("");
}

/* ---------- Render: recomendaciones ---------- */

function renderRecommendations() {
  const user = currentUser();
  const header = $("#recoHeader");
  const grid = $("#recoGrid");
  const panel = $("#simPanel");

  if (!user) {
    header.innerHTML =
      '<div class="section-head"><div>' +
        "<h2>Recomendaciones</h2>" +
        '<p class="muted">Regístrate y elige tus categorías para recibir recomendaciones personalizadas desde el primer momento.</p>' +
      '</div><button class="btn btn-primary" id="recoRegister">Crear cuenta</button></div>';
    grid.innerHTML = recommendCars(DB, null, 12)
      .map(function (r) { return carCard(r.car, { badge: "Popular" }); }).join("");
    panel.innerHTML =
      '<div class="side-card">' +
        "<h3>¿Cómo personalizar?</h3>" +
        '<p class="muted">Crea una cuenta gratuita, indica tus categorías favoritas y empieza a ver recomendaciones hechas para ti.</p>' +
        '<button class="btn btn-primary btn-block" id="recoRegister2">Registrarme</button>' +
      "</div>";
    return;
  }

  const signals = userScoreVector(user);
  const realCount = Object.keys(signals).length;
  const modeLabel = realCount >= 2
    ? "Motor activo: similitud del coseno ajustado"
    : "Arranque en frío: recomendaciones por categorías";

  header.innerHTML =
    '<div class="section-head"><div>' +
      '<h2>Recomendado para ' + escapeHtml(user.name) + "</h2>" +
      '<p class="muted">' + modeLabel + ". Tus recomendaciones se actualizan con cada interacción.</p>" +
      '<div class="chip-row">' +
        (user.preferences || []).map(function (p) {
          return '<span class="chip">' + escapeHtml(p) + "</span>";
        }).join("") +
      "</div>" +
    "</div></div>";

  const recos = recommendCars(DB, user, 12);
  grid.innerHTML = recos.map(function (r) {
    return carCard(r.car, { badge: "Para ti", reason: r.reason, score: r.score });
  }).join("");

  renderSimilarityPanel(user, panel);
}

function renderSimilarityPanel(user, panel) {
  const sims = userSimilarity(DB, user, 6);
  const signals = userScoreVector(user);
  const realCount = Object.keys(signals).length;

  let rated = 0, favs = 0, bought = 0;
  if (user.ratings) rated = Object.keys(user.ratings).length;
  if (user.events) {
    Object.keys(user.events).forEach(function (id) {
      if (user.events[id].favorite) favs += 1;
      if (user.events[id].purchased) bought += 1;
    });
  }

  const usingCategories = realCount < 2;

  const rows = sims.map(function (s) {
    const pct = Math.round(s.similarity * 100);
    return '' +
      '<div class="sim-row">' +
        '<span class="avatar-sm">' + escapeHtml(initials(s.user.name)) + "</span>" +
        '<div class="sim-info">' +
          '<div class="sim-top"><strong>' + escapeHtml(s.user.name) + "</strong>" +
            "<span>" + pct + "%</span></div>" +
          '<div class="sim-bar"><span style="width:' + pct + '%"></span></div>' +
          '<div class="sim-note">' + (s.method === "pearson"
            ? s.common + " autos calificados en común"
            : "Afinidad por categorías de interés") + "</div>" +
        "</div>" +
      "</div>";
  }).join("");

  panel.innerHTML =
    '<div class="side-card">' +
      "<h3>Usuarios parecidos a ti</h3>" +
      '<p class="muted small">' + (usingCategories
        ? "Aún con pocas interacciones: se compara tu afinidad por categorías."
        : "Correlación (Pearson) sobre los autos que han calificado en común.") + "</p>" +
      '<div class="sim-list">' + rows + "</div>" +
    "</div>" +
    '<div class="side-card">' +
      "<h3>Tu actividad</h3>" +
      '<div class="activity-grid">' +
        '<div class="activity"><strong>' + rated + "</strong><span>calificados</span></div>" +
        '<div class="activity"><strong>' + favs + "</strong><span>favoritos</span></div>" +
        '<div class="activity"><strong>' + bought + "</strong><span>comprados</span></div>" +
      "</div>" +
      '<button class="btn btn-ghost btn-sm btn-block" data-view="catalogo">Seguir explorando</button>' +
    "</div>";
}

/* ---------- Render: datos en vivo dentro del módulo del método ---------- */

function renderMethodLive() {
  const box = $("#methodLive");
  if (!box) return;
  const user = currentUser();

  if (!user) {
    box.innerHTML =
      '<div class="callout">' +
        "Crea una cuenta o inicia sesión para ver aquí tus calificaciones y tu similitud " +
        'con otros usuarios. <button class="btn btn-primary btn-sm" id="methodRegister">Crear cuenta</button>' +
      "</div>";
    return;
  }

  const ratedIds = Object.keys(user.ratings || {});
  let rows;
  if (!ratedIds.length) {
    rows = '<tr><td colspan="3" class="muted">Aún no has calificado autos con estrellas. ' +
      "Abre un auto del catálogo y califícalo de 1 a 5.</td></tr>";
  } else {
    rows = ratedIds.map(function (id) {
      const car = getCar(DB, id);
      if (!car) return "";
      const v = user.ratings[id];
      return "<tr><td>" + escapeHtml(car.title) + "</td>" +
        "<td>" + starsHtml(v, false) + "</td>" +
        "<td><strong>" + v + " / 5</strong></td></tr>";
    }).join("");
  }

  box.innerHTML =
    '<div class="reco-layout">' +
      '<div><div class="side-card">' +
        "<h3>Calificaciones de los ítems</h3>" +
        '<p class="muted small">Calificaciones explícitas que has registrado con estrellas. ' +
          "También cuentan las interacciones implícitas: ver (2.5), guardar (4) y comprar (5).</p>" +
        '<div class="table-wrap"><table class="data-table">' +
          "<thead><tr><th>Auto</th><th>Estrellas</th><th>Puntaje</th></tr></thead>" +
          "<tbody>" + rows + "</tbody>" +
        "</table></div>" +
      "</div></div>" +
      '<aside class="side-panel" id="methodSimPanel"></aside>' +
    "</div>";

  renderSimilarityPanel(user, $("#methodSimPanel"));
}

/* ---------- Render: detalle del auto ---------- */

function renderCarModal() {
  const car = getCar(DB, modalCarId);
  if (!car) return;
  const stats = carRatingStats(DB, car.id);
  const pop = carPopularity(DB, car.id);
  const user = currentUser();
  const sims = similarCars(DB, car.id, 3);

  let interaction = "";
  if (user) {
    const myRating = user.ratings && user.ratings[car.id];
    const ev = (user.events && user.events[car.id]) || {};
    const isFav = !!ev.favorite;
    const isBought = !!ev.purchased;

    let stars = "";
    for (let i = 1; i <= 5; i++) {
      stars += '<button type="button" class="rate-star' + (myRating && i <= myRating ? " on" : "") +
        '" data-action="rate" data-value="' + i + '" aria-label="Calificar con ' + i + '">★</button>';
    }

    interaction =
      '<div class="interaction">' +
        '<h4>Tu calificación</h4>' +
        '<div class="rate-stars" data-car="' + car.id + '">' + stars +
          (myRating ? '<button type="button" class="btn btn-ghost btn-xs" data-action="clear-rate">Quitar</button>' : "") +
        "</div>" +
        '<div class="interaction-actions">' +
          '<button type="button" class="btn ' + (isFav ? "btn-primary" : "btn-ghost") + '" data-action="favorite">' +
            (isFav ? "★ Guardado" : "☆ Guardar") + "</button>" +
          '<button type="button" class="btn ' + (isBought ? "btn-primary" : "btn-ghost") + '" data-action="purchase"' +
            (isBought ? " disabled" : "") + ">" +
            (isBought ? "✓ Comprado" : "Comprar") + "</button>" +
        "</div>" +
        (isBought ? '<p class="tiny-note">Ya marcaste este auto como comprado. ¡Buen gusto!</p>' : "") +
      "</div>";
  } else {
    interaction =
      '<div class="interaction interaction-guest">' +
        "<h4>¿Te interesa este auto?</h4>" +
        '<p class="muted">Crea una cuenta para calificarlo, guardarlo y mejorar tus recomendaciones.</p>' +
        '<button type="button" class="btn btn-primary" data-action="register">Crear cuenta</button>' +
      "</div>";
  }

  const spec =
    '<div class="spec-grid">' +
      '<div class="spec"><span>Año</span><strong>' + car.year + "</strong></div>" +
      '<div class="spec"><span>Kilometraje</span><strong>' + fmtKm(car.km) + "</strong></div>" +
      '<div class="spec"><span>Transmisión</span><strong>' + escapeHtml(car.transmission) + "</strong></div>" +
      '<div class="spec"><span>Combustible</span><strong>' + escapeHtml(car.fuel) + "</strong></div>" +
      '<div class="spec"><span>Categoría</span><strong>' + escapeHtml(car.category) + "</strong></div>" +
      '<div class="spec"><span>Popularidad</span><strong>' + pop + " interacciones</strong></div>" +
    "</div>";

  const similarHtml = sims.length
    ? '<h4 class="similar-title">Autos parecidos</h4><div class="mini-grid">' +
        sims.map(function (s) {
          return '<div class="mini-car" data-car="' + s.car.id + '" role="button" tabindex="0">' +
            '<img src="' + carImage(s.car) + '" data-car-id="' + s.car.id + '" onerror="imgFallback(this)" alt="' + escapeHtml(s.car.title) + '" />' +
            '<div><strong>' + escapeHtml(s.car.title) + "</strong>" +
            '<span>' + money(s.car.price) + "</span></div></div>";
        }).join("") + "</div>"
    : "";

  $("#carModalBody").innerHTML =
    '<div class="detail">' +
      '<div class="detail-media"><img src="' + carImage(car) + '" data-car-id="' + car.id + '" onerror="imgFallback(this)" alt="' + escapeHtml(car.title) + '" />' +
        '<span class="cat-badge">' + escapeHtml(car.category) + "</span></div>" +
      '<div class="detail-info">' +
        '<span class="pill small">' + escapeHtml(car.brand) + "</span>" +
        '<h2 id="carModalTitle">' + escapeHtml(car.title) + "</h2>" +
        '<div class="rating-row">' + starsHtml(stats.average, false) +
          '<span class="rating-count">' + (stats.count ? stats.average.toFixed(1) + " · " + stats.count + " calificaciones" : "Sin calificaciones todavía") + "</span>" +
        "</div>" +
        '<div class="detail-price">' + money(car.price) + "</div>" +
        '<p class="detail-desc">' + escapeHtml(car.description) + "</p>" +
        spec +
        imageCredit(car) +
        interaction +
        similarHtml +
      "</div>" +
    "</div>";
}

/* ---------- Navegación / modales ---------- */

const VIEWS = ["inicio", "catalogo", "recomendaciones", "metodo", "acerca"];

function showView(name) {
  if (VIEWS.indexOf(name) === -1) name = "inicio";
  activeView = name;
  VIEWS.forEach(function (v) {
    const el = $("#view-" + v);
    if (el) el.classList.toggle("hidden", v !== name);
  });
  $all(".nav-link").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-view") === name);
  });
  $("#mainNav").classList.remove("open");

  if (name === "catalogo") renderCatalog();
  if (name === "recomendaciones") renderRecommendations();
  if (name === "metodo") renderMethodLive();
  if (name === "inicio") renderHome();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openModal(id) {
  const m = $("#" + id);
  if (!m) return;
  m.classList.add("open");
  m.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
}

function closeModal(id) {
  const m = $("#" + id);
  if (!m) return;
  m.classList.remove("open");
  m.setAttribute("aria-hidden", "true");
  if (!$(".modal.open")) document.body.classList.remove("modal-open");
}

function openCar(id) {
  modalCarId = id;
  const user = currentUser();
  if (user) {
    logEvent(DB, user.id, id, "view");
  }
  renderCarModal();
  openModal("carModal");
  if (user) refreshAfterInteraction();
}

function openAuth() {
  $("#authError").textContent = "";
  $("#authName").value = "";
  $all("#authCategories input").forEach(function (i) { i.checked = false; });
  openModal("authModal");
  setTimeout(function () { $("#authName").focus(); }, 60);
}

function showToast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(function () { t.classList.remove("show"); }, 2800);
}

function refreshAfterInteraction() {
  renderUserArea();
  if (activeView === "recomendaciones") renderRecommendations();
  if (activeView === "metodo") renderMethodLive();
  if (activeView === "inicio") renderHome();
  if ($("#carModal").classList.contains("open")) renderCarModal();
}

/* ---------- Registro ---------- */

function buildAuthCategories() {
  $("#authCategories").innerHTML = CATEGORIES.map(function (c) {
    return '<label class="checkbox"><input type="checkbox" value="' + c + '" /> <span>' + c + "</span></label>";
  }).join("");
}

function handleAuthSubmit(e) {
  e.preventDefault();
  const name = $("#authName").value.trim();
  const prefs = $all("#authCategories input:checked").map(function (i) { return i.value; });
  const err = $("#authError");

  if (name.length < 2) {
    err.textContent = "Escribe tu nombre (mínimo 2 caracteres).";
    return;
  }
  if (prefs.length === 0) {
    err.textContent = "Elige al menos una categoría de interés.";
    return;
  }

  registerUser(DB, name, prefs);
  closeModal("authModal");
  closeModal("carModal");
  renderUserArea();
  showView("recomendaciones");
  showToast("¡Bienvenido, " + name + "! Estas son tus recomendaciones iniciales.");
}

/* ---------- Eventos ---------- */

function bindEvents() {
  document.addEventListener("click", function (e) {
    const closeBtn = e.target.closest("[data-close]");
    if (closeBtn) {
      closeModal(closeBtn.getAttribute("data-close"));
      return;
    }

    const navBtn = e.target.closest("[data-view]");
    if (navBtn) {
      e.preventDefault();
      showView(navBtn.getAttribute("data-view"));
      return;
    }

    const card = e.target.closest(".car-card[data-car], .mini-car[data-car]");
    if (card) {
      openCar(card.getAttribute("data-car"));
      return;
    }

    const login = e.target.closest("#loginBtn");
    if (login) { openAuth(); return; }

    const heroReg = e.target.closest("#heroRegister");
    if (heroReg) { openAuth(); return; }

    const recoReg = e.target.closest("#recoRegister, #recoRegister2");
    if (recoReg) { openAuth(); return; }

    const methodReg = e.target.closest("#methodRegister");
    if (methodReg) { openAuth(); return; }

    const logout = e.target.closest("#logoutBtn");
    if (logout) {
      DB.currentUserId = null;
      saveDB(DB);
      renderUserArea();
      refreshAfterInteraction();
      showToast("Sesión cerrada.");
      return;
    }

    const reset = e.target.closest("#resetDB");
    if (reset) {
      if (confirm("¿Reiniciar todos los datos de demostración? Se borrarán las cuentas y las interacciones creadas en este navegador.")) {
        resetDB();
        DB = loadDB();
        renderAll();
        showView("inicio");
        showToast("Datos de demostración reiniciados.");
      }
      return;
    }

    const del = e.target.closest("#deleteAccount");
    if (del) {
      const user = currentUser();
      if (!user) { showToast("No hay una cuenta activa."); return; }
      if (confirm("¿Eliminar tu cuenta '" + user.name + "'? Esta acción no se puede deshacer.")) {
        deleteUser(DB, user.id);
        renderAll();
        showView("inicio");
        showToast("Cuenta eliminada.");
      }
      return;
    }

    const navToggle = e.target.closest("#navToggle");
    if (navToggle) {
      $("#mainNav").classList.toggle("open");
      return;
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      $all(".modal.open").forEach(function (m) { closeModal(m.id); });
    }
    if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("car-card")) {
      openCar(e.target.getAttribute("data-car"));
    }
  });

  $("#authForm").addEventListener("submit", handleAuthSubmit);

  $("#searchInput").addEventListener("input", function (e) {
    filters.q = e.target.value;
    renderCatalog();
  });
  $("#categoryFilter").addEventListener("change", function (e) {
    filters.category = e.target.value;
    renderCatalog();
  });
  $("#brandFilter").addEventListener("change", function (e) {
    filters.brand = e.target.value;
    renderCatalog();
  });
  $("#sortSelect").addEventListener("change", function (e) {
    filters.sort = e.target.value;
    renderCatalog();
  });
  $("#priceRange").addEventListener("input", function (e) {
    filters.maxPrice = Number(e.target.value);
    $("#priceLabel").textContent = money(filters.maxPrice);
    renderCatalog();
  });
  $("#clearFilters").addEventListener("click", function () {
    filters.q = ""; filters.category = "todas"; filters.brand = "todas";
    filters.sort = "relevancia"; filters.maxPrice = 1300000;
    $("#searchInput").value = "";
    $("#categoryFilter").value = "todas";
    $("#brandFilter").value = "todas";
    $("#sortSelect").value = "relevancia";
    $("#priceRange").value = 1300000;
    $("#priceLabel").textContent = money(1300000);
    renderCatalog();
  });

  /* Acciones dentro del detalle del auto */
  $("#carModalBody").addEventListener("click", function (e) {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.getAttribute("data-action");
    const user = currentUser();
    if (!user) { openAuth(); return; }

    if (action === "rate") {
      const value = Number(btn.getAttribute("data-value"));
      setRating(DB, user.id, modalCarId, value);
      showToast("Calificaste este auto con " + value + " ★. Actualizando recomendaciones...");
      refreshAfterInteraction();
    } else if (action === "clear-rate") {
      setRating(DB, user.id, modalCarId, null);
      showToast("Calificación eliminada.");
      refreshAfterInteraction();
    } else if (action === "favorite") {
      logEvent(DB, user.id, modalCarId, "favorite");
      showToast("Favoritos actualizados.");
      refreshAfterInteraction();
    } else if (action === "purchase") {
      logEvent(DB, user.id, modalCarId, "purchase");
      showToast("¡Auto marcado como comprado! Recomendaciones actualizadas.");
      refreshAfterInteraction();
    } else if (action === "register") {
      openAuth();
    }
  });
}

/* ---------- Init ---------- */

function renderAll() {
  renderUserArea();
  renderHero();
  renderHome();
  renderCatalog();
  if (activeView === "recomendaciones") renderRecommendations();
}

function init() {
  DB = loadDB();
  buildAuthCategories();
  populateFilters();
  bindEvents();
  renderAll();
  $("#year").textContent = new Date().getFullYear();

  const hash = (location.hash || "").replace("#", "");
  showView(VIEWS.indexOf(hash) !== -1 ? hash : "inicio");
}

init();
