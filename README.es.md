# SPECTRA

**SPEC**ificaciones + **TRA**zabilidad: el nombre reúne dos capacidades.
Las especificaciones expresan el comportamiento esperado del dominio; la
trazabilidad las relaciona con decisiones, implementación y criterios de
aceptación. Un enlace no prueba que el comportamiento funcione: para afirmarlo
hace falta evidencia ejecutada y vinculada al alcance correcto.

[Versión en inglés](README.md) ·
[Guía rápida](docs/guides/quickstart.md) ·
[Changelog](CHANGELOG.md) ·
[AGENTS.md](AGENTS.md) ·
[Contribuir](CONTRIBUTING.md)

[Autoría y procedencia](docs/ecosystem/AUTHORSHIP.md) · [Gobernanza del ecosistema GUIDO SDD](docs/ecosystem/README.md)

> **S**ource · **P**roduct · **E**xhaustive · **C**ontractual · **T**ruth · **R**econstructable · **A**gentic

**El framework de especificación diseñado para ser consumido por IA, no por humanos.**

---

## Límites de confianza y no objetivos

Spectra estructura especificaciones de dominio, calcula la traza declarada y
comprueba evidencia **registrada**. No ejecuta las pruebas de un proyecto
consumidor y no trata una declaración como prueba de comportamiento.

| Spectra hace | Spectra no hace |
| --- | --- |
| Crear y validar las capas `.spectra/` 00–12 | Ejecutar pruebas del consumidor ni conceder un assurance PASS solo con evidencia registrada |
| Calcular SPECTRA-TRACE a partir de specs y etiquetas `@spectra` | Escribir archivos, lanzar un shell o abrir la red desde `spectra mcp` |
| Ingerir resultados Allure o TRX que un runner de confianza ya produjo | Publicar o evaluar perfiles APM; el registro permanece `NOT_EVALUATED` |
| Fallar cerrado si falta evidencia, está omitida o no coincide | Fusionar propuestas, desplegar, o tratar SADP (RFC en borrador) como protocolo implementado |

```mermaid
flowchart LR
  subgraph consumer["Proyecto consumidor"]
    specs["Specs (.spectra/00-11)"] --> trace["SPECTRA-TRACE (12)"]
    runner["Runner de pruebas independiente"] --> evidence["Evidencia registrada"]
    evidence --> verify["spectra verify (evidencia registrada)"]
    specs --> mcp["MCP de solo lectura"]
    evidence --> mcp
  end
  subgraph repository["Repositorio SPECTRA"]
    plan["Planificación Spec Kit"] --> gate["INV-SDD-001 + CI de confianza"]
    apm["Registro público APM"] --> farm["Agent Farm (catálogo estático)"]
  end
```

Son fronteras distintas: la CI del repositorio comprueba la gobernanza del
cambio, el CLI del consumidor comprueba evidencia registrada y MCP/APM exponen
datos de solo lectura. Ni el diagrama ni un perfil declarado conceden autoridad
de ejecución.

---

## Inicio en 60 segundos

Desde un proyecto que ya tiene un CLI `spectra` de confianza en el `PATH`:

```bash
spectra init
spectra validate
spectra trace
spectra verify
```

`init` crea `.spectra/`. `validate` revisa calidad y referencias cruzadas.
`trace` escribe la matriz declarada. `verify` comprueba evidencia de aceptación
registrada y falla cerrado si falta. La ruta larga está en la
[guía rápida](docs/guides/quickstart.md).

---

## Adopción en proyectos nuevos y existentes

El [protocolo de adopción 1.0.0](docs/guides/adoption-protocol.md) define dos
rutas: [greenfield](docs/guides/adoption-greenfield.md), desde la intención del
producto, y [brownfield](docs/guides/adoption-brownfield.md), desde un proyecto
existente con baseline, evidencias y brechas. Las reglas observadas, deseadas y
desconocidas se distinguen explícitamente.

La [plantilla de AGENTS.md](templates/adoption/AGENTS.template.md) orienta tanto
al constructor como al auditor; sus declaraciones deben contrastarse con las
evidencias. Adoptar Spectra no asigna un nivel GUIDO ni demuestra reconstrucción.
Son procedimientos documentados y plantillas opt-in, sin un comando de migración automática.

