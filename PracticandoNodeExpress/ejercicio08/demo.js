// Ejercicio 8 · Script de demostración
// Uso (desde PracticandoNodeExpress): node ejercicio08/demo.js
// Crea (si no existe) ejercicio08/constelaciones.sqlite

const fs = require('node:fs');
const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();
const {
  consultarUno,
  activarClavesForaneas,
  crearTablas,
  cargarDatos,
  contarFilas,
  resumenConstelaciones,
  insertarEstrella
} = require('./constelaciones');

const rutaBase = path.resolve(process.argv[2] || 'ejercicio08/constelaciones.sqlite');
const rutaDatos = path.join(__dirname, '..', 'material_apoyo', 'ejercicio08', 'datos.json');

const db = new sqlite3.Database(rutaBase, (err) => {
  if (err) {
    console.error(`No se pudo abrir ${rutaBase}: ${err.message}`);
    process.exitCode = 1;
    return;
  }
  ejecutarDemostracion();
});

async function prepararBase(datos, numero) {
  await crearTablas(db);
  await cargarDatos(db, datos);
  const conteo = await contarFilas(db);
  console.log(`Preparación ${numero}: ${conteo.constelaciones} constelaciones, ${conteo.estrellas} estrellas`);
}

async function ejecutarDemostracion() {
  console.log(`Base utilizada: ${rutaBase}`);
  try {
    const datos = JSON.parse(fs.readFileSync(rutaDatos, 'utf8'));

    // 1. Claves foráneas activas antes de insertar.
    const habilitadas = await activarClavesForaneas(db);
    console.log(`\n========== 1. PRAGMA foreign_keys = ${habilitadas} (habilitado) ==========`);

    // 2. Preparación ejecutada dos veces: las cantidades no deben cambiar.
    console.log('\n========== 2. Preparación repetida ==========');
    await prepararBase(datos, 1);
    await prepararBase(datos, 2);

    // 3. Resumen agregado.
    console.log('\n========== 3. resumenConstelaciones() ==========');
    const resumen = await resumenConstelaciones(db);
    console.table(resumen);
    console.log(JSON.stringify(resumen));

    // 4. Referencia inexistente: debe fallar por clave foránea.
    console.log('\n========== 4. Estrella con constelacion_id = 999 ==========');
    const estrellaInvalida = { id: 99, nombre: 'Estrella X', brillo_registrado: 3, constelacion_id: 999 };
    try {
      await insertarEstrella(db, estrellaInvalida);
      console.log('Resultado: se insertó (NO esperado)');
    } catch (err) {
      console.log(`Error capturado: ${err.message}`);
    }
    const { cantidad } = await consultarUno(
      db,
      'SELECT COUNT(*) AS cantidad FROM estrellas WHERE id = ?',
      [estrellaInvalida.id]
    );
    console.log(`Filas con id ${estrellaInvalida.id} en estrellas: ${cantidad} (no quedó guardada)`);

    const conteoFinal = await contarFilas(db);
    console.log(`Conteo final: ${conteoFinal.constelaciones} constelaciones, ${conteoFinal.estrellas} estrellas`);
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