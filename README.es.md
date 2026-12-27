# SPECTRA

**SPEC**ificaciones + **TRA**zabilidad: el nombre reúne dos capacidades.
Las especificaciones expresan el comportamiento esperado del dominio; la
trazabilidad las relaciona con decisiones, implementación y criterios de
aceptación. Un enlace no prueba que el comportamiento funcione: para afirmarlo
hace falta evidencia ejecutada y vinculada al alcance correcto.

[Autoría y procedencia](docs/ecosystem/AUTHORSHIP.md) · [Gobernanza del ecosistema GUIDO SDD](docs/ecosystem/README.md)

> **S**ource · **P**roduct · **E**xhaustive · **C**ontractual · **T**ruth · **R**econstructable · **A**gentic

**El framework de especificación diseñado para ser consumido por IA, no por humanos.**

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

Spectra es un framework para escribir especificaciones que una IA puede consumir directamente — sin ambigüedad, sin contexto adicional, sin que la corrijas en cada paso.

No es documentación técnica. No es un README. No son comentarios en el código.

Es una **fuente propuesta de verdad del dominio**: reglas de negocio, invariantes, contratos, normativa y decisiones estructuradas en 13 capas para dar contexto consistente a los agentes.

```
Tú defines el dominio  →  Spectra estructura las specs  →  La IA construye, mantiene y evoluciona el sistema
```

---

## Qué hace diferente a Spectra

| | Documentación tradicional | OpenSpec | **Spectra** |
|---|---|---|---|
| **Destinatario** | Humanos | Agentes de código | Agentes de dominio |
| **Qué describe** | Cómo funciona | Cómo evoluciona el código | Qué es el sistema |
| **Incluye normativa** | Rara vez | No | Sí, obligatorio |
| **Incluye invariantes** | No | No | Sí, booleanas |
| **Reconstrucción** | Imposible | Parcial | Total |
| **Capa** | Sobre el código | Sobre el código | Antes del código |

**Spectra y OpenSpec no compiten — son capas distintas. Spectra va primero.**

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

Las capas 00-11 son **estáticas** — definen el dominio. La capa 12 es **viva** — el agente la actualiza automáticamente al final de cada iteración.

Cada capa tiene un formato exacto. Cada elemento tiene un ID único. Todo está referenciado cruzadamente.

---

## Instalación

### Via npm (recomendado)

```bash
npm install -g @guimiran/spectra
spectra init
```

### Vía pip

La rueda `0.6.0` está preparada con el nombre `spectra-sdd`.
Una vez publicada en PyPI:

```bash
python -m pip install spectra-sdd==0.6.0
spectra init
```

Requiere Python 3.9+ y Node.js 18+ en el PATH. La rueda incluye el mismo
CLI y no descarga paquetes npm al ejecutarse. Usa un solo método de
instalación por entorno: los dos proporcionan el comando `spectra`.
Para probar esta misma versión desde un clon del repositorio, ejecuta
`python -m pip install .` desde su raíz.

Consulta la [guía de distribución](docs/guides/distribution-0.5.0.md).

### Via Git

```bash
git clone https://github.com/GuiMiran/spectra.git
cp -r spectra/.spectra tu-proyecto/.spectra
cp spectra/SPECTRA-PROMPT.md tu-proyecto/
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
- Construir la app sin que expliques cada decisión
- Respetar los invariantes al generar código
- Detectar conflictos con las reglas de negocio
- Reconstruir el sistema completo si algo se rompe

### 4. Tú evolucionas las specs, la IA evoluciona el sistema

Cuando cambia una regla de negocio, cambias la spec. El agente propaga el cambio correctamente porque entiende el dominio completo.

---

## Evidencia registrada y planificación de solo lectura

Por defecto `spectra trace` escanea `src`, `lib`, `app`, `components`, `pages`, `api` y `services`. En monorepos usa `--src packages/core/src` (repetible) o `.spectra/trace.config.json` con `{ "schemaVersion": 1, "sourceRoots": ["packages"], "exclude": ["node_modules", "dist"] }` ([ADR-0024](docs/architecture/decisions/0024-trace-source-roots.md)).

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

---

## Evolución controlada de agentes (MVP)

Spectra puede convertir gaps medidos de SPECTRA-TRACE, coverage-map y Allure en
una organización versionada de agentes especializados:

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
código fuente, límites, credenciales, reglas de evaluación ni controles. MCP,
creación de PR y re-ejecución son etapas de extensión explícitas, pero permanecen
desactivadas hasta disponer de adaptadores revisados y aprobación externa.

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

Ver [guía completa de visibilidad](docs/guides/agent-visibility.md).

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
├── README.md                     ← estás aquí
├── MANIFESTO.md                  ← los 7 principios de SPECTRA
├── SPECTRA-PROMPT.md             ← el prompt universal (rellena y usa)
├── AGENTS.md                     ← contrato de navegación para agentes
├── docs/guides/variable-reference.md ← qué poner en cada variable
├── layers/
│   ├── 00-vision.md
│   ├── 01-glosario.md
│   ├── 02-historias.md
│   ├── 03-reglas-negocio.md
│   ├── 04-invariantes.md
│   ├── 05-contratos.md
│   ├── 06-politicas.md
│   ├── 07-eventos.md
│   ├── 08-agentes.md
│   ├── 09-skills.md
│   ├── 10-workflows.md
│   ├── 11-criterios-aceptacion.md
│   └── 12-trace.md               ← SPECTRA-TRACE · matriz bidireccional viva
├── examples/
│   └── EJEMPLO-RELLENADO-SAAS-GESTION.md ← ejemplo rellenado
├── docs/reference/               ← comparativas y material de referencia
└── harness/                      ← matriz SPECTRA y verificación del repositorio
```

---

## Empieza ahora

```bash
# 1. Clona el repo
git clone https://github.com/tuusuario/spectra

# 2. Abre el prompt universal
# spectra/SPECTRA-PROMPT.md

# 3. Rellena las variables con la guía
# spectra/docs/guides/variable-reference.md

# 4. Pega el prompt en Claude, GPT-4o o Gemini

# 5. Guarda las 13 capas generadas en tu repo
# Las specs SON tu proyecto. El código es un artefacto derivado.
```

---

## Por qué esto importa ahora

Los agentes de IA están pasando de asistentes a ejecutores autónomos. La diferencia entre un agente que funciona bien y uno que falla no está en el modelo — está en si el agente conoce el dominio en el que opera.

Spectra es la infraestructura de conocimiento que los agentes necesitan para operar solos.

**Las specs no son documentación. Son el sistema.**

---

## Licencia

CC BY-NC-ND 4.0 — léelo, úsalo, acredítalo. Sin derivados. Sin uso comercial sin permiso.

Copyright © 2025 Guido Miranda Mercado. Todos los derechos reservados.

---

*Spectra fue construido con IA, describe cómo construir con IA, y es el manual que la IA usa para mantenerse. Esa recursividad no es accidental — es el punto.*
