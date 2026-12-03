/* ============================================================
   CarFinder - Datos semilla
   Catálogo estático de autos de segunda mano y usuarios simulados.
   Los ítems se "cargan a la base de datos por simulación".
   ============================================================ */

/* Cada fila: [marca, modelo, categoría, año, precio MXN, km, transmisión, combustible] */
const CAR_ROWS = [
  ["Toyota", "Corolla", "Sedán", 2019, 289000, 48000, "Automática", "Gasolina"],
  ["Honda", "Civic", "Sedán", 2020, 345000, 35000, "Automática", "Gasolina"],
  ["Nissan", "Sentra", "Sedán", 2018, 235000, 62000, "Automática", "Gasolina"],
  ["Mazda", "Mazda 3", "Sedán", 2021, 389000, 22000, "Automática", "Gasolina"],
  ["Volkswagen", "Jetta", "Sedán", 2017, 219000, 78000, "Manual", "Gasolina"],
  ["Chevrolet", "Aveo", "Sedán", 2016, 159000, 95000, "Manual", "Gasolina"],
  ["Hyundai", "Elantra", "Sedán", 2020, 315000, 41000, "Automática", "Gasolina"],
  ["Kia", "Forte", "Sedán", 2019, 279000, 53000, "Automática", "Gasolina"],
  ["BMW", "Serie 3", "Sedán", 2018, 549000, 60000, "Automática", "Gasolina"],
  ["Mercedes-Benz", "Clase C", "Sedán", 2017, 529000, 71000, "Automática", "Gasolina"],
  ["Audi", "A4", "Sedán", 2019, 599000, 49000, "Automática", "Gasolina"],
  ["Toyota", "Camry", "Sedán", 2020, 429000, 38000, "Automática", "Híbrido"],
  ["Honda", "CR-V", "SUV", 2019, 459000, 52000, "Automática", "Gasolina"],
  ["Toyota", "RAV4", "SUV", 2021, 549000, 27000, "Automática", "Híbrido"],
  ["Nissan", "X-Trail", "SUV", 2018, 379000, 68000, "Automática", "Gasolina"],
  ["Mazda", "CX-5", "SUV", 2020, 479000, 40000, "Automática", "Gasolina"],
  ["Ford", "Escape", "SUV", 2017, 329000, 81000, "Automática", "Gasolina"],
  ["Chevrolet", "Equinox", "SUV", 2019, 399000, 57000, "Automática", "Gasolina"],
  ["Hyundai", "Tucson", "SUV", 2021, 489000, 31000, "Automática", "Gasolina"],
  ["Kia", "Sportage", "SUV", 2019, 415000, 49000, "Automática", "Gasolina"],
  ["Jeep", "Grand Cherokee", "SUV", 2018, 689000, 64000, "Automática", "Gasolina"],
  ["Volkswagen", "Tiguan", "SUV", 2020, 465000, 43000, "Automática", "Gasolina"],
  ["Subaru", "Forester", "SUV", 2019, 445000, 55000, "Automática", "Gasolina"],
  ["Mazda", "CX-30", "SUV", 2022, 529000, 18000, "Automática", "Gasolina"],
  ["Honda", "Fit", "Hatchback", 2018, 219000, 71000, "Automática", "Gasolina"],
  ["Toyota", "Yaris", "Hatchback", 2020, 259000, 39000, "Automática", "Gasolina"],
  ["Volkswagen", "Polo", "Hatchback", 2019, 239000, 52000, "Manual", "Gasolina"],
  ["Mazda", "Mazda 2", "Hatchback", 2017, 195000, 84000, "Automática", "Gasolina"],
  ["Kia", "Rio", "Hatchback", 2019, 249000, 47000, "Automática", "Gasolina"],
  ["Hyundai", "i10", "Hatchback", 2016, 149000, 98000, "Manual", "Gasolina"],
  ["Mini", "Cooper", "Hatchback", 2018, 389000, 61000, "Automática", "Gasolina"],
  ["Renault", "Sandero", "Hatchback", 2017, 175000, 88000, "Manual", "Gasolina"],
  ["Ford", "F-150", "Pickup", 2018, 699000, 92000, "Automática", "Gasolina"],
  ["Toyota", "Hilux", "Pickup", 2020, 649000, 58000, "Manual", "Diésel"],
  ["Nissan", "Frontier", "Pickup", 2019, 529000, 76000, "Manual", "Diésel"],
  ["Chevrolet", "Colorado", "Pickup", 2017, 419000, 108000, "Automática", "Gasolina"],
  ["Ram", "1500", "Pickup", 2016, 559000, 119000, "Automática", "Gasolina"],
  ["Mazda", "BT-50", "Pickup", 2018, 449000, 91000, "Manual", "Diésel"],
  ["Volkswagen", "Amarok", "Pickup", 2019, 579000, 73000, "Automática", "Diésel"],
  ["Ford", "Ranger", "Pickup", 2021, 659000, 34000, "Automática", "Diésel"],
  ["Mazda", "MX-5", "Deportivo", 2019, 589000, 29000, "Manual", "Gasolina"],
  ["Ford", "Mustang", "Deportivo", 2017, 749000, 54000, "Automática", "Gasolina"],
  ["Chevrolet", "Camaro", "Deportivo", 2018, 789000, 47000, "Automática", "Gasolina"],
  ["Nissan", "370Z", "Deportivo", 2015, 619000, 83000, "Manual", "Gasolina"],
  ["BMW", "Z4", "Deportivo", 2019, 899000, 39000, "Automática", "Gasolina"],
  ["Audi", "TT", "Deportivo", 2017, 679000, 61000, "Automática", "Gasolina"],
  ["Porsche", "718 Cayman", "Deportivo", 2020, 1290000, 21000, "Automática", "Gasolina"],
  ["Tesla", "Model 3", "Sedán", 2021, 749000, 26000, "Automática", "Eléctrico"],
  ["Tesla", "Model Y", "SUV", 2022, 899000, 15000, "Automática", "Eléctrico"],
  ["Honda", "Odyssey", "Minivan", 2018, 459000, 79000, "Automática", "Gasolina"],
  ["Toyota", "Sienna", "Minivan", 2019, 539000, 62000, "Automática", "Híbrido"],
  ["Kia", "Sedona", "Minivan", 2017, 379000, 94000, "Automática", "Gasolina"]
];

