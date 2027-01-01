import type { GuideContent } from "./types";

export const es: GuideContent = {
  metaTitle: "Guía",
  eyebrow: "Guía",
  title: "Acuerdos claros, relaciones más tranquilas",
  intro:
    "Conceptos básicos para escribir buenos acuerdos: qué significa cada categoría, cómo funcionan los acuerdos profesionales y las no monogamias éticas, y cómo cuidarse al hablar de todo esto. Cada tarjeta resume la idea; las fuentes están al final.",
  tocLabel: "En esta guía",
  readMore: "Leer más",
  exampleLabel: "Ejemplo",
  sourcesLabel: "Fuentes",
  sourcesTitle: "Fuentes",
  sourcesIntro:
    "Investigación revisada por pares, organismos de salud y guías de práctica profesional. Algunos conceptos de la comunidad no monógama vienen de libros, manifiestos y pódcast, no de estudios: los citamos como tales.",
  disclaimerTitle: "Antes de seguir",
  disclaimer:
    "Esta guía es informativa. No sustituye la atención psicológica ni médica, ni el asesoramiento legal. Si algo no encaja con tu situación, consulta a un profesional.",
  ctaTitle: "Ponlo en práctica",
  ctaText: "Crea un espacio, invita a las personas implicadas y escriban juntas sus acuerdos.",
  ctaButton: "Ir a mis espacios",
  backToTop: "Volver arriba",
  sections: [
    {
      id: "agreements",
      title: "Acuerdos: lo básico",
      intro:
        "PolyAgreement ordena los acuerdos en cuatro categorías. No hay una única forma correcta de usarlas: lo importante es que todas las personas entiendan lo mismo.",
      cards: [
        {
          category: "base",
          title: "Principios",
          summary: "Valores que guían a todo el espacio: cómo quieren tratarse, no reglas concretas.",
          example: "Ser honestos aunque incomode.",
          more: [
            "Valen para todas las personas del espacio y no se votan: si dejan de representar al grupo, se editan.",
            "Sirven de base para el resto: muchos límites y no negociables nacen de un principio.",
            "Puedes etiquetarlos con valores (honestidad, libertad, cuidado…) y ver cómo los vive cada persona.",
          ],
        },
        {
          category: "negotiable",
          title: "Negociables",
          summary: "Acuerdos que pueden cambiar si todas las partes están de acuerdo.",
          example: "Avisar con un día de antelación si cambia un plan.",
          more: [
            "Cualquier parte puede proponer un cambio, que se aplica cuando todas lo aceptan.",
            "Renegociar es normal: las circunstancias y las personas cambian. Un acuerdo que ya no sirve es una señal para hablar, no un fracaso.",
            "En la app pueden marcar un Negociable «de prueba» hasta una fecha: al llegar, cada persona confirma si lo mantienen.",
          ],
        },
        {
          category: "non_negotiable",
          title: "No negociables",
          summary: "Condiciones firmes para que la relación, o el proyecto, funcione para ti.",
          example: "Los datos de clientes no salen de las herramientas aprobadas.",
          more: [
            "Funcionan como un «límite duro»: si no se cumplen, la relación o el proyecto, tal como está, deja de ser viable para esa persona.",
            "Firme no significa eterno: pueden cambiar con el tiempo, pero no se renegocian en el día a día.",
            "Conviene que sean pocos y claros. Si todo es no negociable, no queda espacio para acordar.",
          ],
        },
        {
          category: "boundary",
          title: "Límites",
          summary:
            "Lo que cada persona necesita o no tolera. Hablan de ti y de lo que tú harás, no de controlar a otra persona.",
          example: "Si me hablan con desprecio, me retiro de la conversación.",
          more: [
            "Un límite describe tu propia conducta: «si pasa X, yo haré Y».",
            "Hay límites físicos (contacto, espacio, descanso), emocionales, de tiempo, materiales y sexuales.",
            "Ayuda expresarlos con calma y de forma concreta: qué necesitas, por qué y qué harás si no se respeta.",
          ],
          sources: ["boundariesRules", "cleveland"],
        },
        {
          title: "Límite, regla y acuerdo",
          summary: "Tres cosas distintas que a menudo se mezclan.",
          more: [
            "Límite: habla de ti. «No duermo fuera entre semana».",
            "Regla: intenta decidir por otra persona. «No puedes quedarte a dormir con nadie». Suele generar resentimiento, y si afecta a alguien que no la eligió, es control.",
            "Acuerdo: lo deciden juntas las personas afectadas y lo revisan. «Avisamos antes de quedarnos a dormir fuera».",
            "Muchas relaciones y equipos empiezan con reglas y, hablando, las convierten en límites y acuerdos que todas asumen como propios.",
          ],
          sources: ["boundariesRules"],
        },
        {
          title: "Cómo se relacionan",
          summary:
            "Los principios dan forma a los límites y a los no negociables, y estos marcan el terreno de lo que se puede negociar.",
          example:
            "Principio «cuidarnos» → no negociable «protección con otras parejas» → negociable «cada cuánto nos hacemos pruebas».",
          more: [
            "En la app puedes enlazar acuerdos («nace de», «condiciona a», «relacionado con») y verlos en un diagrama.",
            "No hace falta usar las cuatro: al crear el espacio eliges cuáles (por ejemplo, solo límites) y si usarán palabras de seguridad. Quien creó el espacio puede encender o apagar categorías después; lo apagado no se borra.",
          ],
        },
        {
          title: "Quién está de acuerdo",
          summary: "Un acuerdo entre varias personas vale cuando todas lo confirman, y vuelve a confirmarse si cambia.",
          more: [
            "En PolyAgreement, un acuerdo con varias personas queda «Propuesto» hasta que todas pulsan «Estoy de acuerdo»; entonces pasa a «Aceptado».",
            "Si alguien cambia el texto, se pide confirmar otra vez: así nadie queda atado a algo que no aceptó.",
            "El historial guarda cada cambio, quién lo hizo y cuándo, y quien lo escribió puede volver a una versión anterior.",
          ],
        },
        {
          title: "Cómo escribir un buen acuerdo",
          summary: "Concreto, entendido igual por todas las personas y fácil de revisar.",
          more: [
            "Concreto: qué, quién y cuándo. «Pasar tiempo de calidad» es vago; «una cena sin teléfonos cada semana» se puede cumplir.",
            "Explícito: hablado, no supuesto. En un estudio con 566 parejas de hombres, en alrededor de 1 de cada 12 cada miembro describía un acuerdo distinto. En otro, con 434 parejas heterosexuales jóvenes, solo la mitad coincidía en tener un acuerdo explícito de monogamia (más en «La monogamia también se acuerda»).",
            "Con su motivo: anotar por qué existe ayuda a revisarlo más adelante.",
            "Con lo que necesitas: en Negociables, No negociables y Límites puedes anotar «Qué necesito y cómo», para que se entienda qué hay detrás y cómo cumplirlo.",
            "En positivo cuando se pueda: qué van a hacer, no solo qué está prohibido.",
            "Revisable: pongan una fecha de revisión en el acuerdo o un recordatorio para volver a hablarlo.",
          ],
          sources: ["hoff2010", "warren2012"],
        },
        {
          title: "La monogamia también se acuerda",
          summary: "La exclusividad suele darse por supuesta, pero cada pareja la entiende a su manera.",
          example: "Ser exclusivos incluye no usar apps de citas, y si alguien nos atrae, lo podemos hablar.",
          more: [
            "En un estudio con 434 parejas heterosexuales jóvenes de EE. UU. con mayor riesgo de ITS, solo la mitad (52 %) coincidía en que tenían un acuerdo explícito de monogamia; dentro de cada pareja, las respuestas apenas coincidían.",
            "Hablen de qué incluye la exclusividad para ustedes (lo sexual, lo afectivo, lo que pasa en línea) y qué parte es la más importante.",
            "Sentir atracción por otra persona no significa que el acuerdo se haya roto. Hay investigadores que recomiendan poder hablarlo sin estigma, para cuidar el acuerdo entre las dos personas.",
            "De las parejas que coincidían en tenerlo, el 71 % lo había mantenido: conviene acordar también qué hacer si no se cumple (ver «Cuando un acuerdo se rompe»).",
          ],
          sources: ["warren2012", "lee2019"],
        },
      ],
    },
    {
      id: "professional",
      title: "Acuerdos profesionales",
      intro:
        "Equipos, socios, clientes o colaboraciones: los acuerdos de trabajo evitan malentendidos sobre quién hace qué, cómo se comunican y qué pasa cuando algo falla.",
      cards: [
        {
          title: "Qué conviene acordar",
          summary: "Lo que suele generar conflictos si no se habla a tiempo.",
          more: [
            "Roles y responsabilidades: quién lo hace, quién decide, a quién se consulta y a quién se informa (la matriz RACI ordena justo eso).",
            "Alcance: qué incluye el trabajo y qué no.",
            "Comunicación: canales, tiempos de respuesta y horarios.",
            "Decisiones: cómo se toman y quién tiene la última palabra.",
            "Conflictos: qué hacer cuando hay desacuerdo y a quién acudir.",
          ],
          sources: ["atlassian"],
        },
        {
          title: "Las cuatro categorías en el trabajo",
          summary: "Principios, negociables, no negociables y límites también encajan en un equipo.",
          more: [
            "Principio: «Nos decimos las cosas a tiempo, aunque sean malas noticias».",
            "Negociable: «Respondemos los mensajes en 24 horas laborables».",
            "No negociable: «Los datos de clientes solo se guardan en las herramientas aprobadas».",
            "Límite: «No atiendo llamadas después de las 19:00».",
          ],
        },
        {
          title: "Negociar por intereses",
          summary:
            "El método de la Universidad de Harvard (Fisher, Ury y Patton, «Obtenga el sí»): centrarse en lo que cada parte necesita, no en sus posturas.",
          more: [
            "Separar a las personas del problema.",
            "Centrarse en los intereses, no en las posiciones: detrás de un «quiero esto» suele haber un «porque necesito…».",
            "Inventar opciones de beneficio mutuo antes de decidir.",
            "Usar criterios objetivos: datos, estándares, precedentes.",
            "Conocer tu MAAN (mejor alternativa a un acuerdo negociado): si una propuesta es peor que tu alternativa, no aceptarla es razonable.",
          ],
          sources: ["ponPrincipled", "ponBatna"],
        },
        {
          title: "Seguridad psicológica",
          summary: "Los equipos funcionan mejor cuando se puede hablar sin miedo a represalias.",
          more: [
            "Amy Edmondson (1999) la definió como la creencia compartida de que el equipo es un lugar seguro para asumir riesgos interpersonales: preguntar, admitir errores o discrepar.",
            "Escribir los acuerdos de trabajo entre todas las personas, y revisarlos de vez en cuando, ayuda a construirla.",
          ],
          sources: ["edmondson", "atlassian"],
        },
        {
          title: "Expectativas no dichas",
          summary:
            "Además de lo escrito, cada persona trae expectativas que no dijo: lo que en psicología del trabajo se llama «contrato psicológico».",
          example: "Yo daba por hecho que revisarías mis entregas en dos días; tú pensabas en una semana.",
          more: [
            "Son las creencias de cada parte sobre lo que la otra le debe y lo que debe a cambio. Van en las dos direcciones: en un trabajo, lo que promete la empresa y lo que promete cada persona.",
            "Sentir que la otra parte no cumplió es una percepción: a veces nadie lo había prometido en voz alta. El enojo o la sensación de traición que pueden venir después se estudian aparte.",
            "Una revisión de 8 revisiones y metaanálisis encontró que esa sensación de incumplimiento se asocia sobre todo con menos confianza, menos satisfacción y menos compromiso, y en menor medida con el rendimiento. Los autores consideran sus conclusiones provisionales.",
            "Al empezar, digan lo que esperan aunque parezca obvio, escríbanlo como acuerdo y vuelvan a hablarlo cuando cambien los roles o el proyecto.",
          ],
          sources: ["topa2022", "garciaSelva2025"],
        },
        {
          title: "No es un contrato",
          summary: "Estos acuerdos ordenan la convivencia, pero no sustituyen a un contrato.",
          more: [
            "Para obligaciones legales o económicas (pagos, propiedad intelectual, confidencialidad con valor legal), usen un contrato y, si hace falta, asesoramiento profesional.",
          ],
        },
      ],
    },
    {
      id: "enm",
      title: "No monogamias éticas",
      intro:
        "Relaciones en las que todas las personas implicadas saben y aceptan que puede haber más de un vínculo romántico, sexual o afectivo a la vez. La clave es el consentimiento informado: no es infidelidad.",
      cards: [
        {
          title: "Qué son (y qué no)",
          summary: "Un paraguas para distintas formas de relacionarse, todas basadas en el acuerdo de las personas implicadas.",
          more: [
            "Un comité de la División 44 de la Asociación Estadounidense de Psicología (APA) las describe como relaciones en las que cada persona da su consentimiento informado a vínculos íntimos, románticos o sexuales simultáneos: poliamor, relaciones abiertas, swinging, anarquía relacional y otras.",
            "No hay un único modelo: cada relación decide qué incluye. Por eso los acuerdos explícitos son tan útiles.",
            "En dos muestras nacionales de personas adultas solteras de EE. UU., alrededor de 1 de cada 5 había tenido alguna vez una relación no monógama consensuada.",
          ],
          sources: ["div44", "haupert2017"],
        },
        {
          title: "¿Funcionan igual de bien?",
          summary: "La investigación no encuentra que la monogamia sea, en promedio, más satisfactoria.",
          more: [
            "Un metaanálisis de 2025 (35 estudios, unas 24 500 personas, sobre todo de países occidentales) no encontró diferencias significativas en la satisfacción con la relación ni en la satisfacción sexual entre personas monógamas y no monógamas consensuadas.",
            "Un estudio en Canadá con 3463 personas de distintas orientaciones sexuales comparó relaciones monógamas, abiertas y poliamorosas: la calidad y la equidad de la relación eran altas en general y no variaban según el tipo de acuerdo.",
            "Son promedios: lo que funciona depende de cada persona y de cómo se cuiden los acuerdos.",
          ],
          sources: ["anderson2025", "seguin2017"],
        },
        {
          title: "Estilos frecuentes",
          summary: "Nombres útiles para entenderse, no casillas obligatorias.",
          more: [
            "Poliamor: varias relaciones afectivas o románticas a la vez, con el conocimiento y el consentimiento de todas las personas.",
            "Relación abierta: una pareja que permite relaciones sexuales (a veces también afectivas) fuera de ella.",
            "Swinging: encuentros sexuales con otras personas, a menudo en pareja y de forma recreativa.",
            "Anarquía relacional: ninguna relación es superior por defecto; cada vínculo se define entre quienes lo forman, sin jerarquías ni etiquetas previas (manifiesto de Andie Nordgren, 2006).",
            "Poliamor solo: relaciones sin fusionar la vida (vivienda, economía) con ninguna pareja, fuera de la «escalera relacional» (término de Amy Gahran).",
          ],
          sources: ["div44", "nordgren", "gahran"],
        },
        {
          title: "Jerarquía y veto",
          summary: "Algunas relaciones dan prioridad a una pareja «principal»; otras evitan las jerarquías.",
          more: [
            "En el poliamor jerárquico una relación tiene prioridad (tiempo, decisiones, convivencia). Puede funcionar si es explícito y lo saben todas las personas implicadas.",
            "El veto (que una pareja pueda exigir que la otra termine otra relación) concentra el poder en una persona y deja sin voz a quien no participó en el acuerdo. Muchas personas prefieren límites individuales y acuerdos hablados con todas las partes.",
            "Privilegio de pareja: las ventajas que tiene una pareja establecida frente a las personas nuevas. Nombrarlo ayuda a no imponer acuerdos a quien no pudo opinar.",
          ],
          sources: ["hierarchy"],
        },
        {
          title: "Mesa de cocina o en paralelo",
          summary: "Cuánto trato hay entre metamores, es decir, entre las otras parejas de tu pareja.",
          more: [
            "Mesa de cocina: todas las personas se conocen y están cómodas compartiendo espacio.",
            "En paralelo: cada relación va por su lado y las metamores tienen poco o ningún contacto.",
            "Es un espectro, no una elección entre dos opciones: muchas relaciones están en un punto intermedio y cambian con el tiempo.",
          ],
          sources: ["ktp"],
        },
        {
          title: "Celos y compersión",
          summary: "Sentir celos es normal y no significa que algo esté roto.",
          more: [
            "Puede ayudar preguntarse qué necesidad hay detrás (tiempo, seguridad, reconocimiento) y hablar de ella, en lugar de prohibir.",
            "Compersión: alegrarte de la felicidad de tu pareja con otra persona. La investigación indica que no es lo contrario de los celos: ambos pueden aparecer a la vez.",
            "En un estudio con más de 3500 personas poliamorosas, esperar sentir compersión se asoció con una mayor satisfacción en la relación.",
          ],
          sources: ["balzarini2021"],
        },
        {
          title: "Energía de relación nueva (ERN)",
          summary: "La euforia de los comienzos (en inglés, NRE). Es bonita, pero conviene manejarla.",
          more: [
            "El término se atribuye a Zhahai Stewart, en los años 80.",
            "Durante esa etapa es fácil desatender las relaciones existentes o prometer más de lo que se puede sostener. Ayuda respetar el tiempo acordado con cada pareja y esperar a que baje la euforia antes de tomar grandes decisiones.",
          ],
          sources: ["nre"],
        },
        {
          title: "Errores comunes",
          summary: "Lo que más suele complicar las cosas al empezar.",
          more: [
            "Abrir la relación para «arreglarla»: los problemas previos de confianza o de comunicación suelen crecer. Algunas guías profesionales lo desaconsejan.",
            "Acumular reglas para no sentir nada incómodo: evitan la conversación en vez de resolverla.",
            "Decidir por terceras personas: buscar a alguien que «encaje» en las reglas de una pareja sin darle voz (lo que se conoce como «cazar unicornios»).",
            "Dar los acuerdos por supuestos: lo que no se habla, cada persona lo entiende a su manera.",
            "No revisarlos: lo que servía al principio puede no servir unos meses después.",
          ],
          sources: ["goodtherapy", "unicorn"],
        },
      ],
    },
    {
      id: "communication",
      title: "Comunicación y cuidado",
      intro: "Los acuerdos funcionan si se hablan bien y se revisan. Algunas herramientas con respaldo.",
      cards: [
        {
          title: "Revisiones periódicas",
          summary: "Reserven un momento fijo para hablar de cómo va todo, antes de que haya problemas.",
          more: [
            "El Instituto Gottman propone una reunión semanal de alrededor de una hora, con turnos para hablar y para escuchar.",
            "En entornos no monógamos es popular el RADAR de Multiamory: una revisión mensual que repasa lo acordado la vez anterior, fija los temas, los habla, acuerda acciones y termina reconectando.",
            "En PolyAgreement puedes activar un recordatorio, poner fecha de revisión a un acuerdo y hacer un «repaso de acuerdos»: cada persona marca si cada acuerdo sigue sirviendo, hay que hablarlo o ya no aplica.",
            "Cuando toca hablar de un acuerdo (hay una propuesta abierta o llegó su fecha), la IA puede proponerte preguntas para preparar la conversación.",
          ],
          sources: ["gottmanSotu", "radar"],
        },
        {
          title: "Sacar un tema difícil",
          summary: "Empieza con suavidad: habla de ti y de lo que necesitas, sin atacar a la otra persona.",
          example: "Me dolió que cambiaras el plan sin avisar. Necesito que me avises antes.",
          more: [
            "La Comunicación No Violenta (Marshall Rosenberg) propone cuatro pasos: observación (qué pasó, sin juicios), sentimiento, necesidad y una petición concreta.",
            "Si alguien se desborda, hagan una pausa y retomen la conversación cuando haya calma.",
          ],
          sources: ["nvc", "gottmanSotu"],
        },
        {
          title: "Cuando un acuerdo se rompe",
          summary: "Pasa más de lo que parece y no tiene por qué ser el final: es una señal para hablar y revisar.",
          example: "No cumplí lo que acordamos sobre avisar antes de una cita. Te lo cuento ahora y me gustaría que lo revisemos.",
          more: [
            "En un estudio con 395 parejas de hombres del área de San Francisco, monógamas y abiertas, en el 44 % al menos uno había roto su acuerdo sexual.",
            "Una revisión de 2024 recoge que, en las no monogamias consensuadas, mentir u ocultar información se vive como más cercano a la infidelidad que lo que se hizo, y que, igual que en la monogamia, que se rompa un acuerdo duele.",
            "En otro estudio con personas poliamorosas de EE. UU., romper una regla no se vivía como «engaño»: la fidelidad se entendía como conocerse y expresar las propias necesidades y límites, lo que la autora llama «fidelidad agéntica».",
            "Algunas cosas que ayudan: contarlo pronto y en primera persona, separar qué pasó de cómo se siente cada quien, revisar si el acuerdo sigue sirviendo y acordar cómo recuperar la confianza.",
            "Si hubo un riesgo para la salud (por ejemplo, sexo sin la protección acordada), avisen pronto para que cada persona pueda decidir si se hace pruebas.",
            "En PolyAgreement pueden proponer un cambio al acuerdo, que se aplica cuando todas las partes lo aceptan.",
          ],
          sources: ["gusakova2021", "rodrigues2024", "wosick2010"],
        },
        {
          title: "Consentimiento",
          summary: "Cualquier acuerdo sobre intimidad necesita un sí real.",
          more: [
            "Planned Parenthood lo resume como FRIES (en inglés): libre (sin presión), reversible (se puede cambiar de opinión en cualquier momento), informado, entusiasta y específico (aceptar una cosa no es aceptar otras).",
            "Un acuerdo nunca obliga a nada: si cambias de opinión, dilo y vuelvan a negociarlo.",
          ],
          sources: ["ppConsent"],
        },
        {
          title: "Palabras de seguridad",
          summary: "Una palabra o frase acordada para pausar o parar algo en el momento, sin tener que dar explicaciones.",
          example: "«Amarillo»: vamos más despacio. «Rojo»: paramos y lo hablamos después, con calma.",
          more: [
            "Conviene que sea fácil de recordar y que no salga en una conversación normal, para que nadie dude de qué significa.",
            "Un sistema muy usado es el semáforo: rojo para parar, amarillo para ir más despacio o revisar, verde para seguir.",
            "No son solo para la intimidad: también sirven para pausar una discusión que se está desbordando.",
            "Al oírla, se para sin discutir ni pedir explicaciones; después se habla de qué pasó. Usarla es una forma de ejercer el consentimiento, que se puede retirar en cualquier momento.",
            "En PolyAgreement pueden guardar las palabras de seguridad del espacio y enlazarlas a los acuerdos en los que aplican.",
          ],
        },
        {
          title: "Salud sexual",
          summary: "Hablar de protección y de pruebas es parte de cuidarse, no una acusación.",
          more: [
            "Los CDC de EE. UU. recomiendan a las personas sexualmente activas hacerse pruebas de ITS al menos una vez al año, y con más frecuencia (por ejemplo, cada 3 a 6 meses) si hay varias parejas. La frecuencia adecuada depende de cada caso: consúltalo con un profesional de la salud.",
            "Un estudio encontró que las personas en relaciones abiertas acordadas usaban más protección y se hacían más pruebas que quienes eran infieles en relaciones monógamas: hablarlo abiertamente ayuda a cuidarse.",
            "En un estudio con 434 parejas heterosexuales jóvenes con mayor riesgo de ITS, las que más hablaban de cómo cuidar su salud tenían más a menudo un acuerdo explícito de monogamia y se hacían más la prueba del VIH.",
            "Acuerden qué compartir: resultados, métodos de protección y cuándo avisar a las demás parejas.",
          ],
          sources: ["cdcTesting", "conley2012", "warren2012"],
        },
        {
          title: "Privacidad de terceras personas",
          summary: "Las personas externas no aceptaron aparecer en su espacio.",
          more: [
            "Guarda lo mínimo: un nombre o un alias basta. No anotes datos de salud, direcciones ni detalles íntimos de quien no dio su permiso.",
            "Antes de compartir algo sobre una metamor u otra pareja, pregúntate si esa persona estaría de acuerdo.",
          ],
        },
        {
          title: "Cuándo pedir ayuda",
          summary: "Si los conflictos se repiten o alguien siente miedo, busca apoyo.",
          more: [
            "Un acuerdo nunca debe imponerse con presión, amenazas o miedo. Si sientes que no puedes decir que no, eso no es consentimiento.",
            "Si hay violencia o peligro, comunícate con los servicios de emergencia o con una línea de atención a la violencia de tu país.",
            "Para conflictos persistentes, busca profesionales de la psicología o de la terapia de pareja con formación en diversidad relacional, que no juzguen la forma de su relación.",
          ],
        },
      ],
    },
  ],
};
