# Guion Maestro de Exposición: Modelado Estocástico y Temporal de GitHub Archive
## Cadenas de Markov, Centralidad PageRank y Pronóstico SARIMA Circadiano
**Materia:** DAT-262 · Análisis de Series de Tiempo y Procesos Estocásticos  
**Universidad:** Universidad Mayor de San Andrés (UMSA)  
**Investigadora / Expositora:** Serrano Mamani Raquel Araceli  
**Modalidad de Soporte:** Dashboard Analítico Interactivo 100% Offline (`index.html`)

---

## 📋 Resumen Ejecutivo y Ficha Técnica de la Exposición

* **Tiempo Estimado Total:** 18 a 20 minutos (ajustable a formato relámpago de 10 min o defensa de tesis de 30 min).
* **Narrativa Central (*Storytelling*):** Conectar la micro-decisión probabilística de un desarrollador individual pulsando teclas frente a su terminal, con la macro-ola circadiana planetaria de 25.89 millones de eventos que oscila con la rotación de la Tierra.
* **Estructura del Escenario:**
  1. **Pantalla Principal:** Proyector con la aplicación web interactiva en vivo (`http://127.0.0.1:8080/` o `index.html`).
  2. **Vistas Clave a Navegar:** *Overview* $\to$ *Markov (Cap. 3)* $\to$ *PageRank (Cap. 3)* $\to$ *SARIMA (Cap. 6)* $\to$ *Validación y Evidencia (Cap. 6)*.

---

## ⏱️ Cronograma General de la Exposición (18-20 Minutos)

| Bloque | Sección temática | Tiempo | Foco central |
| :--- | :--- | :--- | :--- |
| **Acto I** | **Apertura & Gancho Inicial** | 00:00 – 02:30 | La escala del problema: 25.89M eventos, 66.8 GB y las dos lentes de observación. |
| **Acto II** | **Nivel Micro I: Cadenas de Markov** | 02:30 – 05:45 | Espacio de estados, matriz de transición $P$, absorbencia de `PushEvent` y distribución $\pi$. |
| **Acto III** | **Nivel Micro II: Grafo & PageRank** | 05:45 – 09:00 | Red compleja (36k nodos), centralidad con $d=0.85$, supernodos CI/CD e IA, flujo en Cytoscape. |
| **Acto IV** | **Nivel Macro I: La Geografía del Código** | 09:00 – 12:30 | Ciclo $s=24$, Mapa Solar Mundial, valles/picos transatlánticos y anatomía Humanos vs Bots. |
| **Acto V** | **Nivel Macro II: SARIMA & Mesa de Autopsia** | 12:30 – 16:30 | Ecuación matemática, partición pura (144h/24h), autopsia forense y la paradoja del MAE. |
| **Acto VI** | **Diagnóstico Riguroso & Cierre** | 16:30 – 19:00 | Ruido blanco en residuos (Ljung-Box), honestidad científica (Jarque-Bera) y síntesis final. |
| **Q&A** | **Ronda de Preguntas del Jurado** | 19:00 – 25:00 | Defensa técnica de decisiones metodológicas y supuestos estocásticos. |

---

## 🎭 Guion Escena por Escena: Diálogo, Puntos Clave y Acciones en Pantalla

```
                                  [PANTALLA: Pestaña "Overview"]
```

### ACTO I: El Gancho y la Pregunta Central (00:00 – 02:30)
**Objetivo:** Captar atención inmediata, establecer la magnitud de los datos y plantear las dos preguntas de investigación.

#### 🎙️ Diálogo del Expositor:
> *"Buenos días, miembros del tribunal y compañeros. Cada segundo, en algún rincón del planeta, un ingeniero de software guarda cambios, una inteligencia artificial genera código, o un servidor automatizado lanza un despliegue a producción en GitHub.*
>
> *La pregunta que guía este proyecto no es solo técnica, sino científica: **¿Cómo late el cerebro digital de la humanidad? ¿Sigue el comportamiento de los desarrolladores leyes estocásticas predecibles a nivel individual, y responde la actividad global agregada a la física de la rotación terrestre?**
>
> *Para responderlo, procesamos la telemetría pública de **GitHub Archive** a través de dos lentes matemáticas complementarias:*
> 1. *Una **Lente Microscópica (Capítulo 3)**: Un corte de alta resolución de 1 hora continua (10 de marzo, 12:00 UTC) con **161,817 eventos**, modelada mediante **Cadenas de Markov de tiempo discreto** y redes complejas de centralidad **PageRank**.*
> 2. *Una **Lente Macroscópica (Capítulo 6)**: Una serie temporal continua de 7 días completos (168 horas), con **25,893,575 eventos** y más de 66 GB de datos brutos, modelada mediante un proceso estocástico **SARIMA estacional**.*
>
> *Nuestra aplicación opera de forma **100% local y determinista**: no depende de servidores externos ni librerías en la nube; toda la evidencia matemática y gráfica está precalculada y lista para su auditoría."*