const CATEGORIES = ["Sedán", "SUV", "Hatchback", "Pickup", "Deportivo", "Minivan"];

/* Construye los 52 ítems con atributos reales del dominio. */
const CARS = CAR_ROWS.map(function (r, i) {
  const brand = r[0], model = r[1], category = r[2];
  const year = r[3], price = r[4], km = r[5];
  const transmission = r[6], fuel = r[7];
  return {
    id: "c" + (i + 1),
    brand: brand,
    model: model,
    category: category,
    year: year,
    price: price,
    km: km,
    transmission: transmission,
    fuel: fuel,
    title: brand + " " + model + " " + year,
    description:
      brand + " " + model + " " + year + " en muy buen estado. " +
      category + " con " + km.toLocaleString("es-MX") + " km recorridos, " +
      "transmisión " + transmission.toLowerCase() + " y combustible " +
      fuel.toLowerCase() + ". Unidad revisada, lista para entrega."
  };
});

/* ---------- Usuarios simulados ---------- */

const SIM_PROFILES = [
  { name: "Ana López", prefs: ["Sedán", "Hatchback"] },
  { name: "Carlos Méndez", prefs: ["SUV", "Minivan"] },
  { name: "Sofía Ramírez", prefs: ["SUV", "Deportivo"] },
  { name: "Luis Hernández", prefs: ["Pickup", "SUV"] },
  { name: "Mariana Torres", prefs: ["Hatchback", "Sedán"] },
  { name: "Diego Flores", prefs: ["Deportivo", "Sedán"] },
  { name: "Fernanda Castro", prefs: ["SUV", "Sedán"] },
  { name: "Jorge Ruiz", prefs: ["Pickup", "SUV"] },
  { name: "Paola Sánchez", prefs: ["Hatchback", "Minivan"] },
  { name: "Ricardo Gómez", prefs: ["Deportivo", "SUV"] },
  { name: "Valeria Ortiz", prefs: ["Sedán", "SUV"] },
  { name: "Andrés Jiménez", prefs: ["Pickup", "Deportivo"] }
];

/* Generador pseudoaleatorio determinista (mulberry32) para que la
   simulación sea reproducible en cualquier navegador. */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Crea los usuarios simulados con calificaciones explícitas (1-5).
   Califican más autos de sus categorías preferidas, generando
   "clústeres" de gustos que alimentan la similitud del coseno. */
function buildSimUsers(cars) {
  return SIM_PROFILES.map(function (p, idx) {
    const rnd = mulberry32(4242 + idx * 977);
    const ratings = {};
    cars.forEach(function (c) {
      const inPref = p.prefs.indexOf(c.category) !== -1;
      const prob = inPref ? 0.6 : 0.13;
      if (rnd() < prob) {
        const base = inPref ? 4.3 : 2.6;
        const noise = (rnd() * 2 - 1) * 1.1;
        let v = Math.round(base + noise);
        v = Math.max(1, Math.min(5, v));
        ratings[c.id] = v;
      }
    });
    const ids = Object.keys(ratings);
    if (ids.length < 3) {
      cars.slice(0, 3).forEach(function (c) {
        ratings[c.id] = p.prefs.indexOf(c.category) !== -1 ? 5 : 2;
      });
    }
    return {
      id: "u" + (idx + 1),
      name: p.name,
      simulated: true,
      preferences: p.prefs.slice(),
      ratings: ratings,
      events: {}
    };
  });
}
