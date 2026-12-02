// Ejercicio 6 · Script de demostración
// Uso (desde PracticandoNodeExpress): node ejercicio06/demo.js

const path = require('node:path');
const sqlite3 = require('sqlite3').verbose();
const { buscarObservaciones } = require('./observaciones');

const rutaBase = path.resolve(process.argv[2] || 'ejercicio06/observaciones.sqlite');

const db = new sqlite3.Database(rutaBase, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error(`No se pudo abrir ${rutaBase}: ${err.message}`);
    console.error('Prepara la base con: node material_apoyo/preparar.cjs 06 ejercicio06/observaciones.sqlite');
    process.exitCode = 1;
    return;
  }
  ejecutarDemostracion();
});

async function probar(nombre, filtros) {
  console.log(`\n========== ${nombre} ==========`);
  console.log('Filtros:', JSON.stringify(filtros));
  try {
    const resultado = await buscarObservaciones(db, filtros);
    console.log(`total=${resultado.total} pagina=${resultado.pagina} limite=${resultado.limite}`);
    console.log('ids:', JSON.stringify(resultado.datos.map((fila) => fila.id)));
    if (resultado.datos.length > 0) {
      console.table(resultado.datos);
    } else {
      console.log('datos: []');
    }
  } catch (err) {
    console.log(`Rechazado -> ${err.message}`);
  }
}

async function ejecutarDemostracion() {
  console.log(`Base utilizada: ${rutaBase}`);
  try {
    await probar('1. Ejemplo del PDF', { categoria: 'flora', texto: 'hojas', pagina: 2, limite: 2 });
    await probar('2. Primera página con valores predeterminados', { categoria: 'flora', texto: 'hojas' });
    await probar('3. Página fuera del rango (conserva total)', { categoria: 'flora', texto: 'hojas', pagina: 10, limite: 2 });
    await probar('4. Sin coincidencias', { categoria: 'fauna', texto: 'hojas' });
    await probar('5. Solo categoría', { categoria: 'geologia' });
    await probar('6. Sin filtros, página 3', { pagina: 3, limite: 5 });
    await probar('7. Paginación inválida: pagina 0', { pagina: 0 });
    await probar('8. Paginación inválida: limite 25', { limite: 25 });
    await probar('9. Paginación inválida: decimal y texto', { pagina: 1.5, limite: '2' });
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