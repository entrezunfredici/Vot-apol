// Données FICTIVES, communes aux deux maquettes. Aucun scrutin ni groupe réel.
const SCRUTINS = [
  { n: 1248, date: '24 novembre 2026', nature: 'Texte entier', resultat: 'Adopté',
    titre: 'Ensemble du projet de loi relatif aux transports du quotidien (première lecture)' },
  { n: 1247, date: '24 novembre 2026', nature: 'Amendement', resultat: 'Rejeté',
    titre: 'Amendement n° 112 à l’article 4 du projet de loi relatif aux transports du quotidien' },
  { n: 1246, date: '23 novembre 2026', nature: 'Article', resultat: 'Adopté',
    titre: 'Article 3 de la proposition de loi sur l’accès aux soins en zone rurale' },
  { n: 1245, date: '19 novembre 2026', nature: 'Motion de rejet', resultat: 'Rejeté',
    titre: 'Motion de rejet préalable de la proposition de loi sur le logement étudiant' },
];

// [nom, membres, pour, contre, abstentions, non-votants]
const GROUPES = [
  ['Groupe A', 150, 128, 4, 6, 2],
  ['Groupe B', 120, 3, 101, 2, 0],
  ['Groupe C', 90, 71, 5, 8, 1],
  ['Groupe D', 70, 2, 52, 9, 0],
  ['Groupe E', 60, 38, 10, 4, 0],
  ['Groupe F', 47, 12, 14, 6, 1],
  ['Groupe G', 40, 1, 31, 3, 0],
].map(([nom, membres, pour, contre, abst, nv]) => ({
  nom, membres, pour, contre, abst, nv,
  exprimes: pour + contre + abst,
  sans: membres - pour - contre - abst - nv,
}));

const TOTAL = GROUPES.reduce((t, g) => {
  for (const k of ['membres', 'pour', 'contre', 'abst', 'nv', 'exprimes', 'sans']) t[k] = (t[k] || 0) + g[k];
  return t;
}, {});

function position(g) {
  const v = [['pour', g.pour], ['contre', g.contre], ['abst', g.abst]].sort((a, b) => b[1] - a[1]);
  return v[0][1] === v[1][1] ? null : v[0][0];
}

const NOMS = { pour: 'Pour', contre: 'Contre', abst: 'Abstention' };
const TRACES = {
  pour: '<path d="M20 6 9 17l-5-5"/>',
  contre: '<path d="M18 6 6 18M6 6l12 12"/>',
  abst: '<path d="M5 12h14"/>',
};
const icone = (k) =>
  `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACES[k]}</svg>`;

function barre(g) {
  const texte = `Pour ${g.pour}, contre ${g.contre}, abstentions ${g.abst}, sur ${g.exprimes} suffrages exprimés`;
  return `<div class="barre" role="img" aria-label="${texte}">${['pour', 'contre', 'abst']
    .map((k) => `<span class="${k}" style="width:${(g[k] / g.exprimes) * 100}%"></span>`)
    .join('')}</div>`;
}

// Deux vues dans la même page : #accueil et #scrutin.
function naviguer() {
  const vue = location.hash === '#scrutin' ? 'scrutin' : 'accueil';
  document.querySelectorAll('[data-vue]').forEach((s) => (s.hidden = s.dataset.vue !== vue));
  window.scrollTo(0, 0);
}
addEventListener('hashchange', naviguer);
