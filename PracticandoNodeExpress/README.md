# Practicando Node, Express y SQLite3

Tarea 3 de Programación de Sistemas Basados en Web (PSBW). Diez ejercicios independientes de API con Express 5, middleware, manejo de errores, consultas y persistencia con SQLite3.

**Autor:** Othon Lozano Vidal

## Requisitos

| Herramienta | Versión utilizada |
|---|---|
| Node.js | 24.11.1 |
| Express | 5 (`express@5`) |
| sqlite3 | 5 (`sqlite3@5`) |
| Postman Desktop | Para los ejercicios 1, 2, 3, 4, 9 y 10 |

No se necesita un servidor de base de datos. El proyecto usa **CommonJS** (`"type": "commonjs"`).

## Estructura

```
PracticandoNodeExpress/
├── ejercicio01/ … ejercicio10/   Código de cada ejercicio
├── material_apoyo/                Datos iniciales y preparador (Material_Apoyo_Tarea3.zip)
├── evidencias/                    Capturas, salidas de terminal y colección de Postman
├── package.json
├── package-lock.json
├── .gitignore                     Excluye node_modules y las bases .sqlite generadas
└── README.md
```

## Instalación

Todos los comandos se ejecutan desde la carpeta `PracticandoNodeExpress`:

```bash
npm install
```

## Preparación de las bases de datos

Las bases `.sqlite` no se suben al repositorio porque se recrean con estos comandos:

```bash
node material_apoyo/preparar.cjs 05 ejercicio05/muestras.sqlite
node material_apoyo/preparar.cjs 06 ejercicio06/observaciones.sqlite
node material_apoyo/preparar.cjs 07 ejercicio07/paquetes.sqlite
node material_apoyo/preparar.cjs 09 ejercicio09/registros.sqlite
node ejercicio10/init.cjs
```

La base del ejercicio 8 la crea su propio script al ejecutarse.

## Resumen de ejecución

| Ejercicio | Tipo | Comando | Puerto | Base de datos |
|---|---|---|---|---|
| 1 · Duraciones por lote | Express | `node ejercicio01/app.js` | 3001 | — |
| 2 · Estadísticas con filtros | Express | `node ejercicio02/app.js` | 3002 | — |
| 3 · Middleware de validación | Express | `node ejercicio03/app.js` | 3003 | — |
| 4 · Router y errores | Express | `node ejercicio04/app.js` | 3004 | — |
| 5 · Transacción | SQLite | `node ejercicio05/demo.js` | — | `ejercicio05/muestras.sqlite` |
| 6 · Filtros y paginación | SQLite | `node ejercicio06/demo.js` | — | `ejercicio06/observaciones.sqlite` |
| 7 · Actualización condicionada | SQLite | `node ejercicio07/demo.js` | — | `ejercicio07/paquetes.sqlite` |
| 8 · Relaciones y agregación | SQLite | `node ejercicio08/demo.js` | — | `ejercicio08/constelaciones.sqlite` |
| 9 · API con SQLite | Express + SQLite | `node ejercicio09/app.js` | 3009 | `ejercicio09/registros.sqlite` |
| 10 · API corregida | Express + SQLite | `node ejercicio10/app.cjs` | 3010 (`127.0.0.1`) | `ejercicio10/etiquetas.sqlite` |

## Cómo repetir las pruebas

- **Ejercicios con Express (1, 2, 3, 4, 9 y 10):** se inicia el servidor y se importa en Postman la colección `evidencias/PracticandoNodeExpress.postman_collection.json` (File → Import), que tiene una carpeta por ejercicio con todas las peticiones. Cada sección indica la entrada, el resultado esperado y el obtenido.
- **Ejercicios 5 y 7 (modifican la base):** como el preparador no sobrescribe archivos, para repetir desde el estado inicial se prepara una base con otro nombre y se pasa su ruta al script. Por ejemplo:
  ```bash
  node material_apoyo/preparar.cjs 05 ejercicio05/muestras_prueba2.sqlite
  node ejercicio05/demo.js ejercicio05/muestras_prueba2.sqlite
  ```
- **Ejercicios 6 y 8:** se pueden ejecutar las veces que se quiera; el 6 solo lee y el 8 no duplica datos.
- **Ejercicio 10:** para volver al estado inicial se borra solo la base generada y se ejecuta de nuevo `node ejercicio10/init.cjs`.

## Reglas comunes aplicadas