#### 🎯 Puntos Clave a Destacar:
* El dataset no es una muestra sintética: son **25.89 millones de eventos reales**.
* La separación metodológica: Micro (comportamiento individual y redes) vs Macro (agregación horaria y series de tiempo).
* Ingeniería de datos rigurosa: Partición sin fuga de información (*train-test split* estricto).

#### 🖱️ Acción en Pantalla:
1. Señalar los 6 KPIs principales de la pestaña `Overview` (Eventos macro: 25.89M, Horizonte: 168h, Micro: 161.8k).
2. Hacer scroll breve por la ficha técnica de la muestra.

---

```
                                  [PANTALLA: Pestaña "Markov"]
```

### ACTO II: Nivel Micro I – ¿Qué hace un desarrollador? Cadenas de Markov (02:30 – 05:45)
**Objetivo:** Demostrar cómo se modela el comportamiento secuencial de eventos como un proceso estocástico markoviano.

#### 🎙️ Diálogo del Expositor:
> *(Cambiando a la pestaña Markov)*
> *"Empecemos por el nivel micro. Si observamos a un desarrollador que acaba de hacer un `PushEvent` (subir código al repositorio), ¿qué probabilidad hay de que su siguiente acción sea abrir un Pull Request, comentar una incidencia o volver a subir código?*
>
> *Definimos un proceso estocástico $\{X_t\}_{t \ge 0}$ sobre un **espacio de estados finito** $S$ compuesto por los **16 tipos canónicos de eventos** de GitHub.*
>
> *Al construir la **matriz de transición estocástica** $P \in \mathbb{R}^{16 \times 16}$ sobre las 161,816 transiciones observadas en la hora, descubrimos un hallazgo fundamental:*
> *La diagonal revela que `PushEvent` actúa como un **atractor gravitacional estocástico**: la probabilidad de auto-transición $P(\text{Push} \to \text{Push})$ es de **84.52%**.*
> *Si un usuario realiza un push, hay casi un 85% de probabilidad de que la siguiente acción registrada en la plataforma sea otro push. El segundo camino más frecuente es la creación de ramas o repositorios (`CreateEvent`) con un 9.35%.*
>
> *Al resolver el sistema algebraico invariante:*
> $$\pi P = \pi \quad \text{con} \quad \sum_{i=1}^{16} \pi_i = 1$$
> *obtenemos la **distribución estacionaria** $\pi$. El vector nos indica que a largo plazo, el sistema pasará el **80.28% del tiempo en PushEvent**, el **9.33% en CreateEvent**, el **3.51% en DeleteEvent** y solo un **2.34% en PullRequestEvent**.*
>
> *Aplicando el teorema del **tiempo medio de primer retorno** $\mu_i = \frac{1}{\pi_i}$, encontramos que un PushEvent reaparece en promedio cada **1.25 eventos**, mientras que un PullRequestEvent requiere una espera media de **42.7 eventos** para volver a manifestarse."*

#### 🎯 Puntos Clave a Destacar:
* **Propiedad de Markov:** La acción futura depende únicamente del estado inmediatamente presente: $P(X_{t+1} = j \mid X_t = i, \dots, X_0 = i_0) = P(X_{t+1} = j \mid X_t = i)$.
* **Ergodicidad:** La cadena es irreducible y aperiódica (todos los estados se comunican), garantizando la existencia de un vector estacionario único $\pi$.
* El contraste entre desarrollo (código puro / Push) y colaboración (lectura y revisión / Pull Requests).

#### 🖱️ Acción en Pantalla:
1. Hacer clic en la tarjeta de `PushEvent` en la matriz para ver su fila de probabilidades resaltada.
2. Mostrar el selector interactivo de estados para exhibir el vector $\pi$ y los tiempos de retorno.