## El problema

Le das una tarea a un agente de IA. Le explicas qué quieres. Lo construye. Pero adivina las reglas de negocio, ignora la normativa, inventa las excepciones. A los 10 mensajes lo estás corrigiendo en cada paso.

No es un problema de la IA. Es un problema de contexto.

**La IA no falla porque sea incapaz. Falla porque no sabe lo que tú sí sabes.**

---

## La solución

Spectra es un framework para escribir especificaciones que una IA puede consumir directamente. Sus capas, identificadores y contratos ayudan a reducir supuestos ocultos y a revisar brechas.

No es documentación técnica. No es un README. No son comentarios en el código.

Es una **fuente propuesta de verdad del dominio**: reglas de negocio, invariantes, contratos, normativa y decisiones estructuradas en 13 capas para dar contexto consistente a los agentes.

```
Tú defines el dominio  →  Spectra estructura las specs  →  La IA construye, mantiene y evoluciona el sistema
```

---

## Qué hace diferente a Spectra

| | Documentación tradicional | OpenSpec | GitHub Spec Kit | **Spectra** |
|---|---|---|---|---|
| **Destinatario** | Humanos | Agentes de código | Agentes de código | Agentes de dominio |
| **Qué describe** | Cómo funciona | Cómo evoluciona el código | Cómo construir funciones | Qué es el sistema |
| **Incluye normativa** | Rara vez | No | No | Sí, obligatorio |
| **Incluye invariantes** | No | No | No | Sí, booleanas |
| **Reconstrucción** | No | Parcial | Parcial | Hipótesis a medir |
| **Capa** | Sobre el código | Sobre el código | Sobre el código | Antes del código |

**Spectra y OpenSpec no compiten — son capas distintas. Spectra va primero.**

Consulta la [comparación con OpenSpec](docs/reference/openspec-comparison.md).

---

## Las 13 capas

```
00 · Visión y Contexto        ← qué es y para quién
01 · Glosario de Dominio      ← el lenguaje canónico
02 · Historias de Usuario     ← qué necesitan los usuarios
03 · Reglas de Negocio        ← cada regla con fuente normativa
04 · Invariantes              ← condiciones siempre verdaderas
05 · Contratos de Operación   ← pre/postcondiciones por operación
06 · Políticas de Decisión    ← árboles SI/ENTONCES
07 · Eventos de Dominio       ← hechos y sus consecuencias
08 · Agentes                  ← actores autónomos del sistema
09 · Skills                   ← capacidades atómicas invocables
10 · Workflows                ← orquestación de agentes y skills
11 · Criterios de Aceptación  ← tests en lenguaje natural
──────────────────────────────────────────────────────────────
12 · SPECTRA-TRACE            ← matriz de trazabilidad agéntica
```

Las capas 00-11 son **estáticas** — definen el dominio. La capa 12 es **viva** — el agente la actualiza al final de cada iteración.

Cada capa tiene un formato exacto. Cada elemento tiene un ID único. Todo está referenciado cruzadamente.

Por defecto `spectra trace` escanea `src`, `lib`, `app`, `components`, `pages`, `api` y `services`. En monorepos usa `--src packages/core/src` (repetible) o `.spectra/trace.config.json` con `{ "schemaVersion": 1, "sourceRoots": ["packages"], "exclude": ["node_modules", "dist"] }` ([ADR-0024](docs/architecture/decisions/0024-trace-source-roots.md)). `--src` requiere Spectra `>=0.5.1` o un checkout del código fuente; no está en el CLI npm `0.5.0`.

Una etiqueta `@spectra` es una declaración, no una prueba de comportamiento.

---

## Instalación

### Via npm (recomendado)

```bash
npm install -g @guimiran/spectra
spectra init
```