- Todas las consultas usan parámetros (`?`); no hay concatenación de valores en el SQL.
- Cada petición recibe una sola respuesta, y solo después de terminar la operación.
- Las API responden JSON, salvo los 204. Los números del cuerpo deben ser de tipo `number` y finitos; no se aceptan cadenas numéricas.
- En los query params se rechazan valores vacíos, repetidos, no numéricos o no finitos cuando se espera un número.

## Declaración general de uso de IA

Se utilizó Claude (Anthropic) como apoyo en toda la tarea: para interpretar el enunciado, generar el código base de cada ejercicio, diseñar los casos de prueba y redactar la documentación. Revisé el código, ejecuté cada ejercicio y comprobé todos los casos en Postman o en la terminal; las evidencias corresponden a mis propias ejecuciones. En la sección de cada ejercicio se detalla qué se solicitó, qué se incorporó y cómo funciona.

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

## Ejercicio 5 · Inserción múltiple con transacción

**Archivos:** `ejercicio05/lote.js` (función `insertarLote`) y `ejercicio05/demo.js` (demostración)
**Preparación:** `node material_apoyo/preparar.cjs 05 ejercicio05/muestras.sqlite`
**Ejecución:** `node ejercicio05/demo.js` (opcionalmente con la ruta de otra base como argumento)
**Base de datos:** `ejercicio05/muestras.sqlite` · **Puerto:** no aplica (sin Express)

**Recibe:** `insertarLote(db, muestras)`, con un arreglo de objetos `{codigo, masa_gramos}`.
**Devuelve:** una promesa que se resuelve con `{insertadas}` si todo el lote se guarda, o se rechaza con el error de validación o el de SQLite.

**Validaciones:** el lote debe ser un arreglo no vacío; cada `codigo` debe ser texto no vacío después de `trim()`; cada `masa_gramos` debe ser de tipo `number`, finito y positivo. Si alguna entrada es inválida, el lote se rechaza **antes** de iniciar la transacción, por lo que la base no se modifica.

**Funcionamiento:**
1. `BEGIN TRANSACTION`.
2. Un `INSERT` parametrizado por muestra, ejecutados uno tras otro con `await`.
3. `COMMIT` solo cuando todos terminaron.
4. Si cualquier `INSERT` falla, `ROLLBACK` y se reporta el error original.

La función `ejecutar` envuelve `db.run` en una promesa para poder esperar cada operación. El script muestra las filas antes y después de cada lote y cierra la conexión en `finally`, cuando todas las operaciones terminaron.

**Pruebas (salida completa en `evidencias/ejercicio05/salida_demo.txt`):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| Lote correcto | M011 (1.1), M012 (2.2) | COMMIT; de 2 a 4 filas | Coincide |
| Código repetido | M010 (1.2), M001 (5) | Se ejecuta el INSERT de M010, falla UNIQUE en M001, ROLLBACK; M010 no queda guardada | Coincide |
| Masa inválida | M020 (3), M021 (−4) | Rechazo por validación sin tocar la base; M020 tampoco se guarda | Coincide |
| Código vacío y masa como texto | `"   "`, `"2.5"` | Rechazo con dos errores | Coincide |
| Lote vacío | `[]` | Rechazo | Coincide |

**Dificultad:** las funciones de `sqlite3` trabajan con callbacks, y había que garantizar que el `COMMIT` ocurriera solo después de todos los `INSERT` y que el `ROLLBACK` se ejecutara ante cualquier fallo. Se resolvió envolviendo `db.run` en una promesa y usando `async/await` dentro de un bloque `try/catch`. Además, como el preparador no sobrescribe bases, para repetir la prueba desde el estado inicial se prepara una base con otro nombre y se pasa su ruta al script.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base y el script de demostración. Lo que incorporé y cómo funciona: la validación completa del lote antes de abrir la transacción, la secuencia BEGIN → INSERT → COMMIT con `ROLLBACK` en el `catch`, y los mensajes `[tx]` que muestran que el `INSERT` de M010 sí se ejecutó antes de que el `ROLLBACK` lo revirtiera. Revisé el código y comprobé la salida en la terminal.

## Ejercicio 6 · Consultas con filtros y paginación

**Archivos:** `ejercicio06/observaciones.js` (función `buscarObservaciones`) y `ejercicio06/demo.js`
**Preparación:** `node material_apoyo/preparar.cjs 06 ejercicio06/observaciones.sqlite`
**Ejecución:** `node ejercicio06/demo.js`
**Base de datos:** `ejercicio06/observaciones.sqlite`, abierta en modo solo lectura · **Puerto:** no aplica

