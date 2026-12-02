# Practicando Node, Express y SQLite3

## Ejercicio 1 · Conversión de duraciones por lote

**Archivo:** `ejercicio01/app.js`
**Ejecución:** `node ejercicio01/app.js` (desde `PracticandoNodeExpress`)
**Puerto:** 3001 · **Base de datos:** no aplica

**Recibe:** `POST /api/duraciones` con `{"segundos":[...]}`.
**Devuelve:**
- 200 con `resultados`: por cada entrada, en el mismo orden, `segundosOriginales`, `horas`, `minutos` y `segundos`.
- 400 con `errores` (`indice`, `valor`, `motivo`) si algún elemento es inválido; el lote completo se rechaza.
- 400 con `error` general si falta el arreglo, está vacío o el cuerpo no es un objeto JSON válido.

**Validaciones:** cada elemento debe ser de tipo `number`, entero, dentro del rango de enteros seguros (`Number.isSafeInteger`) y mayor o igual a cero. Se validan todos los elementos antes de convertir cualquiera.

**Pruebas (Postman, carpeta Ejercicio 01):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| Lote válido | `{"segundos":[0,65,3661]}` | 200; 0 h 0 min 0 s, 0 h 1 min 5 s, 1 h 1 min 1 s | Coincide |
| Arreglo vacío | `{"segundos":[]}` | 400, error general | Coincide |
| Lote con inválidos | `{"segundos":[60,-1,"90",2.5]}` | 400, índices 1, 2 y 3, sin conversiones parciales | Coincide |
| Límite de enteros seguros | `{"segundos":[9007199254740991,9007199254740992,null]}` | 400, índices 1 y 2 | Coincide |
| Falta el arreglo | `{}` | 400, error general | Coincide |
| Método incorrecto | `GET /api/duraciones` | 404 en JSON | Coincide |

Capturas en `evidencias/ejercicio01/`.

**Dificultad:** la primera prueba devolvió 404 porque la petición se envió con GET. La ruta solo existe para POST; al cambiar el método, la respuesta fue 200. Esto también confirmó que las rutas no definidas responden 404 en JSON.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base del ejercicio y la lista de casos de prueba. Lo que incorporé y cómo funciona: la función `obtenerMotivoInvalido` revisa en orden el tipo, que sea entero, el rango seguro y el signo; un `forEach` acumula todos los errores con su índice antes de convertir, y si hay errores se rechaza el lote completo. `convertirDuracion` obtiene las horas con `Math.floor(total / 3600)` y los minutos y segundos restantes con el operador `%`, por lo que siempre quedan entre 0 y 59. Revisé el código y comprobé cada caso en Postman.

## Ejercicio 2 · Estadísticas con filtros

**Archivo:** `ejercicio02/app.js`
**Ejecución:** `node ejercicio02/app.js`
**Puerto:** 3002 · **Base de datos:** no aplica

**Recibe:** `POST /api/estadisticas` con `{"mediciones":[...],"minimo":...,"maximo":...}`; `minimo` y `maximo` son opcionales e inclusivos.
**Devuelve:**
- 200 con `cantidad`, `promedio` (redondeado a dos decimales, tipo number), `minimo` y `maximo` de las mediciones seleccionadas.
- 200 con `cantidad: 0` y `promedio`, `minimo` y `maximo` en `null` si ninguna medición coincide.
- 400 con `errores` (`campo`, `indice`, `valor`, `motivo`) si hay datos inválidos en el arreglo o en los límites.
- 400 con `error` si `minimo` es mayor que `maximo`, o si falta el arreglo o está vacío.

**Validaciones y decisiones:**
- Cada medición y cada límite presente deben ser de tipo `number` y finitos; no se aceptan cadenas numéricas.
- `Object.hasOwn` distingue un límite ausente (no restringe ese extremo) de uno presente pero inválido, como `null`.
- `filter()` crea un arreglo nuevo, por lo que el arreglo recibido no se modifica.
- Mínimo y máximo se calculan con `reduce()` en lugar de `Math.min(...arreglo)`, para no fallar con arreglos muy grandes.
- Si no hay coincidencias, se devuelve el resultado vacío sin dividir entre cero.

