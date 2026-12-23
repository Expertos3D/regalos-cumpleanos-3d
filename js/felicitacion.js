// Felicitaciones: tres tonos, sin fórmulas de tarjeta y sin adivinar el género.
import { INTERESES } from './ideas.js';
// f: lo medido en el recuerdo, si lo hay. Cada cierre dice algo que solo vale para esta pieza.
const CIERRE = {
  lampara: () => ['Enciéndela cuando quieras volver a verlo.', 'De día parece un secreto. Espera a que se haga de noche.'], capas: () => ['Aléjate dos pasos y verás a quién se parece.', 'Son cuatro colores. El resto lo pones tú.'],
  lugar: f => f ? [`El marcador está en ${f.sitio}. Tú sabes por qué.`, `Es un trozo de mapa con ${f.edificios > 1 ? f.cuantos + ' edificios' : 'un solo edificio'}, pero solo importa un punto.`] : ['Pon el dedo en el marcador: ahí empieza la historia.'],
  voz: f => f ? (f.que === 'felicitacion' ? [`Son ${f.segundos} segundos de mi voz, de abajo arriba: soy yo, felicitándote.`, `Pasa el dedo desde el pie hasta el borde. Eso que notas es lo que te he dicho.`] : [`Son ${f.segundos} segundos de sonido, de abajo arriba. A ver si adivinas qué dice.`, 'Pasa el dedo desde el pie hasta el borde: no suena, pero está entero.']) : ['Se lee de abajo arriba.'],
  cielo: f => f ? [`Es el cielo del ${f.fecha} sobre ${f.ciudad}. No va a repetirse; por eso te lo guardo aquí.`, `Busca ${f.estrella}: aquel ${f.dia} estaba ${f.altura}.`] : ['Apaga la luz de la habitación y enciende esta.'],
};
export const TONOS = { carino: 'Con cariño', humor: 'Con humor', breve: 'Breve' };
export function felicitar(b, modelo, tono = 'carino', n = 0, f = null) {
  const N = b.nombre, e = b.edad, D = b.intereses.map(i => INTERESES[i]?.deseo).filter(Boolean), d = D.length ? D[n % D.length] : 'Que este año traiga pocas prisas y muchas buenas razones para celebrar.', L = CIERRE[modelo](f), fr = (b.frase || '').trim(), c = L[n % L.length] + (fr && tono !== 'breve' ? ` Y ya sabes: «${fr}».` : ''), pick = l => l[n % l.length];
  if (tono === 'breve') return pick([`${N}, feliz cumpleaños. ${c}`, `Felicidades, ${N}. Esto solo podía ser para ti. ${c}`, `${N}: ${e ? e + ' años y ' : ''}un recuerdo que ahora se puede tocar. Felicidades.`]);
  if (tono === 'humor') return pick([`${N}, feliz cumpleaños. ${e ? 'Dicen que ' + e + ' es solo un número; por si acaso, no lo he puesto muy grande. ' : ''}${d} ${c} Y no, no se puede devolver: está hecho para ti.`, `Felicidades, ${N}. Pensé en calcetines, pero esto tarda más en gastarse. ${d} ${c}`, `${N}, un año más y sigues sin manual de instrucciones. ${d} ${c} Lo de soplar las velas va aparte.`]);
  return pick([`${N}, feliz cumpleaños. ${e && e < 16 ? e + (e > 1 ? ' años dan' : ' año da') + ' para mucho, y esto no ha hecho más que empezar. ' : e ? 'Son ' + e + ' años y de algunos tengo la suerte de haber formado parte. ' : 'Tengo la suerte de haber formado parte de algunos de tus años. '}Quería regalarte algo que no existiera antes de pensar en ti. ${d} ${c}`, `Querer a alguien también es acordarse de los detalles, ${N}. Este lo he guardado para hoy. ${d} ${c} Feliz cumpleaños.`, `Feliz cumpleaños, ${N}. Hay recuerdos que merecen algo mejor que una carpeta del móvil, y este es uno. ${d} ${c}`]);
}