**Recibe:** `buscarObservaciones(db, {categoria, texto, pagina, limite})`; todos los campos son opcionales.
**Devuelve:** una promesa con `{total, pagina, limite, datos}`.

**Validaciones:** `categoria` y `texto`, si se envían, deben ser texto no vacío. `pagina` y `limite` deben ser enteros; los valores predeterminados son 1 y 5, la página mínima es 1 y el límite va de 1 a 20. Con valores inválidos la promesa se rechaza **sin ejecutar ninguna consulta**.

**Funcionamiento:**
- `categoria` compara el valor completo (`categoria = ?`) y `texto` busca un fragmento con `descripcion LIKE ?`. Solo se agregan los filtros presentes, combinados con `AND` y siempre con parámetros.
- Los caracteres `%` y `_` del texto se escapan (`ESCAPE '\'`) para que se busquen de forma literal.
- Una primera consulta `COUNT(*)` obtiene el `total` de coincidencias. Una segunda consulta obtiene la página con `ORDER BY id ASC LIMIT ? OFFSET ?`, donde `OFFSET = (pagina - 1) * limite`.
- En una página fuera del rango, `datos` es `[]`, pero `total` conserva el número real de coincidencias.

**Pruebas (salida completa en `evidencias/ejercicio06/salida_demo.txt`):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| Ejemplo del PDF | flora, "hojas", pág. 2, lím. 2 | total 5; ids 6 y 10 | Coincide |
| Valores predeterminados | flora, "hojas" | total 5; pág. 1, lím. 5; ids 1, 4, 6, 10, 12 | Coincide |
| Página fuera del rango | flora, "hojas", pág. 10, lím. 2 | total 5; `datos: []` | Coincide |
| Sin coincidencias | fauna, "hojas" | total 0; `datos: []` | Coincide |
| Solo categoría | geologia | total 3; ids 3, 7, 11 | Coincide |
| Sin filtros | pág. 3, lím. 5 | total 12; ids 11 y 12 | Coincide |
| Página inválida | pág. 0 | Rechazo | Coincide |
| Límite inválido | lím. 25 | Rechazo | Coincide |
| Decimal y texto | pág. 1.5, lím. `"2"` | Rechazo con dos errores | Coincide |

**Dificultad:** mantener el `total` correcto en páginas fuera del rango. Si el total se calculara con las filas devueltas, una página vacía mostraría 0. Se resolvió separando el conteo (`COUNT(*)` con los mismos filtros) de la consulta paginada.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base y el script de demostración. Lo que incorporé y cómo funciona: la construcción dinámica del `WHERE` solo con los filtros presentes y sus parámetros, el escape de comodines en `LIKE`, y las dos consultas (conteo y página) ejecutadas después de validar. Revisé el código y comprobé la salida en la terminal.

## Ejercicio 7 · Actualizaciones condicionadas

**Archivos:** `ejercicio07/paquetes.js` (función `cambiarEstado`) y `ejercicio07/demo.js`
**Preparación:** `node material_apoyo/preparar.cjs 07 ejercicio07/paquetes.sqlite`
**Ejecución:** `node ejercicio07/demo.js` (opcionalmente con la ruta de otra base)
**Base de datos:** `ejercicio07/paquetes.sqlite` · **Puerto:** no aplica

**Recibe:** `cambiarEstado(db, id, nuevoEstado)`.
**Devuelve:** una promesa con `resultado`, que puede ser `actualizado`, `no_encontrado` o `transicion_invalida`, junto con el estado actual del paquete. Con argumentos inválidos, la promesa se rechaza y se reportan todos los errores.

**Validaciones:** `id` debe ser un entero positivo (de tipo number) y `nuevoEstado` debe ser `recibido`, `clasificado` o `despachado`.

**Funcionamiento:**
- Solo se permiten recibido → clasificado y clasificado → despachado. El objeto `ESTADO_ANTERIOR_REQUERIDO` indica, para cada destino, el único estado de origen válido.
- El `UPDATE` incluye el estado anterior esperado en el `WHERE`: `UPDATE paquetes SET estado = ? WHERE id = ? AND estado = ?`. Por eso nunca se modifica un registro cuya transición no está permitida.
- Se revisa `this.changes`: si es 1, el resultado es `actualizado`. Si es 0, una consulta distingue entre `no_encontrado` (no existe el id) y `transicion_invalida` (existe, pero el cambio no aplica: repetir, retroceder o saltar un estado).
- Hacia `recibido` no existe ninguna transición válida, por lo que no se ejecuta el `UPDATE`.

