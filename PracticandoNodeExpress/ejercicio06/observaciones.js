// Ejercicio 6 · Consultas con filtros y paginación
// Módulo con buscarObservaciones(db, filtros). Devuelve una promesa.

const PAGINA_PREDETERMINADA = 1;
const LIMITE_PREDETERMINADO = 5;
const LIMITE_MAXIMO = 20;

function consultarUno(db, sql, parametros) {
  return new Promise((resolve, reject) => {
    db.get(sql, parametros, (err, fila) => (err ? reject(err) : resolve(fila)));
  });
}

function consultarTodos(db, sql, parametros) {
  return new Promise((resolve, reject) => {
    db.all(sql, parametros, (err, filas) => (err ? reject(err) : resolve(filas)));
  });
}

// Valida los filtros y devuelve la lista de errores (vacía si son válidos).
function validarFiltros({ categoria, texto, pagina, limite }) {
  const errores = [];

  if (categoria !== undefined && (typeof categoria !== 'string' || categoria.trim() === '')) {
    errores.push('categoria debe ser texto no vacío');
  }
  if (texto !== undefined && (typeof texto !== 'string' || texto.trim() === '')) {
    errores.push('texto debe ser texto no vacío');
  }
  if (!Number.isInteger(pagina) || pagina < 1) {
    errores.push('pagina debe ser un entero mayor o igual a 1');
  }
  if (!Number.isInteger(limite) || limite < 1 || limite > LIMITE_MAXIMO) {
    errores.push(`limite debe ser un entero entre 1 y ${LIMITE_MAXIMO}`);
  }
  return errores;
}

async function buscarObservaciones(db, filtros = {}) {
  const {
    categoria,
    texto,
    pagina = PAGINA_PREDETERMINADA,
    limite = LIMITE_PREDETERMINADO
  } = filtros;

  // 1. Validación: con datos inválidos no se ejecuta ninguna consulta.
  const errores = validarFiltros({ categoria, texto, pagina, limite });
  if (errores.length > 0) {
    const errorValidacion = new Error('Filtros inválidos: ' + errores.join('; '));
    errorValidacion.tipo = 'validacion';
    throw errorValidacion;
  }

  // 2. Se arman las condiciones presentes, siempre con parámetros.
  const condiciones = [];
  const parametros = [];

  if (categoria !== undefined) {
    condiciones.push('categoria = ?');
    parametros.push(categoria);
  }
  if (texto !== undefined) {
    // Se escapan % y _ para que el texto se busque de forma literal.
    const textoEscapado = texto.replace(/[\\%_]/g, '\\$&');
    condiciones.push("descripcion LIKE ? ESCAPE '\\'");
    parametros.push(`%${textoEscapado}%`);
  }

  const where = condiciones.length > 0 ? 'WHERE ' + condiciones.join(' AND ') : '';

  // 3. total cuenta TODAS las coincidencias, no solo las de la página.
  const { total } = await consultarUno(
    db,
    `SELECT COUNT(*) AS total FROM observaciones ${where}`,
    parametros
  );

  // 4. Página solicitada, con orden estable por id.
  const datos = await consultarTodos(
    db,
    `SELECT id, categoria, descripcion, fecha FROM observaciones ${where}
     ORDER BY id ASC LIMIT ? OFFSET ?`,
    [...parametros, limite, (pagina - 1) * limite]
  );

  return { total, pagina, limite, datos };
}

module.exports = { buscarObservaciones };