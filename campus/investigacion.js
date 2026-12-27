/* Sección "Investigación". Para sumar un tema, copiá un bloque y completá los datos.
   - afirmacion: lo que se suele discutir (es el título que se ve).
   - resumen: respuesta corta, en palabras simples.
   - articulos: referencias en APA 7 (cursiva con *...*) y el enlace al artículo. */
window.INVESTIGACION = [
  {
    id: 'velocidad',
    afirmacion: 'Es más seguro ir muy despacio que ir a la velocidad del resto del tránsito',
    resumen: 'No. Un vehículo muy lento forma colas y genera más situaciones de riesgo para los demás, y cuanto más lento, peor. Estudios clásicos ya mostraban que los conductores mucho más lentos que el resto se accidentaban más.',
    articulos: [
      { apa: 'Xu, C., Ma, J., & Tang, X. (2022). A simulation-based study of the influence of low-speed vehicles on expressway traffic safety. *Sustainability, 14*(19), Article 12165. https://doi.org/10.3390/su141912165', url: 'https://doi.org/10.3390/su141912165' },
      { apa: 'Solomon, D. (1964). *Accidents on main rural highways related to speed, driver, and vehicle*. U.S. Department of Commerce, Bureau of Public Roads. https://www.fhwa.dot.gov/publications/research/safety/98154/speed.cfm', url: 'https://www.fhwa.dot.gov/publications/research/safety/98154/speed.cfm' },
      { apa: 'Zhang, J., Wang, Y., & Lu, G. (2019). Impact of heterogeneity of car-following behavior on rear-end crash risk. *Accident Analysis & Prevention, 125*, 275–289. https://doi.org/10.1016/j.aap.2019.02.018', url: 'https://doi.org/10.1016/j.aap.2019.02.018' }
    ]
  },
  {
    id: 'reductores',
    afirmacion: 'Los reductores de velocidad solo traen beneficios para la seguridad',
    resumen: 'No. Un reductor mal diseñado o mal ubicado demora a las ambulancias, castiga la suspensión y hace que las ruedas pierdan agarre. Y un auto con la suspensión gastada frena y se maneja peor.',
    articulos: [
      { apa: 'Öz, E., Küçükkelepçe, O., Kurt, O., & Çavuş, A. C. (2023). Effect of speed humps on ambulance delay. *Cureus, 15*(1), Article e33722. https://doi.org/10.7759/cureus.33722', url: 'https://doi.org/10.7759/cureus.33722' },
      { apa: 'García-Pozuelo, D., Olmeda, E., Gauchía, A., & Díaz, V. (2011). Influence of speed bumps design on vehicle safety. In *Proceedings of the ASME 2011 International Mechanical Engineering Congress and Exposition* (Paper No. IMECE2011-62389). ASME. https://doi.org/10.1115/IMECE2011-62389', url: 'https://doi.org/10.1115/IMECE2011-62389' },
      { apa: 'García Pozuelo, D., Gauchía Babé, A., Olmeda Santamaría, E., & Díaz López, V. (2014). Bump modeling and vehicle vertical dynamics prediction. *Advances in Mechanical Engineering, 6*, Article 736576. https://doi.org/10.1155/2014/736576', url: 'https://doi.org/10.1155/2014/736576' },
      { apa: 'Lenahatu, A., & Yamin, M. (2024). Ride test on vehicles travelling over speed bumps: Simulation with CarSim software. *International Journal of Innovation in Mechanical Engineering and Advanced Materials, 6*(2), 107–118. https://doi.org/10.22441/ijimeam.v6i2.26135', url: 'https://doi.org/10.22441/ijimeam.v6i2.26135' },
      { apa: 'Georgiev, Z. A., & Kunchev, L. P. (2019). Study of the stresses in the front suspension components of a car passing over speed breakers. *IOP Conference Series: Materials Science and Engineering, 664*(1), Article 012012. https://doi.org/10.1088/1757-899X/664/1/012012', url: 'https://doi.org/10.1088/1757-899X/664/1/012012' },
      { apa: 'Schramm, T., Zwosta, T., & Prokop, G. (2025). Investigation and phenomenological modeling of degraded twin-tube shock absorbers for oil and gas loss. *Vehicles, 7*(1), Article 26. https://doi.org/10.3390/vehicles7010026', url: 'https://doi.org/10.3390/vehicles7010026' }
    ]
  },
  {
    id: 'izquierda',
    afirmacion: 'No pasa nada por ir siempre por el carril izquierdo',
    resumen: 'No. Ir siempre por el carril izquierdo traba el tránsito y aumenta las situaciones de riesgo, sobre todo para los que van más rápido. Un vehículo lento en el carril de sobrepaso hace que todo el flujo tarde más en normalizarse.',
    articulos: [
      { apa: 'Doğan, E. (2025). Effects of rightmost lane avoidance phenomenon on road performance and safety: A case study in Türkiye. *International Journal of Engineering Research and Development, 17*(2), 432–448. https://doi.org/10.29137/ijerad.1607621', url: 'https://doi.org/10.29137/ijerad.1607621' },
      { apa: 'Han, D., & Lee, J. (2026). Impacts of human drivers\' keep right rule noncompliance on sustainable freeway operations in mixed traffic. *Sustainability, 18*(2), Article 672. https://doi.org/10.3390/su18020672', url: 'https://doi.org/10.3390/su18020672' }
    ]
  },
  {
    id: 'semaforos',
    afirmacion: 'Con un semáforo en cada esquina el tránsito es más seguro',
    resumen: 'No siempre. En cruces que antes no tenían semáforo, ponerlo no redujo los choques graves y aumentó los choques en general. Reemplazar semáforos por rotondas redujo muchísimo los choques graves.',
    articulos: [
      { apa: 'Short, M. S., Woelfl, G. A., & Chang, C.-J. (1982). Effects of traffic signal installation on accidents. *Accident Analysis & Prevention, 14*(2), 135–145. https://doi.org/10.1016/0001-4575(82)90080-X', url: 'https://doi.org/10.1016/0001-4575(82)90080-X' },
      { apa: 'Dai, B., Wang, X., Guo, Q., Yue, L., Luo, G., & Bai, Y. (2026). Safety effects of signalizing uncontrolled intersections on suburban arterials: An empirical Bayes before-after evaluation by crash type. *Accident Analysis & Prevention, 237*, Article 108737. https://www.sciencedirect.com/science/article/abs/pii/S0001457526003465', url: 'https://www.sciencedirect.com/science/article/abs/pii/S0001457526003465' },
      { apa: 'Persaud, B. N., Hauer, E., Retting, R. A., Vallurupalli, R., & Mucsi, K. (1997). Crash reductions related to traffic signal removal in Philadelphia. *Accident Analysis & Prevention, 29*(6), 803–810. https://doi.org/10.1016/S0001-4575(97)00049-3', url: 'https://doi.org/10.1016/S0001-4575(97)00049-3' },
      { apa: 'Retting, R. A., Persaud, B. N., Garder, P. E., & Lord, D. (2001). Crash and injury reduction following installation of roundabouts in the United States. *American Journal of Public Health, 91*(4), 628–631. https://doi.org/10.2105/AJPH.91.4.628', url: 'https://doi.org/10.2105/AJPH.91.4.628' }
    ]
  }
];