**Pruebas (salida completa en `evidencias/ejercicio07/salida_demo.txt`):**

| Caso | Entrada | Esperado | Obtenido |
|---|---|---|---|
| Salto de estado | id 1 → despachado | `transicion_invalida`; id 1 sigue `recibido` | Coincide |
| Transición permitida | id 1 → clasificado | `actualizado` | Coincide |
| Estado repetido | id 1 → clasificado | `transicion_invalida` | Coincide |
| Retroceso | id 2 → recibido | `transicion_invalida`; id 2 sigue `clasificado` | Coincide |
| No encontrado | id 999 | `no_encontrado` | Coincide |
| Argumentos inválidos | id 0, `"enviado"` | Rechazo con dos errores | Coincide |
| id como texto | `"1"` | Rechazo | Coincide |

Después de cada intento se consulta la tabla completa para demostrar su estado final.

**Dificultad:** distinguir entre «no encontrado» y «transición inválida», ya que en ambos casos el `UPDATE` afecta 0 filas. Se resolvió con una consulta adicional por id, que solo se ejecuta cuando no hubo cambios.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base y el script de demostración. Lo que incorporé y cómo funciona: el mapa de transiciones permitidas, el `UPDATE` condicionado por el estado anterior, la revisión de las filas afectadas con `this.changes` y la consulta que distingue los resultados. Revisé el código y comprobé la salida en la terminal.

## Ejercicio 8 · Relaciones y consultas agregadas

**Archivos:** `ejercicio08/constelaciones.js` (tablas, carga y `resumenConstelaciones`) y `ejercicio08/demo.js`
**Datos iniciales:** `material_apoyo/ejercicio08/datos.json`
**Ejecución:** `node ejercicio08/demo.js` (crea la base si no existe; puede ejecutarse varias veces)
**Base de datos:** `ejercicio08/constelaciones.sqlite` · **Puerto:** no aplica

**Modelo:**
- `constelaciones`: `id` entero como clave primaria; `nombre` no vacío y único.
- `estrellas`: `id` entero como clave primaria; `nombre` no vacío; `brillo_registrado` numérico y mayor o igual a 0; `constelacion_id` como clave foránea a `constelaciones.id`.

Las restricciones se aplican con `NOT NULL`, `UNIQUE`, `CHECK` y `REFERENCES`.

**Funcionamiento:**
1. `PRAGMA foreign_keys = ON` se ejecuta en la conexión y se verifica con `PRAGMA foreign_keys` (debe devolver 1) antes de insertar.
2. Las tablas se crean con `CREATE TABLE IF NOT EXISTS`, y los datos se insertan con `ON CONFLICT(id) DO NOTHING`. Así, al ejecutar de nuevo la preparación no se duplican filas, y otros errores, como `CHECK` o clave foránea, no se ocultan.
3. `resumenConstelaciones()` usa una sola consulta con `LEFT JOIN`, `COUNT(e.id)` y `AVG(e.brillo_registrado)`, agrupada por constelación y ordenada por id. El `LEFT JOIN` conserva las constelaciones sin estrellas: `COUNT(e.id)` da 0 y `AVG` da `null`.
4. Se intenta insertar una estrella con `constelacion_id = 999`; el error de clave foránea se captura y una consulta confirma que la fila no se guardó.

**Pruebas (salidas en `evidencias/ejercicio08/`):**

| Caso | Esperado | Obtenido |
|---|---|---|
| Claves foráneas | `PRAGMA foreign_keys = 1` | Coincide |
| Preparación ejecutada dos veces | 3 constelaciones y 3 estrellas en ambas | Coincide |
| Ejecución completa del script dos veces | Mismos conteos | Coincide |
| Resumen | Orion 2 y 5; Lira 1 y 8 | Coincide |
| Constelación vacía | Cisne 0 y `null` | Coincide |
| Referencia inexistente | `FOREIGN KEY constraint failed`; 0 filas con id 99 | Coincide |

**Dificultad:** evitar duplicados al volver a ejecutar el script sin usar `INSERT OR IGNORE`, que también ignoraría errores de validación como `CHECK`. Se resolvió con `ON CONFLICT(id) DO NOTHING`, que solo omite la fila cuando el id ya existe.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base y el script de demostración. Lo que incorporé y cómo funciona: la activación y verificación de `PRAGMA foreign_keys`, el modelo con sus restricciones, la carga idempotente y la consulta agregada con `LEFT JOIN`. Revisé el código y comprobé las dos ejecuciones en la terminal.

