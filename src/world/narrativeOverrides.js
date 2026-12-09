// Fase R3: canvis de lloc de documents narratius SENSE tocar narrativeDocs.js (protegit). Només es corregeixen `support`, `place` i `interact`.
// La nota del rector deixa l'altar (davant la porta de les dues claus) i passa a un banc de la mateixa església.
export const NARRATIVE_OVERRIDES = {
  'doc-rector': {
    support: { type: 'furniture', id: 'PEW-W3' },
    place: { x: -2.3, y: 0.465, z: -15.29, rotY: 0.3 },
    interact: { x: -1.9, z: -15.29, range: 1.8, facing: 0.35 },
  },
};
export const withNarrativeOverrides = (docs) => docs.map((d) => (NARRATIVE_OVERRIDES[d.id] ? { ...d, ...NARRATIVE_OVERRIDES[d.id] } : d));
