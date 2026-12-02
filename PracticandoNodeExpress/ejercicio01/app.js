// Ejercicio 1 · Conversión de duraciones por lote
// Express sin base de datos. Puerto: 3001

const express = require('express');

const app = express();
const PUERTO = 3001;

app.use(express.json());

// Devuelve el motivo por el que un elemento es inválido, o null si es válido.
function obtenerMotivoInvalido(valor) {
  if (typeof valor !== 'number') {
    return 'Debe ser de tipo number';
  }
  if (!Number.isInteger(valor)) {
    return 'Debe ser un número entero';
  }
  if (!Number.isSafeInteger(valor)) {
    return 'Está fuera del rango de enteros seguros';
  }
  if (valor < 0) {
    return 'No puede ser negativo';
  }
  return null;
}

// Convierte una cantidad de segundos en horas, minutos y segundos restantes.
function convertirDuracion(totalSegundos) {
  return {
    segundosOriginales: totalSegundos,
    horas: Math.floor(totalSegundos / 3600),
    minutos: Math.floor((totalSegundos % 3600) / 60),
    segundos: totalSegundos % 60
  };
}

app.post('/api/duraciones', (req, res) => {
  const cuerpo = req.body;

  // 1. Validación general: debe existir un objeto con un arreglo no vacío.
  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    return res.status(400).json({ error: 'El cuerpo debe ser un objeto JSON' });
  }
  if (!Array.isArray(cuerpo.segundos)) {
    return res.status(400).json({ error: 'Falta la propiedad segundos o no es un arreglo' });
  }
  if (cuerpo.segundos.length === 0) {
    return res.status(400).json({ error: 'El arreglo segundos no puede estar vacío' });
  }

  // 2. Se validan TODOS los elementos antes de convertir cualquiera.
  const errores = [];
  cuerpo.segundos.forEach((valor, indice) => {
    const motivo = obtenerMotivoInvalido(valor);
    if (motivo !== null) {
      errores.push({ indice, valor, motivo });
    }
  });

  // 3. Si hay al menos un inválido, se rechaza el lote completo.
  if (errores.length > 0) {
    return res.status(400).json({ errores });
  }

  // 4. Todos válidos: se convierten conservando el orden.
  const resultados = cuerpo.segundos.map(convertirDuracion);
  return res.status(200).json({ resultados });
});

// Ruta inexistente: 404 en JSON.
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo de errores: JSON mal formado (400) y errores inesperados (500).
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo no es un JSON válido' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor' });
});

app.listen(PUERTO, () => {
  console.log(`Ejercicio 1 escuchando en http://localhost:${PUERTO}`);
});