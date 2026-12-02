// Error con código HTTP. Lo lanzan las rutas y lo interpreta el middleware central.
class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.estado = estado;
  }
}

module.exports = { ErrorHttp };