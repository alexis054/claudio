/* Sección "Investigación": respaldo con artículos científicos de lo que enseñamos.
   Para sumar un tema o un artículo, copiá un bloque y completá los datos.
   - resumen: qué dice el artículo, en palabras simples.
   - limite: qué NO dice o qué hay que tener en cuenta (para no exagerar).
   - apa: referencia en APA 7. El título del artículo va en minúscula inicial y la revista en cursiva (*...*).
   - doi / url: enlace que abre el botón "Obtener más información". */
window.INVESTIGACION = [
  {
    id: 'velocidad',
    titulo: 'Velocidad al conducir',
    pregunta: '¿Es más seguro ir muy lento que ir a la velocidad del resto del tránsito?',
    conclusion: 'La evidencia que reunimos muestra que ir muy por debajo de la velocidad del flujo no elimina el riesgo: genera colas, frenadas bruscas y maniobras de esquive que aumentan los conflictos con otros vehículos. Mantener una velocidad acorde al resto del tránsito, siempre dentro del límite permitido, es lo que enseñamos en las clases.',
    articulos: [
      {
        titulo: 'Los vehículos lentos en autopistas generan colas y más conflictos',
        autores: 'Xu, Ma y Tang (2022)',
        resumen: [
          'Los autores simularon qué pasa en una autopista urbana de Nanjing (China) cuando un vehículo circula a baja velocidad, usando datos reales de la zona.',
          'Encontraron que el vehículo lento forma una cola detrás de él, y que el mayor perjuicio se concentra en los primeros 400 metros después de la entrada a la autopista.',
          'Cuanto más lento iba ese vehículo, peores eran los efectos sobre el resto del tránsito. Según el carril por el que circulaba, cambiaba el tipo de conflicto: más choques por alcance en el carril central y más cruces de carril en el carril externo.'
        ],
        limite: 'Es un estudio de simulación sobre autopistas; no mide choques reales ni calles urbanas comunes.',
        apa: 'Xu, C., Ma, J., & Tang, X. (2022). A simulation-based study of the influence of low-speed vehicles on expressway traffic safety. *Sustainability, 14*(19), Article 12165. https://doi.org/10.3390/su141912165',
        url: 'https://doi.org/10.3390/su141912165'
      },
      {
        titulo: 'Qué hace que un conductor tenga más riesgo de chocar por detrás',
        autores: 'Zhang, Wang y Lu (2019)',
        resumen: [
          'Los autores analizaron trayectorias reales de vehículos en una autopista de Estados Unidos y simularon distintos estilos de manejo para ver cuáles aumentan el riesgo de choque por alcance.',
          'El riesgo aumenta cuando el conductor mantiene menos margen de seguridad con el de adelante, tarda más en reaccionar o reacciona de forma menos adecuada al frenar y acelerar.',
          'También observaron que la mezcla de estilos de manejo en el tránsito influye en las ondas de frenado que se propagan hacia atrás.'
        ],
        limite: 'El estudio no compara velocidades bajas contra velocidades normales: analiza el comportamiento al seguir a otro vehículo. Se usa para mostrar que el riesgo depende del margen y de la reacción, no solo de “ir despacio”.',
        apa: 'Zhang, J., Wang, Y., & Lu, G. (2019). Impact of heterogeneity of car-following behavior on rear-end crash risk. *Accident Analysis & Prevention, 125*, 275–289. https://doi.org/10.1016/j.aap.2019.02.018',
        url: 'https://doi.org/10.1016/j.aap.2019.02.018'
      }
    ]
  }
];
