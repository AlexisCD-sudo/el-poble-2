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
    text: 'El rector m’ha tornat a demanar que no faci sonar les tres campanes seguides. Diu que, si cal avisar el poble, n’hi ha prou amb tocar la més gran. No m’ha volgut explicar per què. Ahir, poc després de mitjanit, vaig sentir tres repics que venien del campanar. Jo era a casa i la clau la duia a la butxaca. M’hi he acostat i he trobat la porta tancada, tal com l’havia deixada. Potser ha estat el vent.',
    support: { type: 'new', id: 'DOC-STAND-BELFRY', style: 'wallTable', box: { xMin: -3.0, xMax: -2.7, zMin: -10.15, zMax: -9.75 }, top: 0.84 },
    place: { x: -2.86, y: 0.84, z: -9.95, rotY: Math.PI / 2 + 0.12 }, interact: { x: -2.85, z: -9.95, range: 1.7, facing: 0.3 },
  },
  {
    id: 'doc-mare', kind: 'letter', title: 'Carta d’una mare', date: '3 de novembre de 1912',
    source: 'Casa A, sobre la taula',
    prompt: 'E - llegir la carta', closeDistance: 2.8,
    text: 'Fill meu,\n\nSi demà encara no has tornat, no sortiré a buscar-te de nit. Tancaré portes i finestres quan toquin les nou, com fan gairebé tots els veïns. D’ençà que en Miquel va desaparèixer, ningú no vol parlar del que va passar prop de l’església. Alguns diuen que ha marxat; d’altres, que el van veure entrar al cementiri. Jo només sé que la seva habitació continua tal com la va deixar.\n\nNo sé si tornaràs. Si ho fas, vine de dia. Cada dia que passa estic més convençuda que les campanes estan maleïdes. No t’aturis mai, fill.\n\nUna abraçada,\nMare',
    support: { type: 'furniture', id: 'A-TAB' },
    place: { x: -9.6, y: 0.8, z: -3.95, rotY: 0.3 }, interact: { x: -9.6, z: -3.95, range: 1.7, facing: 0.35 },
  },
  {
    id: 'doc-rector', kind: 'note', title: 'Nota reservada del rector', date: '27 de desembre de 1913',
    source: 'Església, sobre l’altar',
    prompt: 'E - llegir la nota', closeDistance: 2.8,
    text: 'He tornat a revisar les anotacions que em va deixar el meu predecessor. L’ordre de les tres campanes no és cap costum religiós, tal com sempre he explicat als feligresos. És una instrucció que s’ha transmès entre rectors i campaners, i que ningú no hauria d’haver oblidat.\n\nLa nit que van desaparèixer els germans Roca, algú va tocar les campanes seguint l’ordre equivocat. No sé si això hi té cap relació. El que sí que sé és que l’endemà la porta de la cripta era oberta i que l’alcalde em va demanar que no en parlés mai més.\n\nNo puc continuar protegint el silenci dels altres si això posa en perill els que encara viuen aquí.',
    support: { type: 'furniture', id: 'ALT' },
    place: { x: -0.32, y: 1.014, z: -18.72, rotY: -0.18 }, interact: { x: -0.32, z: -18.72, range: 1.8, facing: 0.35 },
  },
  {
    id: 'doc-registre', kind: 'register', title: 'Registre d’enterraments i incidències', date: 'Anotacions entre 1916 i 1922',
    source: 'Caseta del cementiri, taula de treball',
    prompt: 'E - llegir el registre', closeDistance: 2.8,
    entries: ['04/02/1916', '17/10/1918', '09/06/1920', '21/11/1922'],
    marginLabel: 'Al marge, amb una lletra diferent:',
    margin: 'No s’han de fer més anotacions sobre aquests casos. Parlat amb el rector. A partir d’ara, qualsevol consulta s’ha d’adreçar a l’alcalde.',
    support: { type: 'new', id: 'DOC-STAND-SHED', style: 'workTable', box: { xMin: 25.95, xMax: 26.7, zMin: -30.5, zMax: -30.2 }, top: 0.9 },
    place: { x: 26.32, y: 0.9, z: -30.35, rotY: 0.05 }, interact: { x: 26.3, z: -30.3, range: 1.7, facing: 0.3 },
  },
  {
    id: 'doc-inscripcio', kind: 'copy', title: 'Còpia d’una inscripció de la cripta', date: 'Còpia feta el 1921 d’una inscripció anterior',
    source: 'Mausoleu, vora la porta',
    prompt: 'E - llegir la còpia', closeDistance: 2.8,
    text: 'Tres sons indiquen el camí. No els feu parlar fora del seu ordre. La primera obre el record; la segona desperta allò que dorm; la tercera torna a tancar el pas. Qui no respecti la seqüència haurà d’assumir el que vingui després.',
    support: { type: 'new', id: 'DOC-STAND-MAU', style: 'stoneLedge', box: { xMin: 13.15, xMax: 13.75, zMin: -29.9, zMax: -29.62 }, top: 0.9 },
    place: { x: 13.45, y: 0.9, z: -29.76, rotY: 0.12 }, interact: { x: 13.45, z: -29.76, range: 1.7, facing: 0.4 },
  },
  {
    id: 'doc-alcalde', kind: 'mayor', title: 'Última carta de l’alcalde', date: '30 de gener de 1924',
    source: 'Casa B, sobre la taula del balcó',
    prompt: 'E - llegir la carta', closeDistance: 2.8,
    text: 'Demà marxaran les darreres famílies. He signat els papers que tanquen l’escola i l’ajuntament, i he demanat que ningú no torni a viure aquí. No és només per la manca de feina ni perquè el camí s’hagi fet impracticable. Tots sabem què va passar aquella nit, encara que cadascú n’expliqui una versió diferent.\n\nEl rector vol que les campanes quedin en silenci. Jo crec que no n’hi ha prou amb això. La porta de la cripta ha de continuar tancada i ningú no ha de buscar la clau. Si algú arriba al poble d’aquí a molts anys, espero que entengui que no tot el que està amagat necessita ser descobert.\n\nHe deixat aquesta carta perquè no vull que consti que vam marxar sense motiu. Però tampoc no puc escriure tota la veritat.',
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
