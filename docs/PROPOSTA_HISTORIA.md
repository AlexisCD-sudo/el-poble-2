# PROPOSTA D'HISTÒRIA v2 — per revisar (NO implementada al joc)

Premissa: et despertes en un poble abandonat, una nit de lluna plena, sense saber què ha passat. Has de sortir, però no hi ha sortida. Pels papers del poble t'assabentes que hi passaven coses estranyes (desaparicions, morts inesperades), que el poble va quedar tancat i ningú podia entrar ni sortir, i que la mateixa gent hi va posar moltes claus i portes secretes perquè ningú pogués fugir. No et queda més remei que sortir a l'exterior.

Regla: cada text fa 3–6 línies, frases curtes, un sol fet i un neguit final. Cap text no explica el "perquè" últim: només el que passa.

Entre claudàtors, [PISTA] = dada que el puzle necessita i que es manté.

## 1. Quadern del campanar (doc-campaner)
> Tres campanes. Cada nit sona una de diferent.
> Primer la petita, la que sembla un plor.
> Després la mitjana. Per últim la gran.
> Si sonen en un altre ordre, algú no torna a casa.

[PISTA: ordre petita → mitjana → gran]

## 2. Carta d'una mare (doc-mare)
> Fill meu: ahir van tancar el camí. Ningú no entra, ningú no surt.
> La Marta ja no és al llit. No va marxar: no hi ha on anar.
> Tanca la porta quan es faci fosc, i no responguis si et criden pel nom.

## 3. Nota del rector (doc-rector)
> Han desaparegut set persones en dos anys. Ningú no en parla.
> El poble té por i ha decidit tancar-se. Jo he guardat la clau de la cripta
> allà on ningú no mira: sota el que sempre ha estat ple d'aigua.

[PISTA: la clau de la cripta és al pou / galleda]

## 4. Registre de defuncions (doc-registre)
> Quatre morts sense causa: 04/02/1916, 17/10/1918, 09/06/1920, 21/11/1922.
> Al marge, a llapis: «Totes, nit de lluna plena.»

[PISTA: les quatre dates, igual que ara]

## 5. Inscripció de la cripta (doc-inscripcio)
> Escolta abans de pujar:
> el primer so és el més fi, el segon és el que respira, el tercer és el que no s'oblida.

[PISTA: mateixa ordre de campanes, dit amb altres paraules]

## 6. Última carta de l'alcalde (doc-alcalde)
> Hem posat panys a totes les portes i n'hem amagat les claus.
> Hem fet passadissos que només coneixem nosaltres, perquè ningú no pugui fugir.
> Que Déu em perdoni: ens hem tancat dins amb allò que volíem deixar fora.
> Qui ho llegeixi: no hi ha sortida pel carrer. Busca per sota.

[PISTA: portes secretes, sortida per sota → clavegueres → jardí]

## 7. Jardí i bosc (textos de gardenData)
**Nota del jardiner (galleda / pou):**
> La clau és al fons del pou. Cal la galleda, però la corda s'ha podrit. Busca-la a la caseta.

**Diari del jardiner:**
> Avui he vist una llum al bosc. Algú hi va i no torna.
> Si vols sortir, hi ha una porta que només s'obre des de dins de la caseta.

**Text final (foc del bosc) — END_TEXT:**
> Has sortit. El foc encara crema.
> El poble es queda enrere amb tot el que va passar.
> Però algú t'ha estat mirant des de les finestres.

## Resum de canvis respecte a la versió actual
- Textos molt més curts i directes; fora els detalls rebuscats.
- Tema comú a tots: coses estranyes (desaparicions i morts), poble tancat, claus i portes secretes per impedir la fuga.
- Totes les pistes de puzle es conserven (campanes, dates, clau del pou, porta secreta).

## Per aplicar-ho (quan ho aprovis)
Els textos viuen a `narrativeDocs.js` (fitxer protegit). Es poden substituir sense tocar-lo via `src/world/narrativeOverrides.js` i `gardenData.js`. Cal que m'ho demanis explícitament, i després re-executaré els tests.
