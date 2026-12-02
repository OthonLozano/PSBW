// Ejercicio 4 · Router y manejo centralizado de errores
// Express sin base de datos. Puerto: 3004

const express = require('express');
const rutasOperaciones = require('./rutas/operaciones');
const { ErrorHttp } = require('./errores');

const app = express();
const PUERTO = 3004;

app.use('/api/operaciones', rutasOperaciones);

// Ruta inexistente: se envía al middleware central como 404.
app.use((req, res, next) => {
  next(new ErrorHttp(404, 'Ruta no encontrada'));
});

// Middleware central de errores (cuatro parámetros).
app.use((err, req, res, next) => {
  if (err instanceof ErrorHttp) {
    return res.status(err.estado).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PUERTO, () => {
  console.log(`Ejercicio 4 escuchando en http://localhost:${PUERTO}`);
});