// =====================================================================
// EL POBLE — FASE I: ELS SIS DOCUMENTS NARRATIUS (dades pures, sense Three.js ni DOM)
// =====================================================================
// Els TEXTOS són els de l'especificació, sense canviar-ne ni resumir-ne res (una prova ho comprova paraula per paraula). Les cometes
// « » de l'especificació només delimitaven el text: no en formen part (la font del joc no té aquests signes).
// `place` = on es veu el paper al món (coordenades en metres; y = cara de dalt de la superfície on reposa);
// `support` = on reposa: un moble que ja existeix (`furniture`: id de layout.js) o un suport nou (`new`) dibuixat per village.js.
// Cap moble nou té col·lisió: són lleixes baixes arrimades a la paret (≤ 0,30 m de fons, menys que el radi del jugador, 0,35 m).
// Època: 1910–1925. Paper, llibretes, registres i cartes: res de pergamins ni de cal·ligrafia medieval.
// =====================================================================

export const NARRATIVE_DOCS = [
  {
    id: 'doc-campaner', kind: 'notebook', title: 'Quadern del campaner', date: '14 de febrer de 1911',
    source: 'Església, vora la porta del campanar',
    prompt: 'E - llegir el quadern', closeDistance: 2.8,
    text: 'Avui el rector m’ha prohibit tocar les tres campanes seguides. Diu que, per avisar el poble, només cal tocar la gran. No m’ha dit per què. Ahir, passada la mitjanit, vaig sentir tres repics al campanar. Vaig pujar-hi i la porta era tancada, i la clau era a la meva butxaca. Algú toca les campanes de nit.\n\nPere, el campaner',
    support: { type: 'new', id: 'DOC-STAND-BELFRY', style: 'wallTable', box: { xMin: -3.0, xMax: -2.7, zMin: -10.15, zMax: -9.75 }, top: 0.84 },
    place: { x: -2.86, y: 0.84, z: -9.95, rotY: Math.PI / 2 + 0.12 }, interact: { x: -2.85, z: -9.95, range: 1.7, facing: 0.3 },
  },
  {
    id: 'doc-mare', kind: 'letter', title: 'Carta d’una mare', date: '3 de novembre de 1912',
    source: 'Casa A, sobre la taula',
    prompt: 'E - llegir la carta', closeDistance: 2.8,
    text: 'Fill meu,\n\nAhir van tancar el camí. Ningú no pot entrar al poble i ningú no en pot sortir. En Pau va desaparèixer fa tres nits, i avui la Marta ja no era a casa.\n\nNo sé què passa en aquest poble. Només sé que tinc por.\n\nMare',
    support: { type: 'furniture', id: 'A-TAB' },
    place: { x: -9.6, y: 0.8, z: -3.95, rotY: 0.3 }, interact: { x: -9.6, z: -3.95, range: 1.7, facing: 0.35 },
  },
  {
    id: 'doc-rector', kind: 'note', title: 'Nota reservada del rector', date: '27 de desembre de 1913',
    source: 'Església, sobre l’altar',
    prompt: 'E - llegir la nota', closeDistance: 2.8,
    text: 'Han desaparegut set persones en dos anys. Algunes han mort de cop, sense cap causa. El poble té por, i l’alcalde ha ordenat que ningú no entri ni surti.\n\nEl meu predecessor em va deixar escrit que les tres campanes han de sonar en un ordre precís. No és cap costum religiós. La nit que van desaparèixer els germans de Can Carbó, algú les va tocar en l’ordre equivocat. L’endemà, la porta de la cripta era oberta.\n\nCada vegada som menys.',
    support: { type: 'furniture', id: 'ALT' },
    place: { x: -0.32, y: 1.014, z: -18.72, rotY: -0.18 }, interact: { x: -0.32, z: -18.72, range: 1.8, facing: 0.35 },
  },
  {
    id: 'doc-registre', kind: 'register', title: 'Registre d’enterraments i incidències', date: 'Anotacions entre 1916 i 1922',
    source: 'Caseta del cementiri, taula de treball',
    prompt: 'E - llegir el registre', closeDistance: 2.8,
    entries: ['04/02/1916 - Sibil·la Aldaira', '17/10/1918', '09/06/1920', '21/11/1922'],
    marginLabel: 'Al marge, a llapis:',
    margin: 'No s’han de fer més anotacions. Qualsevol consulta s’ha d’adreçar a l’alcalde.',
    support: { type: 'new', id: 'DOC-STAND-SHED', style: 'workTable', box: { xMin: 25.95, xMax: 26.7, zMin: -30.5, zMax: -30.2 }, top: 0.9 },
    place: { x: 26.32, y: 0.9, z: -30.35, rotY: 0.05 }, interact: { x: 26.3, z: -30.3, range: 1.7, facing: 0.3 },
  },
  {
    id: 'doc-inscripcio', kind: 'copy', title: 'Còpia d’una inscripció de la cripta', date: 'Còpia feta el 1921 d’una inscripció anterior',
    source: 'Mausoleu, vora la porta',
    prompt: 'E - llegir la còpia', closeDistance: 2.8,
    text: 'La campana no va a missa, però a tots avisa.',
    support: { type: 'new', id: 'DOC-STAND-MAU', style: 'stoneLedge', box: { xMin: 13.15, xMax: 13.75, zMin: -29.9, zMax: -29.62 }, top: 0.9 },
    place: { x: 13.45, y: 0.9, z: -29.76, rotY: 0.12 }, interact: { x: 13.45, z: -29.76, range: 1.7, facing: 0.4 },
  },
  {
    id: 'doc-alcalde', kind: 'mayor', title: 'Última carta de l’alcalde', date: '30 de gener de 1924',
    source: 'Casa B, sobre la taula del balcó',
    prompt: 'E - llegir la carta', closeDistance: 2.8,
    text: 'Ja gairebé no queda ningú al poble. Fa anys que hi passen coses estranyes: persones que desapareixen i morts que ningú no entén. Per això vam tancar el camí, i ningú no ha pogut entrar ni sortir.\n\nDesprés, per por, vam posar panys a totes les portes i en vam amagar les claus. Vam fer portes secretes perquè ningú no pogués fugir. Potser ara ho faríem diferent.\n\nQui llegeixi això, que surti sí o sí. Si et quedes a dins, desapareixes.',
    support: { type: 'furniture', id: 'B-TAB' },
    place: { x: 10.78, y: 0.8, z: -6.2, rotY: -0.1 }, interact: { x: 10.78, z: -6.2, range: 1.7, facing: 0.35 },
  },
];

// Text complet tal com es llegeix al menú de pausa (pestanya Documents). El registre de la caseta no té «text» propi: són les quatre dates
// i l'anotació al marge.
export function narrativeText(d) {
  if (d.kind === 'register') return `${d.entries.join('\n')}\n\n${d.marginLabel}\n${d.margin}`;
  return d.text;
}