Observación de registros (2026-12-27): la versión latest de
[npm](https://www.npmjs.com/package/@guimiran/spectra) es `0.5.0`; el
repositorio prepara `0.6.0`, todavía no publicada. La opción repetible
`spectra trace --src` llegó en la versión fuente `0.5.1` y está disponible
desde un checkout revisado. Comprueba `npm view @guimiran/spectra version`
y `spectra --version` antes de usar las capacidades de este README.

### Vía pip

Observación de registros (2026-12-27): [PyPI](https://pypi.org/project/spectra-sdd/)
lista `spectra-sdd` `0.4.0`. Usa un checkout revisado para instalar el CLI
actual empaquetado:

```bash
python -m pip install .
spectra --version
spectra init
```

Solo después de comprobar que `0.6.0` está publicada en PyPI, instala esa rueda:

```bash
python -m pip install spectra-sdd==0.6.0
spectra --version
spectra init
```

Requiere Python 3.9+ y Node.js 18+ en el PATH. La rueda incluye el mismo
CLI y no descarga paquetes npm al ejecutarse. Usa un solo método de
instalación por entorno: los dos proporcionan el comando `spectra`.

Consulta la [guía de distribución](docs/guides/distribution-0.5.0.md).

### Via Git

Clona Spectra en un directorio explícito. El proyecto consumidor no tiene
que ser hermano de ese clon:

```bash
git clone https://github.com/GuiMiran/spectra.git /ruta/a/spectra
cd /ruta/a/tu-proyecto
node /ruta/a/spectra/bin/spectra.js init
```

---

## Cómo funciona

### 1. Rellenas el prompt universal

```
SPECTRA-PROMPT.md contiene las variables que defines:
nombre del proyecto, sector, normativa, usuarios, módulos,
reglas conocidas, restricciones regulatorias...
```

### 2. La IA genera las 13 capas

Un LLM con el prompt completo genera la especificación estructurada de tu dominio. No es código — es conocimiento de negocio en formato machine-readable.

### 3. El agente construye con las specs como contexto

Con las specs en contexto, el agente puede:
- Recibir las mismas restricciones de dominio en cada sesión
- Respetar los invariantes al generar código
- Exponer enlaces de traza o aceptación que falten
- Producir un candidato que pruebas independientes puedan evaluar

### 4. Tú evolucionas las specs, la IA evoluciona el sistema

Cuando cambia una regla de negocio, cambias la spec primero, identificas los elementos enlazados y verificas el cambio de código de forma independiente.

---

## Referencia del CLI

| Comando | Propósito |
| --- | --- |
| `spectra init` | Crear `.spectra/` con las 13 capas |
| `spectra status` | Mostrar capas rellenadas y pendientes |
| `spectra trace` | Escanear specs y código, y escribir `.spectra/12-trace.md` |
| `spectra validate` | Validar calidad de specs y referencias cruzadas |
| `spectra verify` | Comprobar evidencia de aceptación registrada y fallar cerrado |
| `spectra mcp --root <dir>` | Arrancar el servidor MCP experimental de solo lectura por stdio |
| `spectra ingest-allure` | Importar resultados Allure a evidencia registrada y gaps |
| `spectra ingest-trx` | Importar resultados TRX nativos contra un inventario de confianza |
| `spectra agent plan` | Crear un plan acotado de solo lectura para aprobación humana |
| `spectra evolve` | Ejecutar evolución controlada de definiciones declarativas |
| `spectra evolution-status` | Mostrar versiones activas y salud de auditoría |
| `spectra prompt-status` | Mostrar la versión auditada del prompt Mother |
| `spectra --help` | Mostrar la ayuda |
| `spectra --version` | Mostrar la versión instalada |

---

## Evidencia registrada y planificación de solo lectura

SPECTRA-TRACE registra enlaces declarados. Los resultados independientes de
pruebas se pueden registrar por separado y comprobar con un gate que falla
cerrado:

```bash
spectra verify
spectra verify --require AC-001,AC-002
```

La frontera experimental de planificación valida una tarea y un contexto
limitados mediante listas permitidas:

```bash
spectra agent plan --task task.json --context context.json --provider dry-run
```

Los proveedores incluidos `dry-run` y `null` no llaman a un modelo de IA. No
tienen acceso a red, credenciales, shell ni escritura de código, y cada plan
requiere aprobación humana. Consulta la
[guía de evidencia y planificación](docs/guides/evidence-and-read-only-planning.md)
y [ADR-0002](docs/architecture/decisions/0002-evidence-and-read-only-planning.md).

Los resultados TRX nativos de .NET se importan con `spectra ingest-trx`, un
inventario esperado de confianza, un run ID explícito y el commit completo.
Allure es opcional; consulta la [guía de ingestión TRX](docs/guides/trx-ingestion.md).
Un resultado ausente, omitido o inesperado no puede producir PASS.

---

## Superficies de agentes y ecosistema

### Servidor MCP de solo lectura

`spectra mcp --root <dir>` arranca un servidor MCP local, experimental y de
solo lectura, implementado en `lib/mcp/`. Está disponible desde un checkout
del código fuente revisado (o instalado desde una compilación verificada). No se implica publicación en registros ni un paquete MCP independiente. No concede autoridad de escritura ni de ejecución.

Expone siete herramientas: `spectra_spec`, `spectra_invariants`,
`spectra_trace_forward`, `spectra_trace_reverse`, `spectra_gaps`,
`spectra_evidence` y `spectra_verify_recorded`. Nunca escribe, nunca ejecuta
un shell y nunca usa la red. Las herramientas de evidencia registrada nunca
devuelven un assurance PASS. Consulta la
[guía del servidor MCP](docs/guides/mcp-server.md).

Ejemplo de configuración de cliente, con rutas absolutas:

```json
{
  "mcpServers": {
    "spectra": {
      "command": "node",
      "args": ["/abs/path/to/spectra/bin/spectra.js", "mcp", "--root", "/abs/path/to/project"]
    }
  }
}
```

### Registro APM v1

El [registro APM público](docs/ecosystem/apm-public-registry.v1.json) lista 21
perfiles declarados. Todos están `NOT_EVALUATED`. El descubrimiento es de solo
lectura:

```bash
node scripts/apm-registry.js
```

Consulta [APM Registry v1](docs/ecosystem/APM-REGISTRY.md). Un perfil declarado
no es un agente en ejecución y no concede autoridad de ejecución.

### Catálogo público Agent Farm

Consulta el mismo snapshot en [`docs/agents/`](docs/agents/) o en
https://guimiran.github.io/spectra/agents/. El catálogo es una vista de solo
lectura de metadatos declarados. No ejecuta agentes.

### Propuesta de gobernanza SADP

[SADP](docs/rfcs/0001-sadp.md) es una RFC en borrador incorporada al
repositorio (PR #79), **no adoptado ni implementado** como protocolo.
Propone gobernanza verificable de mensajes agénticos, no un protocolo
de mensajería operativo.

---

## Gobernanza: INV-SDD-001

Cada mejora o corrección de este repositorio sigue
[INV-SDD-001](docs/sdd-change-policy.md): primero el Markdown de planificación,
después la implementación, después evidencia respaldada por CI. La aplicación
en pull requests está en la
[guía de enforcement](docs/guides/sdd-enforcement.md). Una declaración de traza
no es evidencia de comportamiento.

---

## Evolución controlada de agentes (MVP)

Spectra puede convertir gaps medidos de SPECTRA-TRACE, coverage-map, Allure y
TRX en una organización versionada de agentes especializados:

```bash
spectra evolve --init-config
spectra trace
spectra evolve --objective "Cerrar los gaps críticos de evidencia" --iterations 3
spectra evolution-status
```

El ciclo es `Objetivo → Meta-Intelligence → Architect → Agent Factory →
Orchestrator → sandbox estructurado → Evaluator → Root-Cause Analysis →
Evolution Engine → Registry`. Cada candidato se compara con el baseline activo y
solo se promociona si mejora las métricas configuradas y supera todas las
validaciones de seguridad.

El MVP solo evoluciona definiciones declarativas de agentes. No puede cambiar
código fuente, límites, credenciales, reglas de evaluación ni controles. Las
capacidades MCP, la creación de PR y la re-ejecución permanecen desactivadas
en el bucle de evolución hasta disponer de adaptadores revisados y aprobación
externa. El servidor MCP local de solo lectura es un adaptador separado y opt-in.

Consulta [Controlled Evolution](docs/architecture/controlled-evolution.md) y
[ADR-0001](docs/architecture/decisions/0001-controlled-evolution-superagents.md).

---

## Hacer Spectra Visible a Agentes

### En VS Code / Copilot

Agrega a `.instructions.md` en tu proyecto:

```markdown
## Spectra Framework

Este proyecto usa Spectra para especificación de dominio:
- Lee specs desde .spectra/ antes de hacer cambios
- Respeta invariantes en 04-invariants.md
- Aplica reglas de negocio de 03-business-rules.md
- Actualiza 12-trace.md al final de cada iteración
```

### Como Contexto Directo

Simplemente incluye las specs en tu proyecto:
```
mi-proyecto/
├── .spectra/           ← El agente las lee automáticamente
│   ├── 00-vision.md
│   ├── 01-glossary.md
│   └── ...
└── src/
```

### Via MCP (Model Context Protocol)

El servidor MCP local de solo lectura está disponible desde un checkout revisado: `node bin/spectra.js mcp --root /ruta/proyecto` (o `spectra mcp --root /ruta/proyecto` con una instalación verificada). Consulta la [guía MCP](docs/guides/mcp-server.md) para los requisitos y la configuración del cliente. No implica publicación del paquete ni autoridad de escritura.

Arranca el servidor experimental de solo lectura desde un checkout:

```bash
node /ruta/a/spectra/bin/spectra.js mcp --root /ruta/a/tu-proyecto
```

Ver [guía completa de visibilidad](docs/guides/agent-visibility.md) y la
[guía del servidor MCP](docs/guides/mcp-server.md).

---

## Demo y resultados: GastroFlow

**GastroFlow** es la demo externa de implementación del catálogo Spec Driven Development de Spectra. El código, las especificaciones, las pruebas y las instrucciones de instalación se mantienen en su propio repositorio:

> [Ver GastroFlow y sus resultados →](https://github.com/GuiMiran/GastroFlow)

---

## Plataforma modular (ejemplo)

Cómo se organiza un producto grande desde un catálogo de specs: un core compartido, módulos horizontales con licencia y verticales por sector, conectados por eventos. Incluye el contrato del core y un modelo de rentabilidad por cliente.

![Barrio modular](docs/assets/barrio-modular.svg)

Ver [plataforma modular](docs/ejemplos/plataforma-modular/README.md).

---

## Estructura del repo

```
spectra/
├── README.md                     ← versión en inglés
├── README.es.md                  ← estás aquí
├── MANIFESTO.md                  ← los 7 principios de SPECTRA
├── SPECTRA-PROMPT.md             ← el prompt universal (rellena y usa)
├── AGENTS.md                     ← contrato de navegación para agentes
├── CONTRIBUTING.md               ← invariantes de contribución
├── CHANGELOG.md                  ← notas de versión
├── docs/
│   ├── agents/                   ← catálogo público Agent Farm
│   ├── ecosystem/                ← hub GUIDO SDD y registro APM
│   └── guides/variable-reference.md
├── layers/
│   └── 12-trace.md               ← SPECTRA-TRACE · matriz bidireccional viva
├── schemas/                      ← contratos JSON versionados
├── specs/                        ← paquetes de cambio Spec Kit
├── examples/
│   └── EJEMPLO-RELLENADO-SAAS-GESTION.md
├── lib/mcp/                      ← servidor MCP de solo lectura
├── lib/trace/                    ← cálculo puro de traza
├── lib/ecosystem/                ← registro APM
├── .github/sdd/                  ← validadores INV-SDD-001
└── harness/                      ← matriz SPECTRA y verificación del repositorio
```

---

## Empieza ahora

```bash
# 1. Instala el CLI de confianza
npm install -g @guimiran/spectra

# 2. Crea las capas en tu proyecto
spectra init

# 3. Rellena SPECTRA-PROMPT.md y genera las 13 capas

# 4. Valida, traza y comprueba evidencia registrada
spectra validate
spectra trace
spectra verify
```

---

## Por qué esto importa ahora

Los agentes de IA están pasando de asistentes a ejecutores autónomos. La diferencia entre un agente que funciona bien y uno que falla no está en el modelo — está en si el agente conoce el dominio en el que opera.

Spectra es la infraestructura de conocimiento que los agentes necesitan para operar con el dominio explícito.

**Las specs no son documentación. Son el sistema.**

---

## Licencia

CC BY-NC-ND 4.0 — léelo, úsalo, acredítalo. Sin derivados. Sin uso comercial sin permiso.

Copyright © 2025 Guido Miranda Mercado. Todos los derechos reservados.

---

*Spectra fue construido con IA, describe cómo construir con IA, y es el manual que la IA usa para mantenerse. Esa recursividad no es accidental — es el punto.*
