// Ejercicio 7 · Script de demostración
// Uso (desde PracticandoNodeExpress): node ejercicio07/demo.js [ruta de la base]

const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();
const { cambiarEstado } = require('./paquetes');

const rutaBase = path.resolve(process.argv[2] || 'ejercicio07/paquetes.sqlite');

const db = new sqlite3.Database(rutaBase, sqlite3.OPEN_READWRITE, (err) => {
  if (err) {
    console.error(`No se pudo abrir ${rutaBase}: ${err.message}`);
    console.error('Prepara la base con: node material_apoyo/preparar.cjs 07 ejercicio07/paquetes.sqlite');
    process.exitCode = 1;
    return;
  }
  ejecutarDemostracion();
});

function mostrarPaquetes() {
  return new Promise((resolve, reject) => {
    db.all('SELECT id, codigo, estado FROM paquetes ORDER BY id', (err, filas) => {
      if (err) {
        reject(err);
      } else {
        console.table(filas);
        resolve();
      }
    });
  });
}

async function intentar(nombre, id, nuevoEstado) {
  console.log(`\n========== ${nombre} ==========`);
  console.log(`cambiarEstado(${JSON.stringify(id)}, ${JSON.stringify(nuevoEstado)})`);
  try {
    const respuesta = await cambiarEstado(db, id, nuevoEstado);
    console.log('Resultado:', JSON.stringify(respuesta));
  } catch (err) {
    console.log(`Rechazado -> ${err.message}`);
  }
  console.log('Estado final de la tabla:');
  await mostrarPaquetes();
}

async function ejecutarDemostracion() {
  console.log(`Base utilizada: ${rutaBase}`);
  try {
    console.log('\nEstado inicial:');
    await mostrarPaquetes();

    await intentar('1. id 1: recibido -> despachado (salto)', 1, 'despachado');
    await intentar('2. id 1: recibido -> clasificado (permitido)', 1, 'clasificado');
    await intentar('3. id 1: clasificado -> clasificado (repetido)', 1, 'clasificado');
    await intentar('4. id 2: clasificado -> recibido (retroceso)', 2, 'recibido');
    await intentar('5. id 999: no existe', 999, 'clasificado');
    await intentar('6. Argumentos inválidos: id 0 y estado inexistente', 0, 'enviado');
    await intentar('7. Argumento inválido: id como texto', '1', 'despachado');
  } catch (err) {
    console.error('Error inesperado:', err.message);
    process.exitCode = 1;
  } finally {
    db.close((err) => {
      if (err) {
        console.error('Error al cerrar la base:', err.message);
      } else {
        console.log('\nConexión cerrada.');
      }
    });
  }
}