---

```
                                  [PANTALLA: Pestaña "PageRank"]
```

### ACTO III: Nivel Micro II – ¿Quién domina el código? Redes y PageRank (05:45 – 09:00)
**Objetivo:** Explicar la proyección bipartita de la red, la teoría de PageRank y mostrar la animación de flujo interactiva.

#### 🎙️ Diálogo del Expositor:
> *(Cambiando a la pestaña PageRank)*
> *"El análisis de Markov nos dice **qué** tipo de evento ocurre, pero no **dónde** se concentra el poder del ecosistema. Para eso, proyectamos las interacciones de los 64,307 usuarios sobre los 93,246 repositorios, construyendo un **grafo dirigido de co-ocurrencia y dependencia** de 36,281 nodos y 41,902 aristas.*
>
> *Para identificar los núcleos tecnológicos virales de esa hora, implementamos el algoritmo clásico de **PageRank** con factor de amortiguamiento $d = 0.85$:*
> $$PR(u) = \frac{1-d}{N} + d \sum_{v \in B_u} \frac{PR(v)}{L(v)}$$
>
> *¿Qué revela este ranking? No premia repositorios con estrellas decorativas; premia **flujo e intermediación algorítmica**.*
> *El repositorio Top 1 absoluto es `aiandbotsgalore/copy-spaces-to-youtube-pipeline` con un score de $0.002575$, seguido de espejos automáticos como `easylist-mirror` y herramientas de integración continua como `alire-crates-ci`.*
>
> *En este lienzo interactivo, visualizado mediante Cytoscape, pueden observar la arquitectura topológica: no es una red aleatoria de Erdős–Rényi, sino una **red libre de escala con distribución de grado en ley de potencia** ($P(k) \sim k^{-\gamma}$). Un puñado de supernodos absorbe la inmensa mayoría del flujo.*
>
> *Si activamos la **animación de partículas**, vemos cómo viajan los pulsos de transición entre los repositorios en la hora analizada, demostrando que la actividad de GitHub está dominada por cadenas de automatización y bots."*

#### 🎯 Puntos Clave a Destacar:
* Factor de amortiguamiento $d = 0.85$: Simula al "navegante aleatorio" que en el 15% de los casos salta a cualquier otro repositorio.
* Naturaleza de los supernodos: Predominio de repositorios relacionados con **Inteligencia Artificial, CI/CD y webhooks automatizados**.
* Visualización en vivo: Cytoscape con renderizado en Canvas de 60 FPS.

#### 🖱️ Acción en Pantalla:
1. Activar el botón **"Reproducir Flujo"** para mostrar las partículas viajando por las aristas.
2. Hacer clic en el nodo Top 1 (`aiandbotsgalore/...`) para desplegar su ficha de auditoría lateral.
3. Cambiar de vista concéntrica a vista force-directed (*Cose*) brevemente.

---

```
                                  [PANTALLA: Pestaña "SARIMA"]
```

### ACTO IV: Nivel Macro I – La Geografía del Código & la Ola Circadiana (09:00 – 12:30)
**Objetivo:** Presentar las nuevas visualizaciones del Mapa Mundial Circadiano y el Desglose Anatómico por Tipo de Evento.

