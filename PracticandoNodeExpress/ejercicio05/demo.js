// Ejercicio 5 · Script de demostración
// Uso (desde PracticandoNodeExpress):
//   node ejercicio05/demo.js [ruta de la base]
// Por defecto usa ejercicio05/muestras.sqlite

const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();
const { insertarLote } = require('./lote');

const rutaBase = path.resolve(process.argv[2] || 'ejercicio05/muestras.sqlite');

// OPEN_READWRITE: si la base no existe, falla en lugar de crear una vacía.
const db = new sqlite3.Database(rutaBase, sqlite3.OPEN_READWRITE, (err) => {
  if (err) {
    console.error(`No se pudo abrir ${rutaBase}: ${err.message}`);
    console.error('Prepara la base con: node material_apoyo/preparar.cjs 05 ejercicio05/muestras.sqlite');
    process.exitCode = 1;
    return;
  }
  ejecutarDemostracion();
});

function consultarFilas() {
  return new Promise((resolve, reject) => {
    db.all('SELECT id, codigo, masa_gramos FROM muestras ORDER BY id', (err, filas) => {
      if (err) {
        reject(err);
      } else {
        resolve(filas);
      }
    });
  });
}

async function mostrarFilas(titulo) {
  const filas = await consultarFilas();
  console.log(`${titulo} (${filas.length} filas):`);
  console.table(filas);
}

async function probarLote(nombre, muestras) {
  console.log(`\n========== ${nombre} ==========`);
  console.log('Lote:', JSON.stringify(muestras));
  await mostrarFilas('ANTES');
  try {
    const resultado = await insertarLote(db, muestras);
    console.log(`Resultado: éxito, ${resultado.insertadas} muestras insertadas`);
  } catch (err) {
    console.log(`Resultado: rechazado -> ${err.message}`);
  }
  await mostrarFilas('DESPUÉS');
}

async function ejecutarDemostracion() {
  console.log(`Base utilizada: ${rutaBase}`);
  try {
    await probarLote('1. Lote correcto', [
      { codigo: 'M011', masa_gramos: 1.1 },
      { codigo: 'M012', masa_gramos: 2.2 }
    ]);

    await probarLote('2. Lote con código repetido (UNIQUE)', [
      { codigo: 'M010', masa_gramos: 1.2 },
      { codigo: 'M001', masa_gramos: 5 }
    ]);

    await probarLote('3. Lote con masa inválida', [
      { codigo: 'M020', masa_gramos: 3 },
      { codigo: 'M021', masa_gramos: -4 }
    ]);

    await probarLote('4. Lote con código vacío y masa como texto', [
      { codigo: '   ', masa_gramos: '2.5' }
    ]);

    await probarLote('5. Lote vacío', []);
  } catch (err) {
    console.error('Error inesperado en la demostración:', err.message);
    process.exitCode = 1;
  } finally {
    // Se cierra la conexión solo cuando terminaron todas las operaciones.
    db.close((err) => {
      if (err) {
        console.error('Error al cerrar la base:', err.message);
      } else {
        console.log('\nConexión cerrada.');
      }
    });
  }
}