**Pruebas (Postman, carpeta Ejercicio02):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| Ejemplo del PDF | `{"mediciones":[12,18,23,30],"minimo":15,"maximo":25}` | 200; cantidad 2, promedio 20.5, mínimo 18, máximo 23 | Coincide |
| Sin coincidencias | `{"mediciones":[12,18,23,30],"minimo":40,"maximo":50}` | 200; cantidad 0 y `null` en los demás | Coincide |
| Límites invertidos | `{"mediciones":[12,18,23,30],"minimo":25,"maximo":15}` | 400 | Coincide |
| Dato de tipo incorrecto | `{"mediciones":[12,"18",null,30]}` | 400; índices 1 y 2 | Coincide |
| Sin límites | `{"mediciones":[12,18,23,30]}` | 200; cantidad 4, promedio 20.75, mínimo 12, máximo 30 | Coincide |

Capturas en `evidencias/ejercicio02/`.

**Dificultad:** distinguir entre un límite ausente y un límite enviado con un valor inválido. Revisar solo si el valor es `undefined` habría permitido confundir ambos casos; se resolvió con `Object.hasOwn`, que comprueba si la propiedad existe en el cuerpo.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base y los casos de prueba. Lo que incorporé y cómo funciona: `esNumeroFinito` combina `typeof` y `Number.isFinite`; primero se acumulan los errores de todo el arreglo y de los límites, después se comparan los límites entre sí, y al final se filtra y se calculan las estadísticas con `calcularEstadisticas`, que devuelve valores `null` cuando el arreglo filtrado está vacío. Revisé el código y comprobé cada caso en Postman.

## Ejercicio 3 · Validaciones mediante middleware

**Archivo:** `ejercicio03/app.js`
**Ejecución:** `node ejercicio03/app.js`
**Puerto:** 3003 · **Base de datos:** no aplica

**Recibe:** `POST /api/coordenadas` con `{"latitud":...,"longitud":...}`.
**Devuelve:**
- 200 con `{"valida":true,"coordenadas":{"latitud":...,"longitud":...}}` si los datos son correctos.
- 400 con `errores`, un arreglo de objetos `{campo, motivo}`, si hay datos inválidos; los errores de ambos campos se reportan juntos.

**Validaciones:** ambos campos son obligatorios y deben ser de tipo `number` y finitos; no se convierten cadenas. La latitud debe estar entre -90 y 90 y la longitud entre -180 y 180, con los extremos incluidos.

**Funcionamiento del middleware:** `validarCoordenadas` se coloca entre la ruta y su manejador (`app.post(ruta, validarCoordenadas, manejador)`). Revisa ambos campos con `obtenerMotivoCoordenada`, acumula los errores y, si existen, responde 400 sin llamar a `next()`, por lo que el manejador de éxito no se ejecuta. Solo con datos válidos llama a `next()` y la ruta responde 200.

**Pruebas (Postman, carpeta Ejercicio03):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| Caso válido | `{"latitud":19.18,"longitud":-96.14}` | 200, `valida: true` | Coincide |
| Extremos | `{"latitud":90,"longitud":-180}` | 200 | Coincide |
| Extremos opuestos | `{"latitud":-90,"longitud":180}` | 200 | Coincide |
| Errores en ambos campos | `{"latitud":"19.18","longitud":200}` | 400, dos errores | Coincide |
| Campos faltantes | `{}` | 400, ambos obligatorios | Coincide |
| Fuera de rango y null | `{"latitud":90.5,"longitud":null}` | 400, dos errores | Coincide |

Capturas en `evidencias/ejercicio03/`.

