// Ejercicio 9 · API con filtros combinados y SQLite3
// Express + SQLite3. Puerto: 3009
// Base: ejercicio09/registros.sqlite (se puede cambiar con la variable RUTA_BASE)

const path = require('node:path');
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const { buscarRegistros } = require('./consultas');

const PUERTO = 3009;
const rutaBase = path.resolve(process.env.RUTA_BASE || 'ejercicio09/registros.sqlite');
const app = express();

const PATRON_NUMERO = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;
const PATRON_ENTERO = /^[+-]?\d+$/;

// Lee un query param opcional. Devuelve {valor} o {error}.
function leerTexto(query, nombre) {
  const texto = query[nombre];
  if (texto === undefined) {
    return { valor: undefined };
  }
  if (typeof texto !== 'string') {
    return { error: `${nombre} está repetido o mal formado` };
  }
  if (texto.trim() === '') {
    return { error: `${nombre} está vacío` };
  }
  return { valor: texto };
}

function leerNumero(query, nombre) {
  const leido = leerTexto(query, nombre);
  if (leido.error || leido.valor === undefined) {
    return leido;
  }
  if (!PATRON_NUMERO.test(leido.valor)) {
    return { error: `${nombre} no es numérico` };
  }
  const numero = Number(leido.valor);
  if (!Number.isFinite(numero)) {
    return { error: `${nombre} no es finito` };
  }
  return { valor: numero };
}

function leerEntero(query, nombre, predeterminado, minimoPermitido, maximoPermitido) {
  const leido = leerTexto(query, nombre);
  if (leido.error) {
    return leido;
  }
  if (leido.valor === undefined) {
    return { valor: predeterminado };
  }
  const numero = Number(leido.valor);
  if (!PATRON_ENTERO.test(leido.valor) || !Number.isSafeInteger(numero)) {
    return { error: `${nombre} debe ser un entero` };
  }
  if (numero < minimoPermitido || numero > maximoPermitido) {
    const rango = maximoPermitido === Infinity
      ? `debe ser mayor o igual a ${minimoPermitido}`
      : `debe estar entre ${minimoPermitido} y ${maximoPermitido}`;
    return { error: `${nombre} ${rango}` };
  }
  return { valor: numero };
}

const db = new sqlite3.Database(rutaBase, sqlite3.OPEN_READONLY, (err) => {
  if (err) {
    console.error(`No se pudo abrir ${rutaBase}: ${err.message}`);
    console.error('Prepara la base con: node material_apoyo/preparar.cjs 09 ejercicio09/registros.sqlite');
    process.exit(1);
  }
  app.listen(PUERTO, () => {
    console.log(`Ejercicio 9 escuchando en http://localhost:${PUERTO}`);
    console.log(`Base utilizada: ${rutaBase}`);
  });
});

app.get('/api/registros', async (req, res) => {
  // 1. Conversión y validación de todos los query params.
  const lecturas = {
    estacion: leerTexto(req.query, 'estacion'),
    minimo: leerNumero(req.query, 'minimo'),
    maximo: leerNumero(req.query, 'maximo'),
    pagina: leerEntero(req.query, 'pagina', 1, 1, Infinity),
    limite: leerEntero(req.query, 'limite', 5, 1, 20)
  };

  const errores = Object.values(lecturas)
    .filter((lectura) => lectura.error)
    .map((lectura) => lectura.error);
  if (errores.length > 0) {
    return res.status(400).json({ errores });
  }

  const filtros = {
    estacion: lecturas.estacion.valor,
    minimo: lecturas.minimo.valor,
    maximo: lecturas.maximo.valor,
    pagina: lecturas.pagina.valor,
    limite: lecturas.limite.valor
  };

  if (filtros.minimo !== undefined && filtros.maximo !== undefined && filtros.minimo > filtros.maximo) {
    return res.status(400).json({ errores: ['minimo no puede ser mayor que maximo'] });
  }

  // 2. Se responde solo cuando termina la consulta. Si falla, Express 5
  //    envía el error al middleware de errores (500 genérico).
  const resultado = await buscarRegistros(db, filtros);
  return res.status(200).json(resultado);
});

app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Errores inesperados (incluidos los de SQLite3): 500 sin exponer SQL ni rutas.
app.use((err, req, res, next) => {
  console.error('Error interno:', err.message);
  res.status(500).json({ error: 'Error interno del servidor' });
});