#### 🎙️ Diálogo del Expositor:
> *(Cambiando a la pestaña SARIMA)*
> *"Ahora damos el salto cuántico: abandonamos la lente micro de una hora y nos elevamos a la **escala macro de 7 días completos (168 horas contiguas)** con 25.89 millones de eventos.*
>
> *Lo primero que salta a la vista en la serie temporal es una oscilación sinusoidal constante y perfecta. **¿Por qué existe esta ola diaria?** No es magia matemática; es **física planetaria**.*
>
> *Para demostrarlo, incorporamos a la aplicación **El Mapa Mundial de la Ola Circadiana: Geografía del Código**.*
> *(Moviendo el control deslizante a las 03:00 UTC)*
> *Observen qué ocurre a las **03:00 UTC**: la serie temporal cae a su **mínimo global de 141,900 eventos por hora**. Miren el mapa: la banda de luz solar está en medio del Océano Pacífico. La Costa Oeste de EE. UU. (19:00 local) y la Costa Este (22:00 local) se han desconectado. Europa duerme en plena madrugada (04:00 local) y Asia apenas despierta. El mundo descansa; la serie se hunde.*
>
> *(Moviendo el control deslizante a las 15:00 UTC)*
> *Ahora giremos la Tierra hasta las **15:00 UTC**: la serie explota en su **máximo semanal absoluto de 173,800 eventos por hora**. ¿Por qué? Se produce el **Superpico Transatlántico**: Europa está en plena tarde de oficina (Londres 15:00, Berlín 16:00), mientras simultáneamente Nueva York (10:00) y Silicon Valley (07:00) inician sus jornadas corporativas. La superposición de las dos masas de programadores más densas del planeta genera el récord de tráfico.*
>
> *Pero hay un misterio más profundo: **¿Quién compone esta ola?** Pasemos al **Desglose Anatómico de la Serie**.*
> *(Haciendo clic en 'Índice Caída Fin de Semana')*
> *Desagregamos los 25.89 millones de eventos por tipo durante las 168 horas. El hallazgo es revelador:*
> *Los eventos de colaboración y discusión humana estricta —como los **Pull Requests e Issues**— se desploman un **$-57\%$ y $-64\%$** los sábados y domingos (de 3,900 a 1,700 ev/h). Los humanos descansan el fin de semana.*
> *En cambio, los **PushEvent** solo caen un modesto **$10\%$** (retienen casi el 90%), porque los pipelines de integración continua, cronjobs, pruebas automáticas y bots no tienen horario de oficina.*
> *La serie que vamos a modelar es, por tanto, una superposición de procesos estocásticos biológicos y autómatas."*

#### 🎯 Puntos Clave a Destacar:
* La periodicidad estacional fundamental es de **$s = 24$ horas** provocada por la rotación diurna de la Tierra.
* La telemetría en tiempo real de los 6 hubs estratégicos (SV, NY, Londres, Berlín, Bangalore, Tokio).
* Demostración empírica de la dualidad Humano vs Bot en el comportamiento del fin de semana.

#### 🖱️ Acción en Pantalla:
1. Presionar **"▶ Reproducir Ola Solar"** para que el mapa gire automáticamente 1 o 2 ciclos.
2. Hacer clic en los botones del Desglose Anatómico: primero *Volumen Absoluto*, luego *Índice Caída Fin de Semana*.

---

```
                                  [PANTALLA: Pestaña "SARIMA" (Scroll hacia Ecuación y Autopsia)]
```

### ACTO V: Nivel Macro II – Arquitectura SARIMA & la Mesa de Autopsia (12:30 – 16:30)
**Objetivo:** Justificar la formulación matemática Box-Jenkins y resolver de manera contundente la "paradoja del MAE".

#### 🎙️ Diálogo del Expositor:
> *"Conociendo la física del fenómeno, pasamos al modelado formal con la metodología Box-Jenkins.*
>
> *Para justificar la necesidad de diferenciación, evaluamos la **fuerza estacional** de Wang, Smith y Hyndman: obtuvimos $F_s = 0.7036$, superando con holgura el umbral crítico de $0.64$, lo que obligó a una diferenciación estacional de orden $D=1$ con retardo $s=24$, sumada a una diferenciación regular $d=1$ para remover la tendencia.*
>
> *El modelo canónico óptimo seleccionado por minimización estricta de AIC ($-544.92$) fue un **$\text{SARIMA}(1,1,1)(0,1,1)_{24}$ con término constante** sobre la serie transformada logarítmicamente:*
> $$(1 - \phi_1 B)(1 - B)(1 - B^{24}) \ln(y_t) = c + (1 + \theta_1 B)(1 + \Theta_{24} B^{24}) \varepsilon_t$$
> *donde todos los parámetros resultaron estadísticamente significativos con $p < 0.01$: inercia autorregresiva $\phi_1 = 0.281$, amortiguamiento de choque $\theta_1 = -0.978$, componente estacional $\Theta_{24} = -0.944$ y deriva positiva constante $c = 0.000249$.*
>
> *Para evaluar el modelo con pureza científica, aplicamos una **partición temporal estricta**: las primeras 144 horas sirvieron para calibrar los parámetros, y las últimas **24 horas (lunes 16 de marzo)** se mantuvieron intocables como **Holdout fuera de muestra**.*
>
> *(Haciendo scroll a la Mesa de Autopsia del Holdout)*
> *Llegamos al momento cumbre: **La Mesa de Autopsia de Modelos**.*
> *Si revisamos las métricas crudas de error, un evaluador desprevenido podría sorprenderse:*
> *ARIMA no estacional reporta un MAE de $2,516$, mientras que SARIMA reporta un MAE de $4,847$. ¿Significa que ARIMA es mejor? **Categóricamente no, y esta gráfica lo demuestra**.*
>
> *Miren la curva de ARIMA: es una **línea recta prácticamente horizontal** trazada alrededor de los 154,000 eventos por hora. Como el lunes 16 de marzo tuvo una amplitud diurna moderada, una recta plana que pasa por el promedio aritmético acumula un desvío medio bajo por pura casualidad estadística. Pero ARIMA **no predice ningún pico ni ningún valle**. Para un ingeniero de infraestructura que deba escalar servidores a las 15:00 UTC, ARIMA es inútil.*
>
> *Por su parte, el modelo **Naive estacional ($y_{t-24}$)** se limita a copiar ayer (domingo), sufriendo un error de desfase en la transición al lunes laboral y careciendo totalmente de base probabilística.*
>
> ***SARIMA es el único modelo que reconstruye la física oscilatoria del fenómeno**, predice con precisión el momento del valle y del pico, y lo más crucial para la toma de decisiones: **genera un intervalo de confianza al 95%** que acota formalmente el riesgo operacional.*
> *Esta autopsia desmantela la paradoja del MAE: nunca se debe juzgar un modelo temporal por una métrica puntual ciega sin auditar su estructura generativa."*

