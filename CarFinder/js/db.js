/* ============================================================
   CarFinder - Capa de "base de datos" simulada
   Todo vive en el navegador del visitante usando localStorage.
   Al primer acceso se siembran los ítems y los usuarios simulados.
   ============================================================ */

const DB_KEY = "carfinder_db_v2";

function createSeedDB() {
  return {
    version: 2,
    cars: CARS,
    users: buildSimUsers(CARS),
    currentUserId: null
  };
}

function saveDB(db) {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (e) {
    console.warn("No se pudo guardar en localStorage", e);
  }
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 2 && Array.isArray(parsed.cars)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn("Datos corruptos, se regenera la base", e);
  }
  const seed = createSeedDB();
  saveDB(seed);
  return seed;
}

function resetDB() {
  localStorage.removeItem(DB_KEY);
}

/* ---------- Consultas ---------- */

function getCar(db, id) {
  return db.cars.find(function (c) { return c.id === id; }) || null;
}

function getCurrentUser(db) {
  if (!db.currentUserId) return null;
  return db.users.find(function (u) { return u.id === db.currentUserId; }) || null;
}

function getUser(db, id) {
  return db.users.find(function (u) { return u.id === id; }) || null;
}

/* Puntaje combinado de un usuario sobre un auto (0 = sin señal).
   Combina la calificación explícita con las interacciones implícitas:
   compra (5) > favorito (4) > vista (2.5). */
function combinedScore(user, carId) {
  if (!user) return 0;
  if (user.ratings && user.ratings[carId] != null) {
    return user.ratings[carId];
  }
  const ev = user.events && user.events[carId];
  if (!ev) return 0;
  if (ev.purchased) return 5;
  if (ev.favorite) return 4;
  if (ev.viewed) return 2.5;
  return 0;
}

/* Devuelve el mapa { carId: puntaje } de señales reales del usuario. */
function userScoreVector(user) {
  const out = {};
  if (!user) return out;
  const ids = {};
  Object.keys(user.ratings || {}).forEach(function (k) { ids[k] = true; });
  Object.keys(user.events || {}).forEach(function (k) { ids[k] = true; });
  Object.keys(ids).forEach(function (carId) {
    const s = combinedScore(user, carId);
    if (s > 0) out[carId] = s;
  });
  return out;
}

/* ---------- Mutaciones ---------- */

function registerUser(db, name, preferences) {
  const user = {
    id: "u" + (Date.now().toString(36) + Math.random().toString(36).slice(2, 6)),
    name: name,
    simulated: false,
    preferences: preferences.slice(),
    ratings: {},
    events: {},
    createdAt: new Date().toISOString()
  };
  db.users.push(user);
  db.currentUserId = user.id;
  saveDB(db);
  return user;
}

function deleteUser(db, userId) {
  db.users = db.users.filter(function (u) { return u.id !== userId; });
  if (db.currentUserId === userId) db.currentUserId = null;
  saveDB(db);
}

function setRating(db, userId, carId, value) {
  const user = getUser(db, userId);
  if (!user) return;
  if (!user.ratings) user.ratings = {};
  if (value == null) delete user.ratings[carId];
  else user.ratings[carId] = value;
  saveDB(db);
}

function logEvent(db, userId, carId, type) {
  const user = getUser(db, userId);
  if (!user) return;
  if (!user.events) user.events = {};
  if (!user.events[carId]) {
    user.events[carId] = { viewed: false, favorite: false, purchased: false };
  }
  const ev = user.events[carId];
  if (type === "view") ev.viewed = true;
  if (type === "favorite") ev.favorite = !ev.favorite;
  if (type === "purchase") {
    ev.purchased = true;
    ev.favorite = true;
  }
  saveDB(db);
}

/* Promedio y número de calificaciones explícitas de un auto. */
function carRatingStats(db, carId) {
  let sum = 0, count = 0;
  db.users.forEach(function (u) {
    if (u.ratings && u.ratings[carId] != null) {
      sum += u.ratings[carId];
      count += 1;
    }
  });
  return { average: count ? sum / count : 0, count: count };
}

/* Popularidad: cuántas interacciones/calificaciones acumula un auto. */
function carPopularity(db, carId) {
  let n = 0;
  db.users.forEach(function (u) {
    if (u.ratings && u.ratings[carId] != null) n += 1;
    if (u.events && u.events[carId]) {
      if (u.events[carId].purchased) n += 2;
      else if (u.events[carId].favorite) n += 1;
    }
  });
  return n;
}
