// Ejercicio 2 · Estadísticas con filtros
// Express sin base de datos. Puerto: 3002

const express = require('express');

const app = express();
const PUERTO = 3002;

app.use(express.json());

// Un valor es válido si es de tipo number y finito (no NaN ni Infinity).
function esNumeroFinito(valor) {
  return typeof valor === 'number' && Number.isFinite(valor);
}

// Calcula cantidad, promedio (2 decimales), mínimo y máximo de un arreglo.
function calcularEstadisticas(valores) {
  if (valores.length === 0) {
    return { cantidad: 0, promedio: null, minimo: null, maximo: null };
  }
  const suma = valores.reduce((acumulado, valor) => acumulado + valor, 0);
  return {
    cantidad: valores.length,
    promedio: Math.round((suma / valores.length) * 100) / 100,
    minimo: valores.reduce((menor, valor) => (valor < menor ? valor : menor)),
    maximo: valores.reduce((mayor, valor) => (valor > mayor ? valor : mayor))
  };
}

app.post('/api/estadisticas', (req, res) => {
  const cuerpo = req.body;

  if (typeof cuerpo !== 'object' || cuerpo === null || Array.isArray(cuerpo)) {
    return res.status(400).json({ error: 'El cuerpo debe ser un objeto JSON' });
  }
  if (!Array.isArray(cuerpo.mediciones) || cuerpo.mediciones.length === 0) {
    return res.status(400).json({ error: 'mediciones debe ser un arreglo no vacío' });
  }

  // 1. Se valida el arreglo completo y los límites presentes.
  const errores = [];
  cuerpo.mediciones.forEach((valor, indice) => {
    if (!esNumeroFinito(valor)) {
      errores.push({ campo: 'mediciones', indice, valor, motivo: 'Debe ser un número finito' });
    }
  });

  const tieneMinimo = Object.hasOwn(cuerpo, 'minimo');
  const tieneMaximo = Object.hasOwn(cuerpo, 'maximo');

  if (tieneMinimo && !esNumeroFinito(cuerpo.minimo)) {
    errores.push({ campo: 'minimo', valor: cuerpo.minimo, motivo: 'Debe ser un número finito' });
  }
  if (tieneMaximo && !esNumeroFinito(cuerpo.maximo)) {
    errores.push({ campo: 'maximo', valor: cuerpo.maximo, motivo: 'Debe ser un número finito' });
  }

  if (errores.length > 0) {
    return res.status(400).json({ errores });
  }

  if (tieneMinimo && tieneMaximo && cuerpo.minimo > cuerpo.maximo) {
    return res.status(400).json({ error: 'minimo no puede ser mayor que maximo' });
  }

  // 2. Filtro inclusivo. filter() crea un arreglo nuevo: no modifica el recibido.
  const seleccionadas = cuerpo.mediciones.filter((valor) =>
    (!tieneMinimo || valor >= cuerpo.minimo) &&
    (!tieneMaximo || valor <= cuerpo.maximo)
  );

  // 3. Sin coincidencias devuelve cantidad 0 y nulls (no se divide entre cero).
  return res.status(200).json(calcularEstadisticas(seleccionadas));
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
  console.log(`Ejercicio 2 escuchando en http://localhost:${PUERTO}`);
});