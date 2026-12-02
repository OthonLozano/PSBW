// Router de operaciones: /api/operaciones/division y /api/operaciones/raiz
const express = require('express');
const { ErrorHttp } = require('../errores');

const router = express.Router();

// Número decimal escrito en texto: 12, -3, 4.5, .5, 1e3 (no acepta hex ni espacios).
const PATRON_NUMERO = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

// Lee un query param, lo convierte a número y lanza 400 si no es válido.
function leerNumero(query, nombre) {
  const texto = query[nombre];

  if (texto === undefined) {
    throw new ErrorHttp(400, `Falta el parámetro ${nombre}`);
  }
  if (typeof texto !== 'string') {
    throw new ErrorHttp(400, `El parámetro ${nombre} está repetido o mal formado`);
  }
  if (texto.trim() === '') {
    throw new ErrorHttp(400, `El parámetro ${nombre} está vacío`);
  }
  if (!PATRON_NUMERO.test(texto)) {
    throw new ErrorHttp(400, `El parámetro ${nombre} no es numérico`);
  }

  const numero = Number(texto);
  if (!Number.isFinite(numero)) {
    throw new ErrorHttp(400, `El parámetro ${nombre} no es finito`);
  }
  return numero;
}

router.get('/division', (req, res) => {
  const a = leerNumero(req.query, 'a');
  const b = leerNumero(req.query, 'b');

  if (b === 0) {
    throw new ErrorHttp(422, 'Operación no permitida: división entre cero');
  }

  const resultado = a / b;
  if (!Number.isFinite(resultado)) {
    throw new ErrorHttp(422, 'Operación no permitida: el resultado no es finito');
  }
  res.status(200).json({ resultado });
});

router.get('/raiz', (req, res) => {
  const valor = leerNumero(req.query, 'valor');

  if (valor < 0) {
    throw new ErrorHttp(422, 'Operación no permitida: raíz de un número negativo');
  }
  res.status(200).json({ resultado: Math.sqrt(valor) });
});

// Ruta solo para demostrar el 500. Existe únicamente con SIMULAR_FALLO=1.
if (process.env.SIMULAR_FALLO === '1') {
  router.get('/fallo-simulado', () => {
    throw new Error('Fallo interno simulado con detalles que no deben mostrarse');
  });
}

module.exports = router;