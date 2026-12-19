/* ============================================================
   TARIFARIO SEIDOR — DATOS
   Edita este archivo para actualizar precios. No necesitas
   tocar el HTML ni el CSS. Guarda y vuelve a publicar.

   - Precios en USD.
   - "rate" en servicios individuales = tarifa según "unit".
   - "unit" = "hora" o "día". AMS se cotiza por hora; Implementación
     y Especializado se cotizan por día.
   - "price" en paquetes = precio baseline total (referencia).
   ============================================================ */

const LAST_UPDATED = "Diciembre 2026";

/* --- Servicios individuales (tarifa por hora) --- */
const INDIVIDUAL_SERVICES = [
  {
    category: "AMS",
    role: "Consultor Funcional AMS — Public",
    level: "Semi-Senior",
    rate: 68,
    unit: "hora",
    notes: "Soporte funcional nivel 2-3, mejoras menores",
  },
  {
    category: "AMS",
    role: "Consultor Funcional AMS — Private",
    level: "Senior",
    rate: 100,
    unit: "hora",
    notes: "Soporte funcional nivel 2-3, mejoras menores",
  },
  {
    category: "AMS",
    role: "Consultor Técnico AMS (ABAP / BTP)",
    level: "Senior",
    rate: 84,
    unit: "hora",
    notes: "Desarrollos correctivos y evolutivos",
  },
  {
    category: "AMS",
    role: "Basis / Infraestructura",
    level: "Senior",
    rate: 111,
    unit: "hora",
    notes: "Administración de sistemas, monitoreo",
  },
  {
    category: "AMS",
    role: "Consultor Funcional, Especialista (PM,QM,PP,EWM,TM)",
    level: "Especialista",
    rate: 128,
    unit: "hora",
    notes: "Soporte funcional nivel 2-3, mejoras menores",
  },
  {
    category: "T&M",
    role: "Consultor Funcional Back Office (FI-MM-SD)",
    level: "Senior",
    rate: 72,
    unit: "hora",
    notes: "Servicio paquetizado Time & Material, 80 HH/mes mín., remoto",
  },
  {
    category: "T&M",
    role: "Consultor Técnico Basis",
    level: "Senior",
    rate: 74,
    unit: "hora",
    notes: "Servicio paquetizado Time & Material, 80 HH/mes mín., remoto",
  },
  {
    category: "T&M",
    role: "Consultor Técnico Seguridad & Roles y Perfiles",
    level: "Senior",
    rate: 62,
    unit: "hora",
    notes: "Servicio paquetizado Time & Material, 80 HH/mes mín., remoto",
  },
  {
    category: "T&M",
    role: "Consultor Técnico ABAP",
    level: "Senior",
    rate: 65,
    unit: "hora",
    notes: "Servicio paquetizado Time & Material, 80 HH/mes mín., remoto",
  },
  {
    category: "Implementación",
    role: "Consultor Funcional — Public",
    level: "Semi-Senior",
    rate: 393,
    unit: "día",
    notes: "Diseño de procesos, configuración, workshops",
  },
  {
    category: "Implementación",
    role: "Consultor Funcional — Private",
    level: "Senior",
    rate: 578,
    unit: "día",
    notes: "Diseño de procesos, configuración, workshops",
  },
  {
    category: "Implementación",
    role: "Project Manager",
    level: "Senior",
    rate: 688,
    unit: "día",
    notes: "Gestión de proyecto, gobierno, reporting",
  },
  {
    category: "Especializado",
    role: "Arquitecto de Soluciones SAP",
    level: "Expert",
    rate: 752,
    unit: "día",
    notes: "Diseño de arquitectura, roadmap, clean core",
  },
  {
    category: "Especializado",
    role: "Especialista Integraciones (SAP BTP / CPI)",
    level: "Senior",
    rate: 487,
    unit: "día",
    notes: "Integraciones, APIs, middleware",
  },
];

