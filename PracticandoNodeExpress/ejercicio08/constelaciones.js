// Ejercicio 8 · Relaciones y consultas agregadas
// Funciones para crear las tablas, cargar los datos y generar el resumen.

function ejecutar(db, sql, parametros = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, parametros, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve(this);
      }
    });
  });
}

function consultarUno(db, sql, parametros = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, parametros, (err, fila) => (err ? reject(err) : resolve(fila)));
  });
}

function consultarTodos(db, sql, parametros = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, parametros, (err, filas) => (err ? reject(err) : resolve(filas)));
  });
}

// Activa las claves foráneas en esta conexión y comprueba que quedaron habilitadas.
async function activarClavesForaneas(db) {
  await ejecutar(db, 'PRAGMA foreign_keys = ON');
  const { foreign_keys: habilitadas } = await consultarUno(db, 'PRAGMA foreign_keys');
  if (habilitadas !== 1) {
    throw new Error('No se pudieron habilitar las claves foráneas');
  }
  return habilitadas;
}

async function crearTablas(db) {
  await ejecutar(db, `
    CREATE TABLE IF NOT EXISTS constelaciones (
      id INTEGER PRIMARY KEY,
      nombre TEXT NOT NULL UNIQUE CHECK (length(trim(nombre)) > 0)
    )`);

  await ejecutar(db, `
    CREATE TABLE IF NOT EXISTS estrellas (
      id INTEGER PRIMARY KEY,
      nombre TEXT NOT NULL CHECK (length(trim(nombre)) > 0),
      brillo_registrado REAL NOT NULL
        CHECK (typeof(brillo_registrado) IN ('integer', 'real') AND brillo_registrado >= 0),
      constelacion_id INTEGER NOT NULL REFERENCES constelaciones(id)
    )`);
}

// Inserta los datos iniciales. ON CONFLICT(id) DO NOTHING evita duplicarlos
// si el script se ejecuta otra vez, sin ocultar otros errores (CHECK, FK).
async function cargarDatos(db, datos) {
  for (const constelacion of datos.constelaciones) {
    await ejecutar(
      db,
      'INSERT INTO constelaciones (id, nombre) VALUES (?, ?) ON CONFLICT(id) DO NOTHING',
      [constelacion.id, constelacion.nombre]
    );
  }
  for (const estrella of datos.estrellas) {
    await ejecutar(
      db,
      `INSERT INTO estrellas (id, nombre, brillo_registrado, constelacion_id)
       VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`,
      [estrella.id, estrella.nombre, estrella.brillo_registrado, estrella.constelacion_id]
    );
  }
}

async function contarFilas(db) {
  const { constelaciones } = await consultarUno(db, 'SELECT COUNT(*) AS constelaciones FROM constelaciones');
  const { estrellas } = await consultarUno(db, 'SELECT COUNT(*) AS estrellas FROM estrellas');
  return { constelaciones, estrellas };
}

// Resumen con LEFT JOIN y agregación: incluye constelaciones sin estrellas.
function resumenConstelaciones(db) {
  return consultarTodos(db, `
    SELECT c.id,
           c.nombre,
           COUNT(e.id) AS cantidad_estrellas,
           AVG(e.brillo_registrado) AS promedio_brillo
    FROM constelaciones c
    LEFT JOIN estrellas e ON e.constelacion_id = c.id
    GROUP BY c.id, c.nombre
    ORDER BY c.id ASC`);
}

function insertarEstrella(db, estrella) {
  return ejecutar(
    db,
    'INSERT INTO estrellas (id, nombre, brillo_registrado, constelacion_id) VALUES (?, ?, ?, ?)',
    [estrella.id, estrella.nombre, estrella.brillo_registrado, estrella.constelacion_id]
  );
}

module.exports = {
  consultarUno,
  activarClavesForaneas,
  crearTablas,
  cargarDatos,
  contarFilas,
  resumenConstelaciones,
  insertarEstrella
};