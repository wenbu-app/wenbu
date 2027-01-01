import type { InternationalCopy } from './types';

export const spanish: InternationalCopy = {
  brand: 'Wenbu',
  homeTitle: 'BaZi, I Ching y tarot gratis',
  homeLead: 'Empieza con una pregunta que quieras explorar.',
  homeDescription:
    'Calcula tu carta BaZi o Zi Wei, consulta un hexagrama del I Ching o haz una tirada de tarot. Accede gratis, sin registro, y consulta los métodos y las fuentes.',
  navigation: 'Navegación principal',
  library: 'Guía de inicio',
  libraryTitle: 'Cómo elegir entre BaZi, I Ching, tarot y Zi Wei',
  libraryLead:
    'Si tienes datos de nacimiento y quieres ver una carta, empieza con BaZi o Zi Wei. Si quieres ordenar una pregunta sobre el presente, prueba el I Ching o el tarot.',
  questions: [
    {
      question: '¿Puedo calcular BaZi sin saber la hora de nacimiento?',
      answer:
        'Sí. Se muestran los pilares del año, el mes y el día y se omite el de la hora. Cerca del cambio de un término solar, la hora real puede afectar al año o al mes. La carta Zi Wei sí requiere una hora conocida.',
    },
    {
      question: '¿Tengo que crear una cuenta para probar el tarot o el I Ching?',
      answer:
        'Puedes usarlos sin registro. El tarot, el I Ching y la carta del día se pueden consultar sin datos de nacimiento. Las opciones de guardado y de interpretación con IA se explican en sus propias pantallas.',
    },
    {
      question: '¿Qué debo guardar para revisar el resultado más tarde?',
      answer:
        'En BaZi, la zona horaria y la regla de cambio de día. En el I Ching, las seis líneas de abajo arriba. En el tarot, el orden y la posición de las cartas. En Zi Wei, la fecha y la hora locales usadas en el cálculo.',
    },
  ],
  compareHeading: 'Elige una herramienta',
  guideHeading: 'Cómo usarla',
  resultHeading: 'Tu resultado',
  sources: 'Método y fuentes',
  methodology: 'Métodos de cálculo (en inglés)',
  fullLibrary: 'Biblioteca completa (en inglés)',
  fullApp: 'Abrir funciones avanzadas (en inglés)',
  agent: 'Consultar al agente en español',
  privacy: 'Privacidad (en inglés)',
  terms: 'Condiciones (en inglés)',
  skip: 'Ir al contenido',
  disclosure:
    'Estas herramientas sirven para conocer las tradiciones y reflexionar. Las reglas de cálculo y las interpretaciones simbólicas tienen alcances distintos.',
  loading: 'Obteniendo el resultado…',
  unavailable: 'No se pudo obtener el resultado. Comprueba tu conexión y vuelve a intentarlo.',
  invalid: 'Revisa la fecha, la hora y las opciones seleccionadas.',
  rateLimited: 'Espera un momento antes de volver a intentarlo.',
  javascript:
    'Activa JavaScript para usar la herramienta. Puedes seguir leyendo las instrucciones y las fuentes.',
  prompts: {
    date: 'Fecha de nacimiento (gregoriana)',
    time: 'Hora local de nacimiento',
    zone: 'Zona horaria del lugar de nacimiento',
    zoneTip: 'Por ejemplo, Europe/Madrid o America/Mexico_City. Usa la zona del lugar de nacimiento.',
    timeUnknown: 'No conozco la hora de nacimiento',
    sex: 'Sexo empleado en el cálculo tradicional',
    female: 'Femenino',
    male: 'Masculino',
    boundary: 'Cambio de día',
    midnight: 'Medianoche (00:00)',
    ziHour: 'Inicio de la hora Zi (23:00)',
    solar: 'Ajustar a la hora solar aparente aproximada',
    longitude: 'Longitud del lugar de nacimiento (este positivo)',
    cards: 'Número de cartas',
    one: 'Una',
    three: 'Tres',
    reverse: 'Incluir cartas invertidas',
    manual: 'Introducir mis seis líneas',
    line: 'Línea (de abajo arriba)',
    original: 'Hexagrama inicial',
    changed: 'Hexagrama resultante',
    moving: 'Líneas mutantes',
    master: 'Maestro del día',
    pillars: ['Año', 'Mes', 'Día', 'Hora'],
    elements: 'Recuento de los cinco elementos visibles',
    elementNames: ['Madera', 'Fuego', 'Tierra', 'Metal', 'Agua'],
    omittedHour:
      'Se omite el pilar de la hora. En un día de cambio de término solar, comprueba también los pilares del año y del mes.',
    correctedClock:
      'El ajuste solar es aproximado. Si la hora está cerca de un límite, compara con la hora original.',
    lateZi:
      'Cerca de las 23:00, la regla de cambio de día afecta a los pilares del día y de la hora. Conserva el ajuste elegido.',
    palace: 'Palacio',
    stars: 'Estrellas principales',
    bodyPalace: 'Palacio del cuerpo',
    noMajorStars: 'Sin estrellas principales listadas',
    upright: 'Al derecho',
    reversed: 'Invertida',
    positions: ['Situación', 'Tensión', 'Siguiente paso'],
    reflection: 'Reflexión',
    dailyPrompt: '¿Qué acción pequeña puedes probar hoy para aclarar una decisión pendiente?',
    sourceLanguage: 'Nombre original',
  },
  tools: {
    bazi: {
      name: 'BaZi',
      title: 'Calculadora BaZi gratis: los Cuatro Pilares',
      description:
        'Calcula los Cuatro Pilares y el Maestro del día con tu fecha, hora y zona horaria de nacimiento. Si desconoces la hora, puedes dejar ese pilar en blanco.',
      action: 'Calcular mi carta BaZi',
      guide: [
        'Indica la fecha gregoriana y la zona horaria del lugar de nacimiento.',
        'Si no conoces la hora, marca la casilla. Cerca de medianoche, comprueba la regla de cambio de día.',
        'Revisa primero los pilares y el Maestro del día. El recuento recoge los troncos y ramas visibles.',
      ],
    },
    iching: {
      name: 'I Ching',
      title: 'I Ching gratis: consulta de seis líneas',
      description:
        'Introduce tus seis líneas de abajo arriba, o usa una tirada con la distribución de tres monedas. Consulta el hexagrama inicial, las líneas mutantes y el hexagrama resultante.',
      action: 'Consultar el hexagrama',
      guide: [
        'Piensa en una situación o decisión concreta.',
        'Introduce las líneas ya registradas o genera una tirada con la herramienta.',
        'Anota el hexagrama inicial, las líneas mutantes y el hexagrama resultante para poder revisarlos.',
      ],
    },
    tarot: {
      name: 'Tarot',
      title: 'Tarot gratis: tiradas de una o tres cartas',
      description:
        'Saca una o tres cartas de la baraja de 78 ilustraciones de Wenbu. Elige si admites cartas invertidas y consulta su lugar en la tirada.',
      action: 'Sacar cartas de tarot',
      guide: [
        'Elige una carta para una pregunta breve o tres para revisar la situación, la tensión y un siguiente paso.',
        'Decide si quieres incluir cartas invertidas.',
        'Conserva el orden y la orientación. Usa lo que te sugieren las cartas para pensar en una acción concreta.',
      ],
    },
    ziwei: {
      name: 'Zi Wei',
      title: 'Calculadora gratis de Zi Wei Dou Shu',
      description:
        'Introduce la fecha gregoriana, la hora local de nacimiento y el sexo usado por el método tradicional. Consulta los doce palacios y sus estrellas principales.',
      action: 'Calcular mi carta Zi Wei',
      guide: [
        'Introduce la fecha gregoriana y la hora que marcaba el reloj local al nacer.',
        'Selecciona el sexo que utiliza la convención tradicional. Se usa la hora civil local.',
        'Ubica los palacios de la vida y del cuerpo antes de recorrer las estrellas principales.',
      ],
    },
    daily: {
      name: 'Carta del día',
      title: 'Carta de tarot del día gratis',
      description:
        'Abre tu carta del día según la zona horaria del navegador y lee una pregunta breve de reflexión. No requiere datos de nacimiento.',
      action: 'Revelar mi carta del día',
      guide: [
        'Abre la carta de hoy según tu zona horaria actual.',
        'Piensa en una acción pequeña que puedas probar durante el día.',
        'Por la noche, revisa qué ocurrió y cómo te sentiste.',
      ],
    },
  },
};
