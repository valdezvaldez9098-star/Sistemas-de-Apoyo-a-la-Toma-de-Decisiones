/* ============================================================
   CarFinder - Motor de recomendación
   Método principal: similitud del coseno ajustado (item-item).
   Arranque en frío: contenido + popularidad usando categorías.
   Similitud entre usuarios: correlación de Pearson / coseno.
   ============================================================ */

const CAT_LIST = (typeof CATEGORIES !== "undefined") ? CATEGORIES : [];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/* Construye, para cada usuario, su vector de puntajes y su media.
   El "ajuste" del coseno resta la media de cada usuario. */
function buildScoreCache(db) {
  return db.users.map(function (u) {
    const vec = (typeof userScoreVector === "function")
      ? userScoreVector(u)
      : {};
    const vals = Object.keys(vec).map(function (k) { return vec[k]; });
    const mean = vals.length
      ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length
      : 0;
    return { user: u, vec: vec, mean: mean };
  });
}

function findCacheEntry(cache, userId) {
  return cache.find(function (e) { return e.user.id === userId; }) || null;
}

/* Similitud del coseno ajustado entre dos ítems i y j.
   sim(i,j) = Σ_u (r_ui - media_u)(r_uj - media_u) /
              sqrt(Σ_u (r_ui - media_u)² · Σ_u (r_uj - media_u)²)
   Sólo cuentan los usuarios que calificaron ambos ítems. */
function itemSimilarity(cache, itemI, itemJ) {
  if (itemI === itemJ) return 1;
  let num = 0, denI = 0, denJ = 0, common = 0;
  for (let k = 0; k < cache.length; k++) {
    const entry = cache[k];
    const a = entry.vec[itemI];
    const b = entry.vec[itemJ];
    if (a != null && a > 0 && b != null && b > 0) {
      const da = a - entry.mean;
      const dbv = b - entry.mean;
      num += da * dbv;
      denI += da * da;
      denJ += dbv * dbv;
      common += 1;
    }
  }
  if (common < 2 || denI <= 0 || denJ <= 0) return 0;
  return num / Math.sqrt(denI * denJ);
}

/* Predice la calificación del usuario activo para un ítem usando
   sus ítems ya puntuados y la similitud del coseno ajustado. */
function predictItem(cache, activeVec, activeMean, itemId) {
  let num = 0, den = 0;
  const rated = Object.keys(activeVec);
  for (let i = 0; i < rated.length; i++) {
    const other = rated[i];
    const sim = itemSimilarity(cache, itemId, other);
    if (Math.abs(sim) > 1e-9) {
      num += sim * (activeVec[other] - activeMean);
      den += Math.abs(sim);
    }
  }
  if (den <= 0) return null;
  return clamp(activeMean + num / den, 1, 5);
}

/* Puntaje de contenido (respaldo de arranque en frío):
   promedio de calificaciones + popularidad + afinidad de categoría. */
function contentScore(db, user, car, maxPop) {
  const stats = carRatingStats(db, car.id);
  const pop = carPopularity(db, car.id);
  const prefs = (user && user.preferences) ? user.preferences : [];
  const inPref = prefs.indexOf(car.category) !== -1 ? 1 : 0;
  const avgTerm = (stats.average / 5) * 2.5;
  const popTerm = maxPop > 0 ? (pop / maxPop) * 1.5 : 0;
  return avgTerm + popTerm + inPref * 1.5;
}

/* Recomendaciones ordenadas para un usuario (o populares si no hay). */
function recommendCars(db, user, limit) {
  limit = limit || 12;
  const cache = buildScoreCache(db);

  let maxPop = 1;
  db.cars.forEach(function (c) {
    const p = carPopularity(db, c.id);
    if (p > maxPop) maxPop = p;
  });

  const activeVec = user ? userScoreVector(user) : {};
  const activeVals = Object.keys(activeVec).map(function (k) { return activeVec[k]; });
  const activeMean = activeVals.length
    ? activeVals.reduce(function (a, b) { return a + b; }, 0) / activeVals.length
    : 0;
  const realCount = activeVals.length;
  const useCF = !!user && realCount >= 2;
  const userPrefs = (user && user.preferences) ? user.preferences : [];

  const scored = db.cars.map(function (car) {
    if (activeVec[car.id] != null) {
      return { car: car, skip: true };
    }
    const content = contentScore(db, user, car, maxPop);
    let cf = null;
    if (useCF) {
      cf = predictItem(cache, activeVec, activeMean, car.id);
    }
    let finalScore = cf != null ? (0.75 * cf + 0.25 * content) : content;
    if (userPrefs.length && userPrefs.indexOf(car.category) !== -1) {
      finalScore += 0.5;
    }
    return {
      car: car,
      skip: false,
      score: finalScore,
      cf: cf,
      mode: cf != null ? "cf" : "cold",
      popularity: carPopularity(db, car.id)
    };
  });

  const pool = scored.filter(function (s) { return !s.skip; });
  pool.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return b.popularity - a.popularity;
  });

  return pool.slice(0, limit).map(function (s) {
    return {
      car: s.car,
      score: s.score,
      cf: s.cf,
      mode: s.mode,
      reason: s.mode === "cf"
        ? "Afín a los autos que ya calificaste o guardaste"
        : "Coincide con tus categorías de interés"
    };
  });
}

