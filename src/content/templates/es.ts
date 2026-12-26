import type { TemplateTexts } from "./catalog";

// Example agreements, written to be edited: "we" for shared agreements, "I" for
// boundaries (a boundary describes your own conduct, see the guide).
export const es: TemplateTexts = {
  groups: {
    relationships: "Relaciones",
    professional: "Profesional",
    living: "Convivencia y familia",
    community: "Comunidad",
  },
  templates: {
    couple: {
      name: "Pareja",
      summary: "Para una pareja, monógama o no: tiempo juntos, comunicación y cómo resolver desacuerdos.",
      items: {
        honesty: {
          title: "Nos decimos la verdad, también cuando cuesta",
          details: "La honestidad es la base para que los demás acuerdos funcionen.",
        },
        respect: {
          title: "Cuidamos cómo nos hablamos",
          details: "Podemos estar en desacuerdo sin faltarnos al respeto.",
        },
        exclusivity: {
          title: "Hablamos de qué es exclusivo entre nosotros",
          details: "Lo sexual, lo afectivo, lo que pasa en línea. Y si alguien nos atrae, lo podemos hablar sin culpa.",
        },
        qualityTime: {
          title: "Tiempo de calidad cada semana",
          details: "Al menos un plan juntos por semana, sin teléfonos. Ajusten la frecuencia a su ritmo.",
        },
        planChanges: {
          title: "Avisamos si cambia un plan",
          details: "Con un mensaje y con el mayor margen posible.",
        },
        review: {
          title: "Revisamos los acuerdos cada tres meses",
          details: "Una conversación tranquila para ver qué funciona y qué conviene cambiar.",
        },
        expenses: {
          title: "Cómo dividimos los gastos comunes",
          details: "A partes iguales, en proporción a los ingresos u otra forma que acordemos.",
        },
        noViolence: {
          title: "Nada de violencia, ni física ni verbal",
          details: "Insultos, amenazas o agresiones no tienen cabida en esta relación.",
        },
        pause: {
          title: "Si una discusión sube de tono, me tomo una pausa",
          details: "Al menos 20 minutos para calmarme; retomo la conversación dentro de las siguientes 24 horas.",
        },
        aloneTime: {
          title: "Necesito tiempo a solas",
          details: "Pido unas horas para mí cuando lo necesito; no es un rechazo.",
        },
      },
    },
    open: {
      name: "Relación abierta",
      summary: "Para una pareja que se abre a otros vínculos: qué se cuenta, cómo se avisa y cómo cuidarse.",
      items: {
        honesty: {
          title: "Hablamos con honestidad de otros vínculos",
          details: "Nadie se entera por terceros de algo que debería saber por nosotros.",
        },
        noControl: {
          title: "Cuidamos lo nuestro sin controlar a la otra persona",
          details: "Los acuerdos sirven para sentirnos seguros, no para vigilarnos.",
        },
        details: {
          title: "Cuánto contamos de otros encuentros",
          details: "Acordamos cuánto detalle queremos saber: todo, lo básico o nada.",
        },
        notice: {
          title: "Avisamos antes de una cita",
          details: "Con cuánta antelación y por qué medio.",
        },
        sharedCircles: {
          title: "Espacios y amistades en común",
          details: "Si hay lugares o grupos de amistades que preferimos dejar fuera.",
        },
        checkIn: {
          title: "Hablamos cada mes de cómo nos sentimos",
          details: "Una charla breve para ajustar lo que haga falta antes de que algo se acumule.",
        },
        repair: {
          title: "Si rompemos un acuerdo, lo contamos pronto y lo revisamos",
          details: "En primera persona y sin esperar a que se descubra. Luego vemos si el acuerdo sigue sirviendo.",
        },
        protection: {
          title: "Protección con parejas nuevas, siempre",
          details: "Hasta hablarlo y hacernos pruebas. Más en «Salud sexual», en la guía.",
        },
        informed: {
          title: "Las otras personas saben que la relación es abierta",
          details: "Nadie participa sin conocer la situación.",
        },
        insecurity: {
          title: "Si siento inseguridad, lo digo y pido una conversación",
          details: "No es un reproche: es una señal para revisar los acuerdos.",
        },
      },
    },
    polycule: {
      name: "Poliamor / polícula",
      summary: "Para varias personas con vínculos entre sí: tiempo, metamores y decisiones que afectan a todas.",
      items: {
        voice: {
          title: "Cada persona tiene voz en lo que le afecta",
          details: "Los acuerdos que tocan a alguien se hablan con esa persona.",
        },
        metamors: {
          title: "Cuidamos a las metamores",
          details: "Trato respetuoso con las parejas de nuestras parejas, aunque no haya amistad.",
        },
        calendar: {
          title: "Calendario compartido",
          details: "Las citas y las noches van en un calendario común para organizarnos.",
        },
        time: {
          title: "Cómo repartimos el tiempo",
          details: "Noches, fines de semana y fechas especiales: lo revisamos juntas cuando algo cambia.",
        },
        metamorContact: {
          title: "Cuánto trato hay entre metamores",
          details: "Mesa de cocina, en paralelo o un punto intermedio; puede cambiar con el tiempo.",
        },
        monthly: {
          title: "Reunión mensual",
          details: "Para repasar acuerdos, agenda y cómo está cada persona.",
        },
        repair: {
          title: "Si rompemos un acuerdo, lo contamos pronto y lo revisamos",
          details: "A las personas a quienes afecta, en primera persona. Luego vemos si el acuerdo sigue sirviendo.",
        },
        sexualHealth: {
          title: "Salud sexual: protección y pruebas acordadas",
          details: "Qué protección usamos, cada cuánto nos hacemos pruebas y cómo compartimos resultados.",
        },
        noVeto: {
          title: "Nadie decide por quien no está en la conversación",
          details: "Ni vetos ni reglas que afecten a alguien sin que esa persona lo sepa y pueda opinar.",
        },
        jealousy: {
          title: "Si siento celos, pido hablarlo en lugar de prohibir",
          details: "Los celos son una señal para conversar, no una regla para los demás.",
        },
      },
    },
    friendship: {
      name: "Amistad",
      summary: "Para amistades que quieren cuidarse: confianza, tiempo juntos y espacio propio.",
      items: {
        support: {
          title: "Nos apoyamos sin juzgar",
          details: "Podemos contar lo que nos pasa con confianza.",
        },
        confidence: {
          title: "Lo que se cuenta en confianza se queda entre nosotros",
          details: "No compartimos lo íntimo de la otra persona sin preguntar.",
        },
        meetUp: {
          title: "Nos vemos al menos una vez al mes",
          details: "Ajusten la frecuencia; lo importante es no perder el contacto.",
        },
        expenses: {
          title: "Cómo dividimos los gastos cuando salimos",
          details: "A partes iguales, por turnos o cada quien lo suyo.",
        },
        cancelling: {
          title: "Avisamos si no podemos ir",
          details: "Con el mayor margen posible; sin cancelar a último momento salvo urgencia.",
        },
        decisions: {
          title: "Respetamos las decisiones de cada persona",
          details: "Podemos dar nuestra opinión, pero decide quien vive la situación.",
        },
        space: {
          title: "Si necesito espacio, lo digo sin dar largas explicaciones",
          details: "Un «hoy no puedo» basta; no es un rechazo a la amistad.",
        },
      },
    },
    team: {
      name: "Equipo de trabajo",
      summary: "Para un equipo: comunicación, reuniones, disponibilidad y quién decide qué.",
      items: {
        earlyNews: {
          title: "Nos decimos las cosas a tiempo, aunque sean malas noticias",
          details: "Un problema avisado temprano tiene más soluciones.",
        },
        ideas: {
          title: "Las ideas se discuten; las personas se respetan",
          details: "Se puede discrepar de una propuesta sin descalificar a quien la hizo.",
        },
        expectations: {
          title: "Decimos lo que esperamos, aunque parezca obvio",
          details: "Al empezar y cuando algo cambia: lo que no se dice, cada quien lo imagina a su manera.",
        },
        replies: {
          title: "Respondemos los mensajes en 24 horas laborables",
          details: "Para lo urgente usamos una llamada o el canal acordado.",
        },
        weekly: {
          title: "Reunión semanal de 30 minutos",
          details: "Prioridades, bloqueos y avisos. Si no hay temas, se cancela.",
        },
        availability: {
          title: "Horario de disponibilidad",
          details: "Cada persona indica sus horas de trabajo; fuera de ellas no se esperan respuestas.",
        },
        decisions: {
          title: "Quién decide qué",
          details: "Para cada tipo de decisión: quién la toma, a quién se consulta y a quién se informa.",
        },
        clientData: {
          title: "Los datos de clientes solo se guardan en las herramientas aprobadas",
          details: "Nada de copias en cuentas personales ni en dispositivos sin protección.",
        },
        afterHours: {
          title: "No atiendo mensajes fuera de mi horario, salvo urgencias acordadas",
          details: "Respondo el siguiente día laborable; lo urgente va por el canal acordado.",
        },
      },
    },
    partners: {
      name: "Socios y cofundadores",
      summary: "Para quienes comparten un proyecto o una empresa: roles, dinero y decisiones importantes.",
      items: {
        numbers: {
          title: "Transparencia con los números",
          details: "Todas las partes ven los ingresos, los gastos y las deudas del proyecto.",
        },
        project: {
          title: "Decidimos pensando en el proyecto, no en tener la razón",
          details: "Ante un desacuerdo, volvemos a lo que necesita el proyecto.",
        },
        expectations: {
          title: "Decimos lo que esperamos, aunque parezca obvio",
          details: "Al empezar y cuando algo cambia: qué espera cada parte de las demás y del proyecto.",
        },
        roles: {
          title: "Reparto de roles y responsabilidades",
          details: "Quién lleva cada área y cuándo lo revisamos.",
        },
        dedication: {
          title: "Dedicación de cada parte",
          details: "Horas o porcentaje de tiempo que aporta cada persona, y qué pasa si cambia.",
        },
        decisions: {
          title: "Cómo tomamos decisiones importantes",
          details: "Por consenso, por mayoría o con alguien que tiene la última palabra en cada tema, y cómo desempatamos.",
        },
        monthly: {
          title: "Reunión mensual de socios",
          details: "Números, rumbo del proyecto y cómo está cada persona.",
        },
        legal: {
          title: "Lo legal va por escrito y con asesoría",
          details: "Participaciones, salidas y propiedad intelectual van en un contrato firmado. Este espacio no lo sustituye.",
        },
        spending: {
          title: "Ningún gasto grande sin consultar",
          details: "Por encima del monto acordado, lo aprueban todas las partes.",
        },
        money: {
          title: "No mezclo mi dinero personal con el del proyecto",
          details: "Si adelanto un pago, se registra y se me devuelve.",
        },
      },
    },
    clientProvider: {
      name: "Cliente y proveedor",
      summary: "Para un encargo o servicio: alcance, cambios, entregas y pagos claros desde el principio.",
      items: {
        clarity: {
          title: "Claridad antes que sorpresas",
          details: "Alcance, plazos y precio se hablan al principio, no al final.",
        },
        time: {
          title: "Respetamos el tiempo de ambas partes",
          details: "Reuniones con agenda y respuestas en el plazo acordado.",
        },
        expectations: {
          title: "Decimos lo que esperamos, aunque parezca obvio",
          details: "Además del alcance: cómo nos comunicamos, cuánto participa cada parte y qué es un buen resultado.",
        },
        scope: {
          title: "Alcance del trabajo",
          details: "Qué incluye y qué no. Los cambios de alcance se acuerdan por escrito y se cotizan aparte.",
        },
        revisions: {
          title: "Rondas de cambios incluidas",
          details: "Cuántas revisiones entran en el precio; las siguientes se cotizan.",
        },
        channel: {
          title: "Canal y tiempos de respuesta",
          details: "Por dónde nos escribimos y en cuánto tiempo respondemos.",
        },
        deliveries: {
          title: "Calendario de entregas",
          details: "Fecha de cada entrega. Si los comentarios llegan tarde, la entrega se corre los mismos días.",
        },
        payments: {
          title: "Pagos según lo acordado",
          details: "Montos, fechas, forma de pago y qué pasa si hay retraso, por escrito; mejor en un contrato.",
        },
        confidentiality: {
          title: "Confidencialidad de la información compartida",
          details: "Lo que se comparte para el proyecto no se usa para otra cosa.",
        },
        weekends: {
          title: "No trabajo los fines de semana, salvo acuerdo previo",
          details: "Si un plazo lo exige, lo hablamos con antelación.",
        },
      },
    },
    mentorship: {
      name: "Mentoría",
      summary: "Para una relación de mentoría: objetivos, sesiones y una forma clara de dar retroalimentación.",
      items: {
        safe: {
          title: "Las sesiones son un espacio seguro para preguntar",
          details: "No hay preguntas tontas; los errores se usan para aprender.",
        },
        goalsOwner: {
          title: "Quien recibe la mentoría marca sus objetivos",
          details: "Quien mentoriza acompaña y orienta; no decide por la otra persona.",
        },
        sessions: {
          title: "Sesiones cada dos semanas",
          details: "Duración, formato (presencial o en línea) y cómo reprogramar.",
        },
        goals: {
          title: "Objetivos para los próximos tres meses",
          details: "Dos o tres metas concretas que revisamos al final del periodo.",
        },
        feedback: {
          title: "Cómo nos damos retroalimentación",
          details: "Concreta, a tiempo y en privado, en ambas direcciones.",
        },
        confidential: {
          title: "Lo que se habla en las sesiones es confidencial",
          details: "No se comparte con terceros sin permiso de ambas partes.",
        },
        notice: {
          title: "Si no puedo asistir, aviso con 24 horas de antelación",
          details: "Y propongo otra fecha.",
        },
      },
    },
    roommates: {
      name: "Compañeros de casa",
      summary: "Para quienes comparten vivienda: limpieza, gastos, visitas y descanso.",
      items: {
        home: {
          title: "La casa es de todas las personas que vivimos aquí",
          details: "Lo que afecta a las zonas comunes se decide entre todas.",
        },
        rest: {
          title: "Cuidamos el descanso de las demás personas",
          details: "Ruido, luces y horarios pensando en quien duerme o trabaja.",
        },
        cleaning: {
          title: "Turnos de limpieza",
          details: "Quién limpia la cocina, el baño y las zonas comunes, y cada cuánto rotamos.",
        },
        expenses: {
          title: "Gastos comunes y compras",
          details: "Cómo dividimos servicios, internet y productos compartidos, y cuándo se paga.",
        },
        guests: {
          title: "Visitas y huéspedes",
          details: "Avisamos antes de traer visitas y acordamos cuántas noches puede quedarse alguien.",
        },
        quiet: {
          title: "Horario de silencio",
          details: "Por ejemplo, de 23:00 a 7:00 entre semana.",
        },
        rent: {
          title: "Pagamos a tiempo nuestra parte de la vivienda",
          details: "En la fecha acordada; si hay un problema, se avisa antes.",
        },
        room: {
          title: "Mi habitación es solo mía",
          details: "Se entra solo si invito.",
        },
      },
    },
    coparenting: {
      name: "Coparentalidad",
      summary: "Para criar entre dos casas o más: calendario, gastos, comunicación y decisiones importantes.",
      items: {
        children: {
          title: "El bienestar de las hijas y los hijos va primero",
          details: "Las decisiones se toman pensando en lo que necesitan.",
        },
        respect: {
          title: "Frente a las hijas y los hijos, hablamos con respeto de la otra parte",
          details: "Los desacuerdos se tratan entre las personas adultas.",
        },
        schedule: {
          title: "Calendario de convivencia",
          details: "Qué días pasan con cada persona, vacaciones y fechas especiales.",
        },
        communication: {
          title: "Cómo nos comunicamos sobre la crianza",
          details: "Un canal escrito para lo práctico (agenda, salud, escuela) y una reunión periódica para lo demás.",
        },
        expenses: {
          title: "Gastos de crianza",
          details: "Cómo se reparten la escuela, la salud y las actividades, y dónde se registran.",
        },
        rules: {
          title: "Normas parecidas en todas las casas",
          details: "Horarios, pantallas y tareas: lo más parecido posible.",
        },
        bigDecisions: {
          title: "Las decisiones importantes de salud y escuela se toman en conjunto",
          details: "Ninguna parte las toma sola, salvo una emergencia. Si hay un convenio o una resolución judicial, manda lo que diga.",
        },
        messengers: {
          title: "No uso a las hijas y los hijos como mensajeros",
          details: "Lo que hay que decirle a la otra parte, se lo digo yo.",
        },
      },
    },
    familyCare: {
      name: "Familia que cuida a alguien",
      summary: "Para repartir el cuidado de una persona mayor, enferma o con discapacidad.",
      items: {
        shared: {
          title: "El cuidado se reparte, no recae en una sola persona",
          details: "Reconocemos el esfuerzo de quien cuida y lo compartimos.",
        },
        wishes: {
          title: "Respetamos los deseos de la persona cuidada",
          details: "En lo posible, decide sobre su día a día y su salud.",
        },
        shifts: {
          title: "Turnos de cuidado",
          details: "Según la cercanía y el tiempo de cada quien; quien vive lejos puede llevar trámites o cuentas. Y cómo cubrimos imprevistos.",
        },
        expenses: {
          title: "Gastos del cuidado",
          details: "Cómo se reparten medicinas, ayudas y otros costos, y quién lleva las cuentas.",
        },
        monthly: {
          title: "Reunión familiar cada mes",
          details: "Para ver cómo está la persona cuidada y cómo estamos quienes cuidamos.",
        },
        medicalInfo: {
          title: "La información médica está al alcance de quien cuida",
          details: "Citas, medicinas e indicaciones en un lugar acordado, con el permiso de la persona cuidada.",
        },
        rest: {
          title: "Necesito un día de descanso a la semana",
          details: "Si cuido, también necesito tiempo para mí; lo pido sin culpa.",
        },
      },
    },
    collective: {
      name: "Colectivo o voluntariado",
      summary: "Para grupos que se organizan juntos: decisiones, tareas, cuentas y buen trato.",
      items: {
        voices: {
          title: "Todas las voces cuentan",
          details: "Las decisiones se toman escuchando a quienes participan.",
        },
        care: {
          title: "Cuidamos a las personas además de la tarea",
          details: "Nadie se queda sin apoyo por pasar un mal momento.",
        },
        decisions: {
          title: "Cómo tomamos decisiones",
          details: "Consenso, votación o un grupo pequeño que decide lo urgente.",
        },
        assembly: {
          title: "Asamblea mensual",
          details: "Orden del día compartido antes y un acta breve después. Revisamos los acuerdos cuando entra gente nueva.",
        },
        rotation: {
          title: "Rotación de tareas",
          details: "Las tareas pesadas o poco visibles rotan entre las personas.",
        },
        harassment: {
          title: "Cero tolerancia a la discriminación y al acoso",
          details: "Cualquier persona puede reportarlo y se atiende con prioridad.",
        },
        accounts: {
          title: "Cuentas claras",
          details: "Los ingresos y los gastos están a la vista de quienes participan.",
        },
        notice: {
          title: "Si no puedo cumplir una tarea, aviso a tiempo",
          details: "Y ayudo a pasársela a otra persona.",
        },
      },
    },
    studyGroup: {
      name: "Grupo de estudio",
      summary: "Para estudiar o aprender en grupo: sesiones, reparto de temas y materiales.",
      items: {
        together: {
          title: "Aprendemos juntos, no competimos",
          details: "Compartir lo que sabemos nos ayuda a todos.",
        },
        pace: {
          title: "Respetamos el ritmo de cada persona",
          details: "Nadie se queda atrás por preguntar.",
        },
        sessions: {
          title: "Sesiones semanales",
          details: "Día, hora, duración y si son presenciales o en línea.",
        },
        topics: {
          title: "Reparto de temas",
          details: "Cada persona prepara una parte y la explica al grupo.",
        },
        materials: {
          title: "Materiales compartidos",
          details: "Dónde guardamos las notas y los recursos.",
        },
        integrity: {
          title: "Nadie presenta el trabajo de otra persona como propio",
          details: "Seguimos las reglas de colaboración de cada curso; las entregas individuales son de cada quien.",
        },
        unprepared: {
          title: "Si no preparé mi parte, aviso antes de la sesión",
          details: "Para que el grupo pueda reorganizarse.",
        },
      },
    },
    neighbors: {
      name: "Vecindad",
      summary: "Para un edificio, una calle o un barrio: ruido, zonas comunes y avisos.",
      items: {
        talk: {
          title: "Resolvemos las diferencias hablando",
          details: "Primero en persona; si no se resuelve, buscamos mediación antes de escalar.",
        },
        commonAreas: {
          title: "Las zonas comunes son de todas las personas",
          details: "Las cuidamos y las dejamos como las encontramos.",
        },
        noise: {
          title: "Horario de ruido",
          details: "Obras, música y fiestas, dentro del horario acordado y de las normas locales.",
        },
        bookings: {
          title: "Uso de las zonas comunes",
          details: "Cómo se reserva el salón, la terraza o el patio, y quién los limpia.",
        },
        chat: {
          title: "Grupo de mensajes de vecinos",
          details: "Para avisos útiles; sin cadenas ni temas ajenos.",
        },
        meetings: {
          title: "Reunión de vecinos cada trimestre",
          details: "Para revisar gastos, arreglos y propuestas.",
        },
        security: {
          title: "Accesos cerrados y llaves controladas",
          details: "Nadie deja abiertas las puertas de acceso ni presta llaves sin avisar.",
        },
        direct: {
          title: "Si hay un problema conmigo, prefiero que me lo digan en persona",
          details: "Antes que en el grupo de mensajes.",
        },
      },
    },
  },
};
