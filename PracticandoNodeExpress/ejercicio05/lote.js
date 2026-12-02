// Ejercicio 5 · Inserción múltiple con transacción
// Módulo con insertarLote(db, muestras). Devuelve una promesa.

// Envuelve db.run en una promesa para poder usar await.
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

// Revisa el lote completo y devuelve la lista de errores (vacía si es válido).
function validarLote(muestras) {
  if (!Array.isArray(muestras) || muestras.length === 0) {
    return ['El lote debe ser un arreglo no vacío'];
  }

  const errores = [];
  muestras.forEach((muestra, indice) => {
    if (typeof muestra !== 'object' || muestra === null || Array.isArray(muestra)) {
      errores.push(`Elemento ${indice}: debe ser un objeto`);
      return;
    }
    if (typeof muestra.codigo !== 'string' || muestra.codigo.trim() === '') {
      errores.push(`Elemento ${indice}: codigo debe ser texto no vacío`);
    }
    const masa = muestra.masa_gramos;
    if (typeof masa !== 'number' || !Number.isFinite(masa) || masa <= 0) {
      errores.push(`Elemento ${indice}: masa_gramos debe ser un número finito positivo`);
    }
  });
  return errores;
}

async function insertarLote(db, muestras) {
  // 1. Validación previa: un lote mal formado no toca la base.
  const errores = validarLote(muestras);
  if (errores.length > 0) {
    const errorValidacion = new Error('Lote inválido: ' + errores.join('; '));
    errorValidacion.tipo = 'validacion';
    throw errorValidacion;
  }

  // 2. Transacción: todos los INSERT o ninguno.
  await ejecutar(db, 'BEGIN TRANSACTION');
  console.log('  [tx] BEGIN');

  try {
    for (const muestra of muestras) {
      const codigo = muestra.codigo.trim();
      await ejecutar(
        db,
        'INSERT INTO muestras (codigo, masa_gramos) VALUES (?, ?)',
        [codigo, muestra.masa_gramos]
      );
      console.log(`  [tx] INSERT ${codigo} ejecutado (pendiente de COMMIT)`);
    }

    // 3. COMMIT solo cuando todos los INSERT terminaron bien.
    await ejecutar(db, 'COMMIT');
    console.log('  [tx] COMMIT');
    return { insertadas: muestras.length };
  } catch (err) {
    // 4. Cualquier fallo: ROLLBACK y se reporta el error original.
    console.log(`  [tx] Error: ${err.message}`);
    await ejecutar(db, 'ROLLBACK');
    console.log('  [tx] ROLLBACK');
    throw err;
  }
}

module.exports = { insertarLote };