/* ---------- Similitud usuario - usuario ---------- */

/* Correlación de Pearson (coseno centrado) sobre ítems en común. */
function pearson(aVec, bVec, aMean, bMean) {
  let num = 0, da2 = 0, db2 = 0, common = 0;
  Object.keys(aVec).forEach(function (id) {
    if (bVec[id] != null) {
      const da = aVec[id] - aMean;
      const dbv = bVec[id] - bMean;
      num += da * dbv;
      da2 += da * da;
      db2 += dbv * dbv;
      common += 1;
    }
  });
  if (common < 2 || da2 <= 0 || db2 <= 0) return null;
  return { value: num / Math.sqrt(da2 * db2), common: common };
}

/* Vector de afinidad por categoría (conteo ponderado por puntaje). */
function affinityVector(db, user) {
  const v = {};
  CAT_LIST.forEach(function (c) { v[c] = 0; });
  const scores = userScoreVector(user);
  const ids = Object.keys(scores);
  if (ids.length > 0) {
    ids.forEach(function (id) {
      const car = getCar(db, id);
      if (car && v[car.category] != null) v[car.category] += scores[id];
    });
  } else if (user && user.preferences) {
    user.preferences.forEach(function (c) {
      if (v[c] != null) v[c] = 1;
    });
  }
  return v;
}

function cosineVectors(a, b) {
  let dot = 0, na = 0, nb = 0;
  Object.keys(a).forEach(function (k) {
    dot += a[k] * (b[k] || 0);
    na += a[k] * a[k];
  });
  Object.keys(b).forEach(function (k) { nb += b[k] * b[k]; });
  if (na <= 0 || nb <= 0) return 0;
  return dot / Math.sqrt(na * nb);
}

/* Lista de usuarios más similares al usuario activo.
   Usa Pearson si hay suficientes ítems en común; si no, compara
   afinidad por categorías (útil en arranque en frío). */
function userSimilarity(db, active, limit) {
  limit = limit || 6;
  const activeScores = userScoreVector(active);
  const activeVals = Object.keys(activeScores).map(function (k) { return activeScores[k]; });
  const activeMean = activeVals.length
    ? activeVals.reduce(function (a, b) { return a + b; }, 0) / activeVals.length
    : 0;
  const activeAff = affinityVector(db, active);

  const results = [];
  db.users.forEach(function (other) {
    if (other.id === active.id) return;
    const otherScores = userScoreVector(other);
    const otherVals = Object.keys(otherScores).map(function (k) { return otherScores[k]; });
    const otherMean = otherVals.length
      ? otherVals.reduce(function (a, b) { return a + b; }, 0) / otherVals.length
      : 0;

    const p = pearson(activeScores, otherScores, activeMean, otherMean);
    let value, method, common;
    if (p) {
      value = clamp((p.value + 1) / 2, 0, 1);
      method = "pearson";
      common = p.common;
    } else {
      const otherAff = affinityVector(db, other);
      value = clamp(cosineVectors(activeAff, otherAff), 0, 1);
      method = "categoria";
      common = 0;
    }
    results.push({ user: other, similarity: value, method: method, common: common });
  });

  results.sort(function (a, b) { return b.similarity - a.similarity; });
  return results.slice(0, limit);
}

/* Autos parecidos a uno dado (por coseno ajustado). */
function similarCars(db, carId, limit) {
  limit = limit || 3;
  const cache = buildScoreCache(db);
  const scored = db.cars
    .filter(function (c) { return c.id !== carId; })
    .map(function (c) {
      return { car: c, sim: itemSimilarity(cache, carId, c.id) };
    })
    .filter(function (s) { return s.sim > 0; });
  scored.sort(function (a, b) { return b.sim - a.sim; });
  return scored.slice(0, limit);
}
