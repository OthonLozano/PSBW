// Ejercicio 3 · Validaciones mediante middleware
// Express sin base de datos. Puerto: 3003

const express = require('express');

const app = express();
const PUERTO = 3003;

app.use(express.json());

// Revisa un campo y devuelve el motivo del error, o null si es válido.
function obtenerMotivoCoordenada(cuerpo, campo, limite) {
  if (!Object.hasOwn(cuerpo, campo)) {
    return 'Es obligatorio';
  }
  const valor = cuerpo[campo];
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    return 'Debe ser un número finito';
  }
  if (valor < -limite || valor > limite) {
    return `Debe estar entre -${limite} y ${limite}`;
  }
  return null;
}

// Middleware propio: valida el cuerpo antes de llegar al manejador de la ruta.
function validarCoordenadas(req, res, next) {
  const cuerpo = req.body;

  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    return res.status(400).json({
      errores: [{ campo: 'cuerpo', motivo: 'Debe ser un objeto JSON' }]
    });
  }

  // Se revisan ambos campos y se acumulan sus errores.
  const errores = [];
  const motivoLatitud = obtenerMotivoCoordenada(cuerpo, 'latitud', 90);
  const motivoLongitud = obtenerMotivoCoordenada(cuerpo, 'longitud', 180);

  if (motivoLatitud !== null) {
    errores.push({ campo: 'latitud', motivo: motivoLatitud });
  }
  if (motivoLongitud !== null) {
    errores.push({ campo: 'longitud', motivo: motivoLongitud });
  }

  // Con errores se responde 400 y NO se ejecuta el manejador de éxito.
  if (errores.length > 0) {
    return res.status(400).json({ errores });
  }

  // Datos correctos: se pasa el control a la ruta.
  next();
}

app.post('/api/coordenadas', validarCoordenadas, (req, res) => {
  const { latitud, longitud } = req.body;
  res.status(200).json({ valida: true, coordenadas: { latitud, longitud } });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo no es un JSON válido' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PUERTO, () => {
  console.log(`Ejercicio 3 escuchando en http://localhost:${PUERTO}`);
});