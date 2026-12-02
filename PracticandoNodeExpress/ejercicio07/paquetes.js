// Ejercicio 7 · Actualizaciones condicionadas
// Módulo con cambiarEstado(db, id, nuevoEstado). Devuelve una promesa.

const ESTADOS_VALIDOS = ['recibido', 'clasificado', 'despachado'];

// Para cada estado destino, el único estado anterior desde el que se permite llegar.
const ESTADO_ANTERIOR_REQUERIDO = {
  clasificado: 'recibido',
  despachado: 'clasificado'
};

function ejecutar(db, sql, parametros) {
  return new Promise((resolve, reject) => {
    db.run(sql, parametros, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve(this.changes);
      }
    });
  });
}

function consultarUno(db, sql, parametros) {
  return new Promise((resolve, reject) => {
    db.get(sql, parametros, (err, fila) => (err ? reject(err) : resolve(fila)));
  });
}

async function cambiarEstado(db, id, nuevoEstado) {
  // 1. Validación de argumentos.
  const errores = [];
  if (!Number.isInteger(id) || id <= 0) {
    errores.push('id debe ser un entero positivo');
  }
  if (!ESTADOS_VALIDOS.includes(nuevoEstado)) {
    errores.push(`nuevoEstado debe ser uno de: ${ESTADOS_VALIDOS.join(', ')}`);
  }
  if (errores.length > 0) {
    const errorValidacion = new Error('Argumentos inválidos: ' + errores.join('; '));
    errorValidacion.tipo = 'validacion';
    throw errorValidacion;
  }

  // 2. UPDATE condicionado: el WHERE exige el estado anterior esperado.
  const estadoAnterior = ESTADO_ANTERIOR_REQUERIDO[nuevoEstado];
  if (estadoAnterior !== undefined) {
    const filasAfectadas = await ejecutar(
      db,
      'UPDATE paquetes SET estado = ? WHERE id = ? AND estado = ?',
      [nuevoEstado, id, estadoAnterior]
    );
    if (filasAfectadas === 1) {
      return { resultado: 'actualizado', id, estadoAnterior, estadoActual: nuevoEstado };
    }
  }

  // 3. No se actualizó: se distingue si el paquete no existe o si la transición no aplica.
  const paquete = await consultarUno(db, 'SELECT estado FROM paquetes WHERE id = ?', [id]);
  if (paquete === undefined) {
    return { resultado: 'no_encontrado', id };
  }
  return {
    resultado: 'transicion_invalida',
    id,
    estadoActual: paquete.estado,
    estadoSolicitado: nuevoEstado
  };
}

module.exports = { cambiarEstado };