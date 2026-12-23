# Generador de regalos de cumpleaños 3D

Convierte un recuerdo en un regalo que se imprime en 3D: **una foto, la voz de alguien, un lugar o una fecha**. Eliges una idea, la ajustas y descargas el **STL** o el **3MF por colores**. Funciona en el navegador, sin instalar nada y sin cuenta.

![Generador de regalos de cumpleaños 3D de EXPERTOS3D](portada.jpg)

👉 **Úsalo online:** https://expertos3d.com/herramientas/regalos-cumpleanos-3d (con guía y preguntas frecuentes)

## Qué hace

- **Lámpara de foto:** la imagen está en el grosor de la pantalla y aparece al encender la luz. Redonda o cuadrada, con el nombre en la base.
- **Mapa en relieve:** calles y edificios reales de un lugar, con agua, playas y parques, y un marcador en el punto exacto.
- **Florero de voz:** el perfil sigue la onda de una grabación de hasta 15 segundos.
- **Cielo encendido:** las estrellas y constelaciones de una fecha, una hora y una ciudad.
- **Retrato en capas:** una foto en cuatro colores apilados, con marco y soporte.

Con un recuerdo propone tres ideas, y cada recuerdo más suma otra, hasta seis. En cada una se puede cambiar el estilo, la forma, el tamaño, los colores y el texto. También crea una imagen del regalo y una felicitación. Todas las piezas se imprimen sin soportes en una cama de 220 × 220 mm.

## Limitaciones

- Los cinco modelos se han comprobado en un laminador, pero aún no los hemos impreso. Revisa cada archivo antes de imprimir.
- Las ideas y los textos salen de un repertorio propio, no de una inteligencia artificial.
- El mapa depende de lo que haya dibujado en OpenStreetMap. Los servidores son públicos y gratuitos: pueden tardar un minuto.
- En el 3MF cada color va como una parte separada. Los filamentos se asignan a mano en el laminador.
- La lámpara y el cielo van con luz LED fría, nunca con una vela.

## Usarlo en tu ordenador

El código usa módulos de JavaScript, así que hace falta un servidor local; abrir `index.html` con doble clic no funciona. Con Python:

```bash
python3 -m http.server 8000
```

Después abre http://localhost:8000. Necesita conexión: las bibliotecas, las tipografías, las siluetas y el catálogo de estrellas se cargan desde jsDelivr.

## Privacidad

La foto y la voz se procesan en el navegador y no se envían a ningún servidor. Si buscas un lugar, el texto va a Nominatim y las coordenadas a un servidor público de Overpass, ambos con datos de OpenStreetMap. Los regalos guardados quedan en el almacenamiento del navegador.

## Archivos

- `js/modelos.js`: geometría de los cinco modelos.
- `js/solido.js` y `js/texto.js`: cuerpos sólidos, letras y comprobaciones.
- `js/ideas.js` y `js/hechos.js`: ideas, textos y lo que se mide en cada recuerdo.
- `js/lugar.js`, `js/voz.js`, `js/foto.js`, `js/cielo.js`: entrada de datos.
- `js/estudio.js` y `js/montaje.js`: escena 3D, imagen final y ficha de impresión.
- `js/exportar.js`: STL y 3MF.
- `js/app.js`: interfaz.

## Licencias

- **Código** (este repositorio): licencia MIT, ver [LICENSE](LICENSE).
- **Mapa de ejemplo** (`js/muestra.js`, centro de Valencia): © Colaboradores de OpenStreetMap, licencia [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Los mapas que generes también deben llevar esa atribución.
- Bibliotecas, no incluidas en el repositorio: [three.js](https://github.com/mrdoob/three.js) 0.180.0, [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.9.1, [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) 0.0.24 y [opentype.js](https://github.com/opentypejs/opentype.js) 1.3.4 (MIT); [Manifold](https://github.com/elalish/manifold) 4.0.0 y [Material Design Icons](https://github.com/Templarian/MaterialDesign) 7.4.47 (Apache 2.0); datos de estrellas de [d3-celestial](https://github.com/ofrohn/d3-celestial) 0.7.35 (BSD 3-Clause); tipografías de [Fontsource](https://github.com/fontsource/fontsource) (SIL OFL 1.1).

Hecho por [EXPERTOS3D](https://expertos3d.com), guías de impresión 3D en español.

---

**EN:** Browser-based generator of 3D-printable birthday gifts made from a memory: a photo lamp (lithophane), a relief map of a real place, a vase shaped by a voice recording, the night sky of a date and city, and a four-colour layered portrait. STL or per-colour 3MF, no supports. Spanish interface, no account; photos and recordings never leave your browser, place searches go to OpenStreetMap services. The models have been checked in a slicer but not printed yet. Online: https://expertos3d.com/herramientas/regalos-cumpleanos-3d
