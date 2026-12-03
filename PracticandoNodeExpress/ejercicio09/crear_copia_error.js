// Ejercicio 9 · Prepara una COPIA de prueba sin la tabla registros
// para provocar un error controlado de consulta (500).
// La base original no se modifica ni se elimina.
// Uso (desde PracticandoNodeExpress): node ejercicio09/crear_copia_error.js

const fs = require('node:fs');
const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();

const original = path.resolve('ejercicio09/registros.sqlite');
const copia = path.resolve('ejercicio09/registros_prueba_error.sqlite');

if (!fs.existsSync(original)) {
  console.error('No existe la base original. Prepárala primero con preparar.cjs.');
  process.exit(1);
}

fs.copyFileSync(original, copia);

const db = new sqlite3.Database(copia, (err) => {
  if (err) {
    console.error(err.message);
    process.exitCode = 1;
    return;
  }
  db.run('DROP TABLE IF EXISTS registros', (error) => {
    if (error) {
      console.error(error.message);
      process.exitCode = 1;
    } else {
      console.log(`Copia de prueba lista (sin tabla registros): ${copia}`);
    }
    db.close();
  });
});