/* Sección "Investigación". Para sumar un tema, copiá un bloque y completá los datos.
   - afirmacion: lo que se suele discutir (es el título que se ve).
   - resumen: respuesta corta, en palabras simples.
   - articulos: referencias en APA 7 (cursiva con *...*) y el enlace al artículo. */
window.INVESTIGACION = [
  {
    id: 'velocidad',
    afirmacion: 'Es más seguro ir muy despacio que ir a la velocidad del resto del tránsito',
    resumen: 'No. Un vehículo muy lento forma colas detrás de él y aumenta los conflictos con los demás, y cuanto más lento va, peor es el efecto. El riesgo de chocar por detrás depende más de la distancia que se deja y de cómo se reacciona que de ir despacio.',
    articulos: [
      { apa: 'Xu, C., Ma, J., & Tang, X. (2022). A simulation-based study of the influence of low-speed vehicles on expressway traffic safety. *Sustainability, 14*(19), Article 12165. https://doi.org/10.3390/su141912165', url: 'https://doi.org/10.3390/su141912165' },
      { apa: 'Zhang, J., Wang, Y., & Lu, G. (2019). Impact of heterogeneity of car-following behavior on rear-end crash risk. *Accident Analysis & Prevention, 125*, 275–289. https://doi.org/10.1016/j.aap.2019.02.018', url: 'https://doi.org/10.1016/j.aap.2019.02.018' }
    ]
  },
  {
    id: 'reductores',
    afirmacion: 'Los reductores de velocidad solo traen beneficios para la seguridad',
    resumen: 'No. Un reductor mal diseñado o mal ubicado tiene costos: cada uno demora a una ambulancia entre 8 y 16 segundos (casi un minuto si queda detrás de un vehículo lento) y exige a la suspensión y al agarre de las ruedas. Y un auto con la suspensión desgastada se maneja y frena peor.',
    articulos: [
      { apa: 'Öz, E., Küçükkelepçe, O., Kurt, O., & Çavuş, A. C. (2023). Effect of speed humps on ambulance delay. *Cureus, 15*(1), Article e33722. https://doi.org/10.7759/cureus.33722', url: 'https://doi.org/10.7759/cureus.33722' },
      { apa: 'García Pozuelo, D., Gauchía Babé, A., Olmeda Santamaría, E., & Díaz López, V. (2014). Bump modeling and vehicle vertical dynamics prediction. *Advances in Mechanical Engineering, 6*, Article 736576. https://doi.org/10.1155/2014/736576', url: 'https://doi.org/10.1155/2014/736576' },
      { apa: 'Lenahatu, A., & Yamin, M. (2024). Ride test on vehicles travelling over speed bumps: Simulation with CarSim software. *International Journal of Innovation in Mechanical Engineering and Advanced Materials, 6*(2), 107–118. https://doi.org/10.22441/ijimeam.v6i2.26135', url: 'https://doi.org/10.22441/ijimeam.v6i2.26135' },
      { apa: 'Georgiev, Z. A., & Kunchev, L. P. (2019). Study of the stresses in the front suspension components of a car passing over speed breakers. *IOP Conference Series: Materials Science and Engineering, 664*(1), Article 012012. https://doi.org/10.1088/1757-899X/664/1/012012', url: 'https://doi.org/10.1088/1757-899X/664/1/012012' },
      { apa: 'Schramm, T., Zwosta, T., & Prokop, G. (2025). Investigation and phenomenological modeling of degraded twin-tube shock absorbers for oil and gas loss. *Vehicles, 7*(1), Article 26. https://doi.org/10.3390/vehicles7010026', url: 'https://doi.org/10.3390/vehicles7010026' }
    ]
  },
  {
    id: 'izquierda',
    afirmacion: 'No pasa nada por ir siempre por el carril izquierdo',
    resumen: 'Sí pasa. Evitar el carril derecho y circular siempre por la izquierda hace que la ruta fluya peor y aumenta el riesgo: en un estudio sobre autopistas de Turquía, las situaciones críticas fueron casi cuatro veces más probables que en condiciones ideales, y los más perjudicados fueron los autos y colectivos que van más rápido.',
    articulos: [
      { apa: 'Doğan, E. (2025). Effects of rightmost lane avoidance phenomenon on road performance and safety: A case study in Türkiye. *International Journal of Engineering Research and Development, 17*(2), 432–448. https://doi.org/10.29137/ijerad.1607621', url: 'https://doi.org/10.29137/ijerad.1607621' }
    ]
  }
];