/* --- Servicios empaquetados --- */
const PACKAGES = [
  {
    id: "ams-essential",
    plataforma: "private",
    badge: "AMS Essential — RISE with SAP · Private Edition",
    title: "AMS Essential — Tier 2 · Baseline",
    subtitle: "40 h/mes · 3 meses renovables",
    desc: "Soporte funcional y técnico acotado para una operación SAP ya estabilizada: una bolsa mensual fija de horas, bajo metodología ITIL y sin equipo dedicado.",
    price: 3745,
    priceUnit: "mes",
    priceNote: "· contrato de 3 meses: USD 11,236 (+ impuestos)",
    duration: "3 meses (renovables)",
    team: "25 h Funcional · 5 h ABAP · 5 h Basis puntual · 5 h Gestión",
    pptFile: "decks/SEIDOR_Alcance_AMS_Essential.pptx",
    includes: [
      "Soporte funcional multi-módulo: FI, CO, MM y SD",
      "Soporte técnico ABAP y Basis puntual",
      "Gestión de incidentes bajo ITIL (S1 a S4)",
      "Gestión y gobierno del servicio, con reporte mensual",
      "Diagnóstico acotado y recomendaciones preventivas"
    ],
    excludes: [
      "Requerimientos que excedan la bolsa mensual",
      "Proyectos, reingenierías, upgrades o rollouts",
      "Administración Basis gestionada (ver Technical Care)",
      "Licenciamiento SAP u otro software del cliente"
    ],
  },
  {
    id: "ams-technical-care",
    plataforma: "private",
    badge: "AMS Technical Care — RISE with SAP · Private Edition",
    title: "AMS Technical Care — Administración SAP Basis",
    subtitle: "Catálogo acordado · 12 meses",
    desc: "Administración técnica remota de su plataforma SAP: monitoreo 7×24, operación bajo un catálogo de actividades acordado y reportería periódica.",
    price: 5652,
    priceUnit: "mes",
    priceNote: "· contrato de 12 meses: USD 67,820 (+ impuestos)",
    duration: "12 meses (también a 24 meses)",
    team: "60 h Basis · 5 h Gestión",
    pptFile: "decks/SEIDOR_Alcance_AMS_Technical_Care.pptx",
    includes: [
      "Administración SAP Basis remota sobre el catálogo de actividades acordado",
      "Monitoreo preventivo 7×24 y guardia para incidentes críticos en productivo",
      "Toma de control y estabilización inicial; el SLA se mide desde la semana 4",
      "EWA quincenal y reportes diarios, semanales y mensuales",
      "2 talleres de 4 horas para el equipo del cliente"
    ],
    excludes: [
      "Instalación de nuevos productos, upgrades y migraciones (se cotizan por proyecto)",
      "Ambientes DEV, QA o PRD adicionales",
      "Hardware, licencias SAP y cambios de arquitectura",
      "Soporte funcional de negocio (ver Business 360)"
    ],
  },
  {
    id: "ams-business-360",
    plataforma: "private",
    badge: "AMS Business 360 — RISE with SAP · Private Edition",
    title: "AMS Business 360 — Back Office 360",
    subtitle: "100 h/mes · 6 meses",
    desc: "Soporte integral del Back Office: funcional, técnico y de gestión en una sola bolsa, con foco en cierres sensibles, integraciones y evolución continua.",
    price: 8591,
    priceUnit: "mes",
    priceNote: "· contrato de 6 meses: USD 51,547 (+ impuestos)",
    duration: "6 meses (renovables)",
    team: "60 h Funcional · 20 h ABAP / integraciones · 10 h Basis puntual · 10 h Gestión",
    pptFile: "decks/SEIDOR_Alcance_AMS_Business_360.pptx",
    includes: [
      "Soporte funcional multi-módulo con demanda recurrente",
      "Desarrollo ABAP e integraciones en la bolsa mensual",
      "Gestión de incidentes bajo ITIL (S1 a S4)",
      "Roadmap de mejora y análisis de recurrencias",
      "Oportunidades de automatización e IA"
    ],
    excludes: [
      "Demanda mayor a la bolsa contratada (se dimensiona a medida)",
      "Administración Basis por catálogo (ver Technical Care)",
      "Proyectos, upgrades o rollouts",
      "Licenciamiento SAP u otro software del cliente"
    ],
  },
  {
    id: "ams-cloud-essential",
    plataforma: "public",
    badge: "AMS Cloud Essential — GROW with SAP · Public Edition",
    title: "AMS Cloud Essential — Public Cloud Essential",
    subtitle: "40 h/mes · 3 meses renovables",
    desc: "Continuidad para SAP S/4HANA Cloud Public Edition con procesos estándar: soporte funcional y gestión del servicio en una bolsa mensual fija.",
    price: 2790,
    priceUnit: "mes",
    priceNote: "· contrato de 3 meses: USD 8,370 (+ impuestos)",
    duration: "3 meses (renovables)",
    team: "28 h Funcional · 5 h Desarrollo / Fiori · 2 h Roles y perfiles · 5 h Gestión",
    pptFile: "decks/SEIDOR_Alcance_AMS_Cloud_Essential.pptx",
    includes: [
      "Soporte funcional en FI, CO, MM y SD sobre Public Edition",
      "Fiori, roles y triage de integraciones",
      "Gestión de incidentes bajo ITIL (S1 a S4)",
      "Calendario de releases y novedades de SAP",
      "Recomendaciones de adopción"
    ],
    excludes: [
      "Preparación de releases y evolución (ver Cloud Evolution)",
      "Nuevas interfaces o proyectos (SOW independiente)",
      "Desarrollos que rompan el clean core",
      "Licenciamiento SAP"
    ],
  },
  {
    id: "ams-cloud-evolution",
    plataforma: "public",
    badge: "AMS Cloud Evolution — GROW with SAP · Public Edition",
    title: "AMS Cloud Evolution — Public Cloud Advanced",
    subtitle: "80 h/mes · 6 meses renovables",
    desc: "Evolución continua de SAP S/4HANA Cloud Public Edition: soporte, extensiones, integraciones y preparación de cada release con foco en clean core.",
    price: 6369,
    priceUnit: "mes",
    priceNote: "· contrato de 6 meses: USD 38,216 (+ impuestos)",
    duration: "6 meses (renovables)",
    team: "40 h Funcional · 15 h Integraciones / extensiones · 15 h Especialistas · 10 h Gestión",
    pptFile: "decks/SEIDOR_Alcance_AMS_Cloud_Evolution.pptx",
    includes: [
      "Soporte funcional en FI, CO, MM y SD sobre Public Edition",
      "Integraciones y extensiones",
      "Especialistas en EWM, TRM, TM y PP",
      "Preparación y regresión planificada de releases",
      "Roadmap y recomendaciones Clean Core"
    ],
    excludes: [
      "Nuevas interfaces o proyectos (SOW independiente)",
      "Desarrollos que rompan el clean core",
      "Licenciamiento SAP",
      "Demanda mayor a la bolsa (se dimensiona a medida)"
    ],
  },
  {
    id: "tm-flex-talent",
    plataforma: "ambas",
    badge: "SAP Flex Talent — RISE y GROW with SAP · Time & Material",
    title: "SAP Flex Talent — Time & Material",
    subtitle: "80 h/mes mínimo por perfil · mensual",
    desc: "Capacidad SAP especializada por perfil y por bloque de horas, para equipos de TI que ya tienen gobierno propio y prioridades definidas.",
    price: 6035,
    priceUnit: "mes por perfil",
    priceNote: "· 80 h/mes (+ impuestos)",
    duration: "Mensual (sin plazo fijo)",
    team: "Perfiles con mínimo de 80 h/mes cada uno: Funcional Back Office (FI-MM-SD) · Basis · Seguridad, roles y perfiles · ABAP. Referencia de precio: Funcional Consultor III, USD 75/h",
    pptFile: "decks/SEIDOR_Alcance_SAP_Flex_Talent.pptx",
    includes: [
      "Consultores SAP por bloques de horas mensuales",
      "Perfiles: FI/MM/SD, Basis, seguridad, roles y perfiles, ABAP",
      "Atención de requerimientos y mejoras del día a día",
      "Reporte de horas consumidas por perfil",
      "Continuidad del conocimiento y flexibilidad de perfiles"
    ],
    excludes: [
      "SLA de restauración o resolución",
      "Gobierno delegado del servicio (ver paquetes AMS)",
      "Proyectos con alcance cerrado o plazos comprometidos",
      "Fuera de horario hábil: recargo del 50% previa aceptación"
    ],
  },
  {
    id: "public-professional-services",
    plataforma: "public",
    badge: "SAP Cloud ERP — Public Edition · Servicios Profesionales",
    title: "Implementación Public Cloud · Servicios Profesionales",
    subtitle: "México · 1 sociedad · ~50 usuarios · 361 jornadas",
    desc: "Backoffice completo de SAP Cloud ERP Public Edition para empresas de servicios profesionales del midmarket mexicano: finanzas con contabilidad electrónica y facturación fiscal de México, proyectos de cliente, compras, ventas e inventarios sobre prácticas estándar de SAP. Esfuerzo derivado del Descubrimiento Digital (59 elementos de alcance, con DRC, Integration Suite y PAC para CFDI) y de la alta ALTA-2026-0006.",
    price: 220600,
    priceNote: "· precio de lista (margen 46%); piso comercial USD 192,135 (+ impuestos)",
    duration: "~33 semanas (Prepare 2 · Explore 6 · Realize 17 con sprints, SIT y UAT · Deploy 4 · Run 4)",
    team: "1 PM · 1 Arquitecto · Consultores de Finanzas, Proyectos, Compras/Ventas, Integración fiscal MX y Datos",
    pptFile: "decks/SEIDOR_Alcance_Implementacion_Public_Cloud_PS.pptx",
    includes: [
      "Finanzas: contabilidad y cierre, cuentas por cobrar y por pagar, gastos generales, activos fijos, bancos (Multi-Bank Connectivity) y caja básica",
      "Cumplimiento fiscal México: CFDI 4.0 y complemento de pago vía SAP Document and Reporting Compliance, SAP Integration Suite y PAC; contabilidad electrónica y DIOT",
      "Gestión de proyectos de cliente, facturación de proyecto, registro de tiempos y reconocimiento de ingresos",
      "Compras de materiales directos, de consumo y de servicios",
      "Ventas desde almacén, ofertas, contratos, devoluciones, abonos y corrección de facturas; inventario físico y traslados",
      "Migración de datos maestros y saldos iniciales (staging y carga masiva), gestión de salidas y formatos"
    ],
    excludes: [
      "Desarrollos a medida o extensiones fuera de clean core",
      "Integraciones con terceros distintas al timbrado fiscal",
      "Migración de históricos transaccionales",
      "Gestión de recursos para proyectos (SAP Project and Resource Management, licencia aparte)",
      "Licencias SAP (incluidas DRC e Integration Suite) y servicio del PAC: costo del cliente",
      "Soporte posterior (ver paquetes AMS)"
    ],
  },
  {
    id: "public",
    plataforma: "public",
    badge: "SAP Cloud ERP — Public Edition",
    title: "Baseline de implementación Public",
    subtitle: "México · 1 sociedad · ~50 usuarios · 295 jornadas",
    desc: "Backoffice completo de SAP Cloud ERP Public Edition para el midmarket mexicano: finanzas con contabilidad electrónica y facturación fiscal de México, compras, ventas e inventarios sobre prácticas estándar de SAP y clean core. Esfuerzo derivado del Descubrimiento Digital (62 elementos de alcance, con DRC, Integration Suite y PAC para CFDI) y de la alta ALTA-2026-0007.",
    price: 180060,
    priceNote: "· precio de lista (margen 46%); piso comercial USD 156,827 (+ impuestos)",
    duration: "~29 semanas (Prepare 2 · Explore 5 · Realize 14 con sprints, SIT y UAT · Deploy 4 · Run 4)",
    pptFile: "decks/SEIDOR_Alcance_SAP_Cloud_ERP_Public.pptx",
    team: "1 PM · 1 Arquitecto · Consultores de Finanzas, Compras/Inventarios, Ventas, Integración fiscal MX y Datos",
    includes: [
      "Finanzas: contabilidad y cierre, cuentas por cobrar y por pagar, gastos generales, activos fijos, bancos (Multi-Bank Connectivity) y caja básica",
      "Cumplimiento fiscal México: CFDI 4.0 y complemento de pago vía SAP Document and Reporting Compliance, SAP Integration Suite y PAC; contabilidad electrónica y DIOT",
      "Compras de materiales directos, de consumo y de servicios, con solicitudes, contratos y solicitud de precio",
      "Ventas desde almacén, ofertas, devoluciones, abonos y corrección de facturas; inventario físico y traslados entre almacenes y centros",
      "Migración de datos maestros y saldos iniciales (staging y carga masiva), gestión de salidas y formatos"
    ],
    excludes: [
      "Desarrollos a medida o extensiones fuera de clean core",
      "Integraciones con terceros distintas al timbrado fiscal",
      "Migración de históricos transaccionales",
      "Proyectos de cliente, manufactura y recursos humanos (ver el paquete de Servicios Profesionales o dimensionar a medida)",
      "Licencias SAP (incluidas DRC e Integration Suite) y servicio del PAC: costo del cliente",
      "Soporte posterior (ver paquetes AMS)"
    ],
  },

  {
    id: "private",
    plataforma: "private",
    badge: "SAP Cloud ERP — Private Edition",
    title: "Baseline de implementación Private",
    subtitle: "México · 1 sociedad · ~50 usuarios · 582 jornadas",
    price: 380051,
    priceNote: "· precio de lista (margen 46%); piso comercial USD 331,012 (+ impuestos)",
    duration: "~37 semanas (Prepare 3 · Explore 6 · Realize 18 con sprints, SIT y UAT · Deploy 6 · Run 4)",
    pptFile: "decks/SEIDOR_Alcance_SAP_Cloud_ERP_Private.pptx",
    team: "1 PM · 1 Arquitecto · Consultores de Finanzas, Compras/Inventarios y Ventas · Localización fiscal MX (funcional y técnica) · Datos y migración · Desarrollos · Basis · Roles y perfiles",
    desc: "Backoffice completo en Private Edition para el midmarket mexicano, con localización fiscal completa (CFDI 4.0, contabilidad electrónica, DIOT, IVA y retenciones), Basis, roles y perfiles. Esfuerzo de 582 jornadas según ALTA-2026-0008.",
    includes: [
      "Finanzas (FI/CO), activos fijos, bancos (Multi-Bank Connectivity) y cierre, 1 sociedad",
      "Compras, ventas e inventarios con sus procesos estándar",
      "Localización México: CFDI 4.0, complemento de pago, retenciones, contabilidad electrónica, DIOT e IVA",
      "Basis, roles y perfiles (segregación de funciones básica) y 6 desarrollos acotados",
      "Migración de datos maestros y saldos, SIT, UAT y capacitación",
    ],
    excludes: [
      "Desarrollos más allá de los 6 acotados del alcance",
      "Proyectos de cliente, manufactura y recursos humanos",
      "Carta Porte y nómina",
      "Integraciones con terceros distintas al PAC certificado",
      "Migración de históricos transaccionales",
      "Licencias SAP (incluidas DRC e Integration Suite), servicio del PAC y soporte posterior",
    ],
  },
];