#### 🎯 Puntos Clave a Destacar:
* Ecuación canónica completa: explicación intuitiva de los operadores $(1-B)$ y $(1-B^{24})$.
* La partición científica intachable: sin fuga de datos (*data leakage*).
* Desmontar la "paradoja del MAE": la diferencia entre "acertar por suerte de promedio" (ARIMA) y "modelar la dinámica física real" (SARIMA).
* Los chips de auditoría rápida: verificación puntual de cada una de las 24 horas del Holdout.

#### 🖱️ Acción en Pantalla:
1. En la Mesa de Autopsia, alternar entre **"Pronósticos Superpuestos"** y **"Curvas de Error (|eₜ|)"**.
2. Hacer clic en el chip `03h` y luego en `15h` de la barra de auditoría para mostrar la tarjeta detallada de error y validación del IC 95%.

---

```
                                  [PANTALLA: Pestaña "Validación y Evidencia" (o scroll inferior SARIMA)]
```

### ACTO VI: Diagnóstico Riguroso de Residuos & Conclusiones (16:30 – 19:00)
**Objetivo:** Exponer los contrastes de hipótesis con honestidad académica y cerrar con un mensaje de síntesis de alto impacto.

#### 🎙️ Diálogo del Expositor:
> *"La última fase del método Box-Jenkins es la auditoría de residuos $\varepsilon_t$. Un modelo solo es válido si sus residuos se comportan como ruido blanco puro.*
>
> *Sometimos los residuos a contrastes formales de hipótesis:*
> 1. ***Prueba de Ljung–Box:** Evaluada a retardo 24 ($p = 0.806$) y retardo 36 ($p = 0.832$). Al ser ambos p-valores holgadamente superiores a $0.05$, **no se rechaza la hipótesis de ruido blanco**. El correlograma ACF confirma que ninguna autocorrelación perfora las bandas críticas de Bartlett de $\pm 0.1797$. No queda estructura predecible sin extraer.*
> 2. ***Homocedasticidad:** Con $p = 0.265$, la varianza es constante a lo largo del tiempo.*
> 3. ***Honestidad Científica en Jarque–Bera:** El test de Jarque-Bera arroja un $p < 0.001$, rechazando la normalidad gaussiana estricta. ¿Por qué ocurre esto? Debido a colas pesadas (*heavy tails*) causadas por ráfagas repentinas de bots y eventos masivos en GitHub. La cobertura empírica del IC al 95% fue de $70.83\%$ frente a la nominal de $95\%$. En este proyecto no ocultamos esta limitación: la reportamos con transparencia como una consecuencia intrínseca de los datos masivos de software.*
>
> *(Cerrando con la síntesis final)*
> *Para concluir: este proyecto demuestra que los 25.89 millones de eventos de GitHub son un laboratorio vivo de procesos estocásticos.*
> *A nivel micro, **las Cadenas de Markov** nos revelaron que el desarrollo es un proceso atractor gobernado por el código (`Push`), mientras que **PageRank** desveló que la topología de la red está anclada en infraestructuras automatizadas.*
> *A nivel macro, **SARIMA** demostró que cuando millones de programadores individuales toman decisiones desconectadas, el agregado colectivo respira con una puntualidad matemática estricta sincronizada con la luz del Sol.*
>
> *Muchas gracias. Quedo a disposición del jurado para sus preguntas."*