**Dificultad:** reportar juntos los errores de ambos campos. Si se respondía al detectar el primer error, el segundo nunca se informaba. Se resolvió revisando los dos campos antes de responder y acumulando los motivos en un arreglo.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base y los casos de prueba. Lo que incorporé y cómo funciona: una sola función, `obtenerMotivoCoordenada`, valida cualquiera de los dos campos recibiendo su nombre y su límite (90 o 180); el middleware decide entre responder 400 o llamar a `next()`. Revisé el código y comprobé cada caso en Postman.

## Ejercicio 4 · Router y manejo centralizado de errores

**Archivos:**
- `ejercicio04/app.js`: arranque del servidor, respuesta 404 y middleware central de errores.
- `ejercicio04/rutas/operaciones.js`: `express.Router` con las operaciones.
- `ejercicio04/errores.js`: clase `ErrorHttp`.

**Ejecución:** `node ejercicio04/app.js`
**Prueba del error 500:** `SIMULAR_FALLO=1 node ejercicio04/app.js`
**Puerto:** 3004 · **Base de datos:** no aplica

**Recibe:**
- `GET /api/operaciones/division?a=...&b=...`
- `GET /api/operaciones/raiz?valor=...`

**Devuelve:**

| Código | Situación |
|---|---|
| 200 | Cálculo correcto: `{"resultado":...}` |
| 400 | Parámetro ausente, vacío, repetido, no numérico o no finito |
| 422 | Operación no permitida: división entre cero o raíz de un número negativo |
| 404 | Ruta inexistente |
| 500 | Error inesperado, con el mensaje genérico `"Error interno del servidor"` |

Todos los errores tienen la forma `{"error":"mensaje"}`.

**Funcionamiento y decisiones:**
- Las rutas no construyen respuestas de error: lanzan un `ErrorHttp` con su código y su mensaje. En Express 5, un error lanzado dentro de un manejador llega automáticamente al middleware central de cuatro parámetros, que es el único lugar donde se responden los errores.
- `leerNumero` valida cualquier parámetro. Cuando un parámetro se repite, Express lo entrega como arreglo y se rechaza. Además, una expresión regular solo admite números decimales, para que `Number()` no acepte entradas como `0x10` o `Infinity`.
- Cualquier error que no sea `ErrorHttp` responde 500 con un mensaje genérico; el detalle solo se registra en la consola del servidor.
- La ruta `/fallo-simulado` existe únicamente cuando el servidor se inicia con `SIMULAR_FALLO=1`, y sirve solo para demostrar la respuesta 500. En la ejecución normal responde 404.

**Pruebas (Postman, carpeta Ejercicio04):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| División 12/3 | `division?a=12&b=3` | 200, `resultado: 4` | Coincide |
| Raíz de 81 | `raiz?valor=81` | 200, `resultado: 9` | Coincide |
| Falta un parámetro | `division?a=12` | 400 | Coincide |
| Parámetro vacío | `division?a=&b=3` | 400 | Coincide |
| Parámetro repetido | `division?a=12&a=5&b=3` | 400 | Coincide |
| No numérico | `division?a=abc&b=3` | 400 | Coincide |
| División entre cero | `division?a=12&b=0` | 422 | Coincide |
| Raíz de negativo | `raiz?valor=-4` | 422 | Coincide |
| Ruta inexistente | `potencia?a=2` | 404 | Coincide |
| Error inesperado | `fallo-simulado`, con `SIMULAR_FALLO=1` | 500 genérico | Coincide |

Capturas de Postman y de la terminal en `evidencias/ejercicio04/`.

**Dificultad:** demostrar el error 500 sin dejar una ruta de fallo activa en la aplicación normal. Se resolvió registrando esa ruta solo cuando existe la variable de entorno `SIMULAR_FALLO=1`.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base, la estructura en tres archivos y los casos de prueba. Lo que incorporé y cómo funciona: la clase `ErrorHttp` transporta el código HTTP; la función `leerNumero` centraliza la validación de los query params; y el middleware central traduce cualquier error a una respuesta JSON, distinguiendo los errores controlados del 500 genérico. Revisé el código y comprobé cada caso en Postman.