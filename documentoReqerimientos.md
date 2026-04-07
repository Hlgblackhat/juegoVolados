**Simulador de Estrategias de Apuesta – Juego del Volado**

---

**1\. Introducción**

**1.1 Propósito del sistema**

El propósito del sistema es desarrollar un simulador computacional que permita analizar el comportamiento de distintas estrategias de apuesta aplicadas al juego del volado (cara o sello), mediante la ejecución de múltiples corridas simuladas.

El sistema permitirá evaluar el rendimiento de cada estrategia en función del capital inicial, las reglas de apuesta y el número de corridas ejecutadas.

---

**1.2 Alcance del sistema**

El simulador permitirá:

* seleccionar una estrategia de apuesta   
* ejecutar corridas individuales   
* ejecutar automáticamente 100 corridas   
* visualizar resultados intermedios   
* visualizar resultados finales estadísticos   
* permitir al usuario continuar o abandonar la simulación   
* registrar comportamiento del capital durante la simulación 

El sistema será implementado en **Python** y ejecutado en entorno local mediante consola interactiva.

---

**2\. Definición del problema**

El juego del volado consiste en lanzar una moneda donde existen dos posibles resultados:

* cara   
* sello 

Cada resultado tiene probabilidad:

P \= 0.5

El simulador permitirá analizar estrategias de apuesta bajo incertidumbre probabilística mediante simulación computacional.

---

**3\. Objetivo del simulador**

Simular el comportamiento de distintas estrategias de apuesta para determinar:

* probabilidad de éxito   
* probabilidad de fracaso   
* capital final promedio   
* número de corridas ganadas   
* número de corridas perdidas   
* comportamiento del capital durante la simulación 

---

**4\. Estrategias implementadas**

El sistema permitirá seleccionar entre tres estrategias:

---

**4.1 Estrategia 1: Apuesta fija**

El usuario apuesta siempre la misma cantidad en cada corrida.

Características:

* apuesta constante   
* riesgo controlado   
* crecimiento lento   
* menor probabilidad de quiebra 

Ejemplo:

Apuesta \= 10 unidades  
---

**4.2 Estrategia 2: Martingala (apuesta doble)**

El usuario duplica la apuesta después de cada pérdida.

Características:

* aumenta recuperación potencial   
* riesgo alto   
* posibilidad de pérdida total del capital 

Ejemplo:

10 → 20 → 40 → 80  
---

**4.3 Estrategia 3: Estrategia mixta**

Combina ambas estrategias:

Reglas:

* inicia con apuesta fija   
* si pierde → duplica apuesta   
* si gana → vuelve apuesta inicial 

Esto permite equilibrio entre riesgo y recuperación.

---

**5\. Parámetros del sistema**

Los valores del simulador serán definidos previamente para simplificar la ejecución.

---

**5.1 Capital inicial**

Valor fijo:

Capital inicial \= 30 unidades  
---

**5.2 Apuesta base**

Valor fijo:

Apuesta base \= 10 unidades  
---

**5.3 Número máximo de corridas**

Valor definido:

100 corridas  
---

**5.4 Meta de ganancia**

Condición de parada:

Capital final ≥ 60 unidades  
---

**5.5 Condición de pérdida total**

Condición de parada:

Capital \= 0  
---

**6\. Flujo de ejecución del sistema**

El simulador seguirá el siguiente proceso:

---

**Paso 1**

Mostrar menú principal:

Seleccione estrategia

Opciones:

1 apuesta fija  
2 martingala  
3 estrategia mixta  
---

**Paso 2**

Ejecutar corrida número 1

Mostrar:

resultado del volado  
apuesta realizada  
capital actual  
---

**Paso 3**

Mostrar opciones al usuario:

1 continuar  
2 abandonar simulación  
3 ejecutar automáticamente las 100 corridas  
---

**Paso 4**

Si el usuario selecciona:

Continuar:

ejecutar siguiente corrida  
---

**Paso 5**

Si el usuario selecciona:

Ejecutar automáticamente:

El sistema ejecuta:

corridas restantes automáticamente  
---

**Paso 6**

Mostrar resultados finales

---

**7\. Variables del sistema**

Variables principales:

| Variable | Tipo |
| ----- | ----- |
| capital | entero |
| apuesta | entero |
| resultado | string |
| corrida | entero |
| victorias | entero |
| derrotas | entero |

---

**8\. Generación de números aleatorios**

El sistema generará resultados mediante función aleatoria:

cara  
sello

Probabilidad:

50%  
50%  
---

**9\. Resultados mostrados por el sistema**

El simulador deberá mostrar:

---

**Resultados por corrida**

Número de corrida

Resultado del volado

Cantidad apostada

Capital restante

---

**Resultados finales**

Número total de corridas ejecutadas

Número de victorias

Número de derrotas

Capital final

Probabilidad experimental obtenida

---

**10\. Requisitos funcionales**

RF1

El sistema debe permitir seleccionar una estrategia

RF2

El sistema debe ejecutar corridas individuales

RF3

El sistema debe ejecutar automáticamente 100 corridas

RF4

El sistema debe mostrar resultados por corrida

RF5

El sistema debe permitir abandonar simulación

RF6

El sistema debe detener simulación si:

capital \= 0

RF7

El sistema debe detener simulación si:

capital ≥ meta definida

RF8

El sistema debe mostrar resultados finales

---

**11\. Requisitos no funcionales**

RNF1

El sistema será desarrollado en Python

RNF2

El sistema se ejecutará en consola interactiva

RNF3

El sistema deberá ser fácil de ejecutar

RNF4

El código deberá estar estructurado en funciones

RNF5

El sistema deberá usar números aleatorios simulados