#### 🎯 Puntos Clave a Destacar:
* Residuos no correlacionados: validación formal de Ljung-Box.
* Madurez científica: reconocer el rechazo de normalidad por *heavy tails* de bots.
* Mensaje final contundente: el puente conceptual entre el micro-evento y la macro-serie.

---

## 🛡️ Banco de Preguntas Difíciles del Jurado y Respuestas Maestras

A continuación se presentan las 7 preguntas más probables del tribunal docente, junto con la respuesta técnica exacta, justificación matemática y referencia al código:

### Pregunta 1: *"¿Por qué ARIMA no estacional tiene un MAE de 2,516 menor que el de SARIMA (4,847), y aun así afirman que SARIMA es el modelo superior?"*
* **Respuesta Maestra:**
  > *"Excelente pregunta. Esto se conoce en econometría y series de tiempo como la **paradoja de la media**. ARIMA no estacional traza una recta prácticamente plana ($y \approx 154,000$). En un día de holdout con variabilidad moderada, una línea plana minimiza mecánicamente la distancia euclidiana promedio (el MAE), pero tiene un **sesgo estructural severo**: no predice el valle de las 03:00 ni el pico de las 15:00.*
  > *Si evaluáramos el horizonte a 48 o 72 horas, ARIMA continuaría proyectando una línea horizontal inerte, mientras que SARIMA continuaría prediciendo con precisión los ciclos diarios sucesivos.*
  > *Además, los residuos de ARIMA violan flagrantemente el supuesto de ruido blanco en retardos estacionales ($p < 0.05$ en Ljung-Box), lo que descalifica a ARIMA como modelo estocástico válido. Solo SARIMA cumple las condiciones teóricas de Box-Jenkins y proporciona intervalos de confianza probabilísticos con fundamento."*

---

### Pregunta 2: *"¿Por qué transformaron la serie aplicando logaritmo natural antes de estimar el SARIMA, si el volumen de eventos son números enteros positivos?"*
* **Respuesta Maestra:**
  > *"La serie original presenta variabilidad multiplicativa: a mayor nivel promedio de actividad, mayor es la dispersión de los choques aleatorios. La transformación logarítmica $\ln(y_t)$ cumple dos propósitos estadísticos rigurosos:*
  > 1. *Estabiliza la varianza condicional, permitiendo que la prueba de heterocedasticidad no sea rechazada ($p = 0.2653$).*
  > 2. *Convierte los efectos multiplicativos estacionales en relaciones aditivas lineales:*
  >    $$\ln(y_t) = \ln(T_t \cdot S_t \cdot I_t) = \ln(T_t) + \ln(S_t) + \ln(I_t)$$
  > *Al revertir el pronóstico a la escala original de eventos, aplicamos la corrección de sesgo exponencial estándar de Granger-Newbold: $\hat{y}_t = \exp\left(\hat{\mu}_t + \frac{1}{2}\hat{\sigma}^2\right)$ para garantizar un estimador insesgado de la media."*

---

### Pregunta 3: *"¿Qué significa que la cadena de Markov sea irreducible y ergódica en el Capítulo 3, y qué garantiza eso?"*
* **Respuesta Maestra:**
  > *"Una cadena de Markov discreta es **irreducible** si todo estado es accesible desde cualquier otro estado en un número finito de pasos ($i \leftrightarrow j$). Es **aperiódica** si el máximo común divisor de los retornos a cualquier estado es 1.*
  > *En nuestra matriz de transición empírica $P$ de $16 \times 16$, todas las clases se comunican. Por el **Teorema de Perron-Frobenius**, una cadena finita, irreducible y aperiódica es **ergódica**, lo que garantiza dos propiedades teóricas fundamentales:*
  > 1. *Existe un vector de probabilidades estacionario $\pi$ único y estrictamente positivo tal que $\pi P = \pi$.*
  > 2. *Independientemente del estado en que comience el sistema ($X_0$), la distribución límite converge a $\pi$: $\lim_{n \to \infty} P^{(n)} = \mathbf{1}\pi^T$."*

