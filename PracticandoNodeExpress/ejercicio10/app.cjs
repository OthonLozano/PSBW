// Ejercicio 10 · API de etiquetas CORREGIDA (copia de app_defectuosa.cjs)
// Express + SQLite3. Puerto: 3010
// Preparación: node ejercicio10/init.cjs · Ejecución: node ejercicio10/app.cjs

const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const path = require('node:path');

const app = express();
app.use(express.json());

// Error con código HTTP para respuestas controladas.
class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

const db = new sqlite3.Database(
  path.join(__dirname, 'etiquetas.sqlite'),
  sqlite3.OPEN_READWRITE,
  (err) => {
    if (err) {
      console.error('No se pudo abrir la base. Ejecuta primero: node ejercicio10/init.cjs');
      process.exit(1);
    }
    app.listen(3010, '127.0.0.1', () => console.log('Ejercicio 10: puerto 3010'));
  }
);

// Corrección 4: las operaciones devuelven promesas; ya no hay "throw" dentro de callbacks.
function ejecutar(sql, parametros) {
  return new Promise((resolve, reject) => {
    db.run(sql, parametros, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve({ cambios: this.changes, ultimoId: this.lastID });
      }
    });
  });
}

function consultarTodos(sql, parametros) {
  return new Promise((resolve, reject) => {
    db.all(sql, parametros, (err, filas) => (err ? reject(err) : resolve(filas)));
  });
}

// nombre: texto no vacío después de trim.
function leerNombre(cuerpo) {
  if (typeof cuerpo !== 'object' || cuerpo === null || typeof cuerpo.nombre !== 'string') {
    throw new ErrorHttp(400, 'nombre debe ser texto');
  }
  const nombre = cuerpo.nombre.trim();
  if (nombre === '') {
    throw new ErrorHttp(400, 'nombre no puede estar vacío');
  }
  return nombre;
}

// id: entero positivo.
function leerId(texto) {
  if (!/^[1-9]\d*$/.test(texto) || !Number.isSafeInteger(Number(texto))) {
    throw new ErrorHttp(400, 'id debe ser un entero positivo');
  }
  return Number(texto);
}

// La restricción UNIQUE de nombre se traduce a 409.
function esNombreRepetido(err) {
  return err.code === 'SQLITE_CONSTRAINT' && err.message.includes('UNIQUE');
}

// Corrección 1: búsqueda con consulta parametrizada (una comilla ya no rompe el SQL).
app.get('/api/etiquetas', async (req, res) => {
  const buscar = req.query.buscar ?? '';
  if (typeof buscar !== 'string') {
    throw new ErrorHttp(400, 'buscar está repetido o mal formado');
  }
  const textoEscapado = buscar.replace(/[\\%_]/g, '\\$&');
  const filas = await consultarTodos(
    "SELECT id, nombre FROM etiquetas WHERE nombre LIKE ? ESCAPE '\\' ORDER BY id",
    [`%${textoEscapado}%`]
  );
  res.status(200).json(filas);
});

// Corrección 2: se responde una sola vez y solo después de terminar el INSERT.
app.post('/api/etiquetas', async (req, res) => {
  const nombre = leerNombre(req.body);
  try {
    const { ultimoId } = await ejecutar('INSERT INTO etiquetas (nombre) VALUES (?)', [nombre]);
    res.status(201).json({ id: ultimoId, nombre });
  } catch (err) {
    if (esNombreRepetido(err)) {
      throw new ErrorHttp(409, 'Ya existe una etiqueta con ese nombre');
    }
    throw err;
  }
});

// Corrección 3: PATCH revisa las filas afectadas (404 si el id no existe).
app.patch('/api/etiquetas/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const nombre = leerNombre(req.body);
  try {
    const { cambios } = await ejecutar('UPDATE etiquetas SET nombre = ? WHERE id = ?', [nombre, id]);
    if (cambios === 0) {
      throw new ErrorHttp(404, 'Etiqueta no encontrada');
    }
    res.status(200).json({ id, nombre });
  } catch (err) {
    if (esNombreRepetido(err)) {
      throw new ErrorHttp(409, 'Ya existe una etiqueta con ese nombre');
    }
    throw err;
  }
});

// Corrección 3: DELETE revisa las filas afectadas (204 sin cuerpo o 404).
app.delete('/api/etiquetas/:id', async (req, res) => {
  const id = leerId(req.params.id);
  const { cambios } = await ejecutar('DELETE FROM etiquetas WHERE id = ?', [id]);
  if (cambios === 0) {
    throw new ErrorHttp(404, 'Etiqueta no encontrada');
  }
  res.status(204).end();
});

// Ruta inexistente: 404 en JSON.
app.use((req, res, next) => {
  next(new ErrorHttp(404, 'Ruta no encontrada'));
});

// Corrección 4: middleware central. Todo error termina en una respuesta JSON
// y el servidor sigue atendiendo la siguiente petición.
app.use((err, req, res, next) => {
  if (err instanceof ErrorHttp) {
    return res.status(err.estado).json({ error: err.message });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo no es un JSON válido' });
  }
  console.error('Error interno:', err.message);
  return res.status(500).json({ error: 'Error interno del servidor' });
});