## Ejercicio 9 · API con filtros combinados y SQLite3

**Archivos:**
- `ejercicio09/app.js`: servidor, ruta y validación de query params.
- `ejercicio09/consultas.js`: módulo con el SQL (`buscarRegistros`).
- `ejercicio09/crear_copia_error.js`: copia de prueba para demostrar el 500.

**Preparación:** `node material_apoyo/preparar.cjs 09 ejercicio09/registros.sqlite`
**Ejecución:** `node ejercicio09/app.js`
**Puerto:** 3009 · **Base de datos:** `ejercicio09/registros.sqlite` (solo lectura; se puede cambiar con la variable `RUTA_BASE`)

**Recibe:** `GET /api/registros` con los query params opcionales `estacion`, `minimo`, `maximo`, `pagina` y `limite`.
**Devuelve:**

| Código | Situación |
|---|---|
| 200 | `{total, pagina, limite, datos}`, ordenado por id ascendente |
| 400 | `{errores:[...]}` con todos los parámetros inválidos, o límites invertidos |
| 404 | Ruta inexistente |
| 500 | Error de SQLite3, con un mensaje genérico; no expone SQL ni rutas internas |

**Validaciones:**
- Todos los query params llegan como texto. Un valor vacío o repetido (Express lo entrega como arreglo) se rechaza.
- `minimo` y `maximo` deben ser numéricos y finitos (expresión regular más `Number.isFinite`), y `minimo` no puede ser mayor que `maximo`.
- `pagina` y `limite` deben ser enteros; los valores predeterminados son 1 y 5, la página mínima es 1 y el límite va de 1 a 20.

**Funcionamiento:**
- La ruta solo valida y convierte; el SQL vive en `consultas.js`.
- `estacion` usa `= ? COLLATE NOCASE`, que compara el nombre completo sin distinguir mayúsculas en A-Z. Los límites usan `>=` y `<=` (inclusivos). Solo se agregan los filtros presentes, combinados con `AND` y siempre con parámetros.
- Una consulta `COUNT(*)` obtiene el total y otra la página con `ORDER BY id ASC LIMIT ? OFFSET ?`. Fuera del rango, `datos` es `[]` y `total` se conserva.
- La ruta es `async` y responde después del `await`. Si SQLite3 falla, Express 5 envía el error al middleware de errores, que registra el detalle en la consola y responde 500 genérico.

**Pruebas (Postman, carpeta Ejercicio09):**

| Caso | Query params | Esperado | Obtenido |
|---|---|---|---|
| Ejemplo del PDF | `estacion=Norte&minimo=12&maximo=20&pagina=1&limite=2` | 200; total 3; ids 1 y 4 | Coincide |
| Segunda página | igual, con `pagina=2` | 200; solo id 7 | Coincide |
| Sin distinguir mayúsculas | `estacion=norte&minimo=12&maximo=20` | 200; total 3 | Coincide |
| Sin coincidencias | `estacion=Oeste` | 200; total 0; `datos: []` | Coincide |
| Página fuera del rango | `...&pagina=5&limite=2` | 200; total 3; `datos: []` | Coincide |
| Límites invertidos | `minimo=25&maximo=10` | 400 | Coincide |
| Paginación fuera de rango | `pagina=0&limite=50` | 400; dos errores | Coincide |
| Paginación no entera | `pagina=abc&limite=2.5` | 400; dos errores | Coincide |
| Vacío y repetido | `minimo=&maximo=10&maximo=20` | 400; dos errores | Coincide |
| Sin filtros | (ninguno) | 200; total 15; ids 1 a 5 | Coincide |
| Error controlado | copia sin la tabla `registros` | 500 genérico | Coincide |
| Configuración restablecida | ejemplo del PDF con la base original | 200; total 3 | Coincide |

**Demostración del error 500:** `node ejercicio09/crear_copia_error.js` crea `registros_prueba_error.sqlite`, una copia sin la tabla `registros`. Después se arranca con `RUTA_BASE=ejercicio09/registros_prueba_error.sqlite node ejercicio09/app.js`. La consulta falla con `no such table`, y la API responde 500 sin exponer el detalle. Para restablecer, se vuelve a arrancar sin la variable. La base original nunca se modifica ni se elimina.

