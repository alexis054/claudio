// Contenido del campus. Cada ítem con `file`/`url` en null se muestra como "A cargar".
// Para publicar un PDF: copiarlo a /campus/files/ y poner file: "files/nombre.pdf".
window.CAMPUS_DATA = {
  manual: [
    { title: "Manual del Conductor", desc: "Material de lectura básico para el examen teórico.", file: null }
  ],
  leyes: [
    { title: "Ley Nacional de Tránsito 24.449", desc: "Norma base de la circulación en todo el país.", file: null },
    { title: "Ley 13.927, Provincia de Buenos Aires", desc: "Adhesión provincial a la ley nacional.", file: null },
    { title: "Decreto 532/09", desc: "Reglamentación provincial de la ley de tránsito.", file: null }
  ],
  videosManiobras: [
    { title: "Estacionamiento en paralelo", desc: "Paso a paso, con referencias visuales.", url: null },
    { title: "Estacionamiento en 90 grados", desc: "Marcha atrás y de frente.", url: null },
    { title: "Arranque y detención en pendiente", desc: "Control de embrague y freno de mano.", url: null }
  ],
  videosTransito: [
    { title: "Cruce de esquinas", desc: "Prioridades de paso y lectura de la intersección.", url: null },
    { title: "Rotondas", desc: "Cómo ingresar, circular y salir.", url: null },
    { title: "Conducción defensiva", desc: "Anticipar los errores de otros conductores.", url: null }
  ],
  videosMecanica: [
    { title: "Cómo frena un auto", desc: "Frenos, ABS y distancia de detención.", url: null },
    { title: "Neumáticos: presión y desgaste", desc: "Qué controlar y cada cuánto.", url: null },
    { title: "Niveles y fluidos básicos", desc: "Aceite, refrigerante y líquido de frenos.", url: null }
  ],
  investigacion: [
    { title: "Factores humanos en los siniestros viales", desc: "Resumen del tema que vemos en las clases teóricas.", file: null },
    { title: "Velocidad y gravedad de los impactos", desc: "Por qué pocos km/h cambian el resultado de un choque.", file: null },
    { title: "Distracciones al volante", desc: "Evidencia sobre celular, acompañantes y fatiga.", file: null }
  ],
  cuestionario: [
    { q: "En una esquina sin semáforo ni señales, ¿quién tiene prioridad de paso?", o: ["El que viene por la derecha", "El que viene por la izquierda", "El vehículo más grande", "El que llegó con mayor velocidad"], a: 0, e: "Sin señalización, la prioridad es del vehículo que se aproxima desde la derecha." },
    { q: "¿Quiénes deben usar cinturón de seguridad?", o: ["Solo el conductor", "Conductor y acompañante delantero", "Todos los ocupantes", "Solo en ruta"], a: 2, e: "El cinturón es obligatorio para todos los ocupantes del vehículo, en ciudad y en ruta." },
    { q: "Un peatón cruza por la senda peatonal. ¿Qué debés hacer?", o: ["Tocar bocina para que se apure", "Acelerar para pasar antes", "Detenerte y dejarlo cruzar", "Pasar si hay lugar"], a: 2, e: "El peatón que cruza por la senda tiene prioridad de paso." },
    { q: "¿Cómo se calcula una distancia de seguridad prudente en ciudad?", o: ["Un metro por cada auto", "Unos dos o tres segundos detrás del vehículo de adelante", "Medio metro", "No hace falta si hay poco tránsito"], a: 1, e: "Se mide en tiempo y no en metros: crece con la velocidad y con lluvia o poca visibilidad." },
    { q: "En las rutas, ¿cómo deben circular los autos en cuanto a las luces?", o: ["Sin luces de día", "Con luces bajas encendidas, también de día", "Con luces altas", "Solo con balizas"], a: 1, e: "En ruta se circula con luces bajas encendidas las 24 horas." },
    { q: "¿Cuándo conviene medir la presión de los neumáticos?", o: ["Recién terminado un viaje largo", "Con los neumáticos fríos", "Solo si se ven bajos", "Con el auto en marcha"], a: 1, e: "Con el neumático caliente la presión sube y la medición da un valor falso." }
  ],
  checklistViaje: [
    "Nivel de aceite y de refrigerante, con el motor frío",
    "Líquido de frenos y de limpiaparabrisas",
    "Presión de los cuatro neumáticos y la de auxilio",
    "Auxilio, gato y llave de ruedas en su lugar",
    "Luces, balizas y limpiaparabrisas funcionando",
    "Licencia, DNI, seguro y revisión técnica al día",
    "Matafuego y balizas portátiles dentro del auto",
    "Ruta planificada y pausas de descanso cada 2 horas aprox."
  ]
};