---

### Pregunta 4: *"¿Por qué utilizaron un factor de amortiguamiento $d = 0.85$ en el algoritmo PageRank y no otro valor?"*
* **Respuesta Maestra:**
  > *"El valor $d = 0.85$ es el estándar canónico propuesto por Brin y Page (1998). Desde la teoría de procesos estocásticos, $d$ pondera la probabilidad de que la navegación siga la matriz de transición estocástica de la red ($M$), mientras que $(1-d)$ representa la probabilidad de 'teletransportación uniforme' a cualquier nodo del grafo:*
  > $$G = d M + \frac{1-d}{N} E$$
  > *Esta regularización transforma la matriz de adyacencia (que puede tener componentes desconectadas o nodos sin salida /*dangling nodes*/) en una matriz estocástica irreducible y primitiva, garantizando la convergencia del algoritmo por el método de las potencias."*

---

### Pregunta 5: *"La prueba de Jarque-Bera rechaza la normalidad en los residuos ($p < 0.001$). ¿Invalida esto el modelo SARIMA?"*
* **Respuesta Maestra:**
  > *"No invalida las estimaciones puntuales del modelo, pero sí impacta en la forma de las colas de la distribución de error. Por el Teorema del Límite Central y las propiedades de los estimadores de cuasi-máxima verosimilitud (QMLE), los coeficientes del modelo SARIMA siguen siendo consistentes y asintóticamente normales aun bajo no-normalidad.*
  > *El rechazo en Jarque-Bera se debe al exceso de curtosis (colas pesadas), provocado por ráfagas esporádicas de actividad automatizada de bots que generan picos atípicos en horas puntuales. Esta es una característica empírica intrínseca de los datos de software masivo, y la reportamos con honestidad académica señalando por qué la cobertura empírica fue de $70.83\%$ frente al 95% nominal."*

---

### Pregunta 6: *"¿Por qué el proyecto fue construido como una aplicación web estática sin un servidor en vivo consultando la API de GitHub?"*
* **Respuesta Maestra:**
  > *"Por tres razones de ingeniería y reproducibilidad científica:*
  > 1. *La API pública de GitHub impone un límite de 5,000 peticiones por hora con token y bloquea consultas masivas históricas; analizar 25.89 millones de eventos en tiempo real mediante la API requeriría meses de llamadas de red.*
  > 2. *El uso del archivo inmutable **GH Archive** con hashes criptográficos SHA-256 garantiza que el estudio sea **100% reproducible y auditable** por cualquier investigador.*
  > 3. *La arquitectura estática sin backend garantiza que la interfaz se ejecute de forma instantánea y fluida (a 60 FPS con Cytoscape y Plotly), permitiendo interactuar con matrices de miles de elementos sin latencia de red ni riesgo de fallos en servidores remotos."*

---

## 📌 Guía Rápida de Clics para el Expositor (*Cheatsheet*)

Lleva esta tarjeta mental durante la exposición para saber qué botones tocar exactamente en cada momento:

```text
[00:00] Pestaña "Overview" -> Mostrar los 6 KPIs principales.
[02:30] Pestaña "Markov" -> Clic en la fila "PushEvent" de la matriz -> Mostrar pi y tiempos de retorno.
[05:45] Pestaña "PageRank" -> Clic en "▶ Reproducir Flujo" -> Clic en el nodo Top 1 de la red.
[09:00] Pestaña "SARIMA" -> Scroll al Mapa Solar -> Clic en "▶ Reproducir Ola Solar" (dejar 10 seg).
[10:30] Pestaña "SARIMA" -> Mover slider a 03:00 (valle) y luego a 15:00 (pico).
[11:15] Pestaña "SARIMA" -> Clic en botón "Índice Caída Fin de Semana" (mostrar caída de PRs vs Push).
[12:30] Pestaña "SARIMA" -> Scroll a la Mesa de Autopsia -> Clic en "Curvas de Error (|eₜ|)".
[14:30] Pestaña "SARIMA" -> Clic en chip "03h" y luego chip "15h" en la barra de horas.
[16:30] Pestaña "SARIMA" -> Scroll a Diagnóstico de Residuos -> Mostrar correlograma ACF dentro de bandas.
```

---
*Documento elaborado para la defensa final del proyecto DAT-262 · UMSA · 2026.*