**Dificultad:** provocar un error real de SQLite3 sin eliminar ni alterar la base. Se resolvió con una copia de prueba y la variable `RUTA_BASE`, de modo que la configuración normal no cambia.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para generar el código base, el script de la copia de prueba y los casos de prueba. Lo que incorporé y cómo funciona: las funciones `leerTexto`, `leerNumero` y `leerEntero` convierten y validan los query params y acumulan sus errores; `buscarRegistros` arma el `WHERE` con parámetros y ejecuta el conteo y la consulta paginada; el middleware de errores convierte cualquier fallo de SQLite3 en un 500 genérico. Revisé el código y comprobé cada caso en Postman.

## Ejercicio 10 · Corrección de una API defectuosa

**Archivos:**
- `ejercicio10/app_defectuosa.cjs`: original, sin cambios.
- `ejercicio10/app.cjs`: versión corregida.
- `ejercicio10/schema.sql` y `ejercicio10/init.cjs`: preparación.

**Preparación:** `node ejercicio10/init.cjs`
**Ejecución:** `node ejercicio10/app.cjs`
**Puerto:** 3010, en `127.0.0.1` · **Base de datos:** `ejercicio10/etiquetas.sqlite`

**Rutas conservadas:** `GET /api/etiquetas?buscar=...`, `POST /api/etiquetas`, `PATCH /api/etiquetas/:id` y `DELETE /api/etiquetas/:id`.

**Reglas de entrada y error:**
- `nombre` debe ser texto no vacío después de `trim`, y los ids deben ser enteros positivos. Con datos inválidos se responde 400.
- Se mantiene la restricción `UNIQUE` de `nombre`: un nombre repetido devuelve 409, sin anunciar éxito ni detener el servidor.
- Una ruta inexistente devuelve 404 en JSON y un error inesperado devuelve 500 con un mensaje genérico.

**Correcciones y pruebas vinculadas:**

| # | Falla en `app_defectuosa.cjs` | Corrección en `app.cjs` | Prueba «antes» | Prueba «después» |
|---|---|---|---|---|
| 1 | La búsqueda concatenaba el texto en el SQL; una comilla rompía la consulta | `LIKE ? ESCAPE '\'` con parámetro; además se escapan `%` y `_` | A4: el servidor se cae con `D'Angelo` | 02: 200, encuentra `D'Angelo` |
| 2 | POST respondía 201 antes de conocer el resultado del INSERT | Se espera el INSERT con `await` y se responde una sola vez: 201 con `{id, nombre}`, o 409 si el nombre está repetido | A1: 201 falso con un nombre repetido | 01: 201 con id · 03: 409 |
| 3 | PATCH y DELETE anunciaban éxito aunque el id no existiera | Se revisa `this.changes`: 0 filas → 404; PATCH exitoso → 200; DELETE exitoso → 204 sin cuerpo | A2: 200 falso · A3: 204 falso | 04 y 05: 404 · 09: 200 · 11: 204 |
| 4 | Un `throw err` dentro de un callback terminaba el proceso o dejaba la petición sin respuesta | Las operaciones de SQLite se envuelven en promesas y las rutas `async` envían los errores al middleware central, que siempre responde JSON | A4: el proceso termina | 08: después de varios errores, una petición válida responde 200 |

**Pruebas adicionales:** nombre vacío (06) → 400; id `abc` (07) → 400; PATCH a un nombre existente (10) → 409; ruta inexistente (12) → 404 en JSON.

Capturas del «antes» y del «después» en `evidencias/ejercicio10/`. Los datos de `schema.sql` no se modificaron para ocultar ninguna falla; para repetir las pruebas se borra solo `etiquetas.sqlite` (archivo generado) y se ejecuta de nuevo `init.cjs`.

**Dificultad:** demostrar las fallas originales sin alterar los datos. Se eligieron pruebas del «antes» que no modifican la base (un nombre repetido, ids inexistentes y la búsqueda con comilla), y se ejecutaron en orden, dejando al final la que detiene el servidor.

**Uso de IA:** sí. Se utilizó Claude (Anthropic) para identificar las fallas, generar la versión corregida y diseñar las pruebas. Lo que incorporé y cómo funciona: la clase `ErrorHttp` y el middleware central concentran todas las respuestas de error; `ejecutar` y `consultarTodos` convierten los callbacks de SQLite en promesas; `leerNombre` y `leerId` validan las entradas; y `esNombreRepetido` traduce la violación de `UNIQUE` a 409. Revisé el código y comprobé cada caso en Postman.