// Pré-rendu : ouvre les pages du site construit dans Chrome et enregistre le HTML obtenu, pour que
// leur contenu soit lisible sans JavaScript (moteurs de recherche, assistants).
//
// Usage : node scripts/prerendre.mjs dist        (après le build et la copie des données)
//         CHROME_PATH=… pour désigner un autre navigateur
// Aucune dépendance : Node ≥ 22 (WebSocket) et un Chrome installé. Les fiches de scrutin ne sont
// pas pré-rendues (limite de fichiers de Cloudflare) : elles gardent app.html (voir _redirects).
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'

export const PAGES_FIXES = [
  '/',
  '/scrutins',
  '/groupes',
  '/textes',
  '/comparateur',
  '/statistiques',
  '/methodologie',
  '/qualite',
  '/accessibilite',
]
// La liste des scrutins a une adresse de référence par page : pas de canonical figé dans son HTML.
const SANS_CANONICAL = new Set(['/scrutins'])
const ONGLETS = 4
const DELAI_PAGE_MS = 30_000
const RACINE = '<div id="app"></div>'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
}

const attendre = (ms) => new Promise((r) => setTimeout(r, ms))

function echapper(texte) {
  return texte.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

/** Insère le contenu rendu et les balises de la page dans le document vide produit par le build. */
export function composer(coquille, { titre, description, canonical, contenu }) {
  const reperes = [RACINE, '</head>', '<title>', '<meta name="description"']
  const absent = reperes.find((r) => !coquille.includes(r))
  if (absent) throw new Error(`document de base inattendu : « ${absent} » absent`)
  const liens = canonical
    ? `  <link rel="canonical" href="${echapper(canonical)}" />\n    <meta property="og:url" content="${echapper(canonical)}" />\n`
    : ''
  const balises =
    `  <meta property="og:title" content="${echapper(titre)}" />\n` +
    `    <meta property="og:description" content="${echapper(description)}" />\n`
  // Remplacements par fonction : un « $ » dans un intitulé ne doit pas être interprété.
  return coquille
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${echapper(titre)}</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${echapper(description)}" />`)
    .replace('</head>', () => `${balises}  ${liens}</head>`)
    .replace(RACINE, () => `<div id="prerendu">${contenu}</div>\n    <div id="app" hidden></div>`)
}

/** Pages à pré-rendre d'après les données publiées : pages fixes, groupes, textes. */
export async function chemins(dist) {
  const lire = async (nom) => JSON.parse(await readFile(join(dist, 'data', 'v1', nom), 'utf8'))
  const groupes = (await lire('groupes.json')).groupes.map((g) => `/groupes/${g.id}`)
  // `textes.json` est absent des publications antérieures aux textes.
  const textes = existsSync(join(dist, 'data', 'v1', 'textes.json'))
    ? (await lire('textes.json')).textes.map((t) => `/textes/${t.id}`)
    : []
  const tous = [...PAGES_FIXES, ...groupes, ...textes]
  const suspect = tous.find((c) => !/^\/[\w/-]*$/.test(c))
  if (suspect) throw new Error(`adresse refusée : ${suspect}`)
  return tous
}

/** Fichier produit pour une adresse (`/methodologie` → `methodologie.html`). */
export function fichierDe(chemin) {
  return chemin === '/' ? 'index.html' : `${chemin.slice(1)}.html`
}

function servir(dist, coquille) {
  const serveur = createServer(async (requete, reponse) => {
    const chemin = decodeURIComponent(new URL(requete.url, 'http://local').pathname)
    const fichier = resolve(dist, `.${chemin}`)
    try {
      if (!fichier.startsWith(dist + sep) || !(await stat(fichier)).isFile() || extname(fichier) === '.html') {
        throw new Error('page')
      }
      reponse.writeHead(200, {
        'Content-Type': TYPES[extname(fichier)] ?? 'application/octet-stream',
        'Cache-Control': 'max-age=3600',
      })
      reponse.end(await readFile(fichier))
    } catch {
      // Toute adresse de page reçoit l'application vide ; un fichier manquant répond 404.
      if (extname(chemin)) reponse.writeHead(404).end()
      else reponse.writeHead(200, { 'Content-Type': TYPES['.html'] }).end(coquille)
    }
  })
  return new Promise((r) => serveur.listen(0, '127.0.0.1', () => r(serveur)))
}

function navigateur() {
  const candidats = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ]
  const trouve = candidats.find((c) => c && existsSync(c))
  if (!trouve) throw new Error('Chrome introuvable : renseigner CHROME_PATH')
  return trouve
}

/** Lance Chrome sans fenêtre et rend de quoi lui envoyer des commandes. */
async function ouvrirChrome(profil) {
  const processus = spawn(
    navigateur(),
    ['--headless=new', '--disable-gpu', '--remote-debugging-port=0', `--user-data-dir=${profil}`, 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  const adresse = await new Promise((accepter, refuser) => {
    let journal = ''
    const minuteur = setTimeout(() => refuser(new Error(`Chrome n’a pas démarré : ${journal}`)), 30_000)
    processus.stderr.on('data', (morceau) => {
      journal += morceau
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(journal)
      if (m) {
        clearTimeout(minuteur)
        accepter(m[1])
      }
    })
    processus.on('exit', (code) => refuser(new Error(`Chrome arrêté (${code}) : ${journal}`)))
  })
  const ws = new WebSocket(adresse)
  await new Promise((accepter, refuser) => {
    ws.onopen = accepter
    ws.onerror = () => refuser(new Error('connexion à Chrome impossible'))
  })
  let numero = 0
  const attente = new Map()
  ws.onmessage = (e) => {
    const message = JSON.parse(e.data)
    attente.get(message.id)?.(message)
    attente.delete(message.id)
  }
  const envoyer = (method, params = {}, sessionId) =>
    new Promise((accepter, refuser) => {
      attente.set(++numero, (m) => (m.error ? refuser(new Error(`${method} : ${m.error.message}`)) : accepter(m.result)))
      ws.send(JSON.stringify({ id: numero, method, params, sessionId }))
    })
  const fermer = async () => {
    const fini = new Promise((r) => processus.once('exit', r))
    await envoyer('Browser.close').catch(() => processus.kill())
    await fini
  }
  return { envoyer, fermer }
}

// Évalué dans la page : le contenu n'est retenu qu'une fois toutes les données affichées.
const ETAT = `(() => {
  const app = document.getElementById('app')
  const pret = !!app?.querySelector('main h1') && !app.querySelector('.skeleton') && !!app.querySelector('footer p.font-mono')
  if (!pret) return null
  const meta = (s, a) => document.querySelector(s)?.getAttribute(a) ?? null
  return {
    erreur: !!app.querySelector('main [role=alert]'),
    introuvable: meta('meta[name=robots]', 'content') === 'noindex',
    titre: document.title,
    description: meta('meta[name=description]', 'content'),
    canonical: meta('link[rel=canonical]', 'href'),
    contenu: app.innerHTML,
  }
})()`

async function rendre(chrome, session, origine, chemin) {
  await chrome.envoyer('Page.navigate', { url: origine + chemin }, session)
  const limite = Date.now() + DELAI_PAGE_MS
  let precedent = null
  while (Date.now() < limite) {
    await attendre(150)
    const { result } = await chrome.envoyer('Runtime.evaluate', { expression: ETAT, returnByValue: true }, session)
    const etat = result.value
    if (!etat) continue
    if (etat.erreur || etat.introuvable) throw new Error(`${chemin} : page en erreur ou introuvable`)
    // Deux lectures identiques : les compléments chargés après coup (noms des groupes) sont là.
    if (precedent === etat.contenu) return etat
    precedent = etat.contenu
    await attendre(250)
  }
  throw new Error(`${chemin} : contenu incomplet après ${DELAI_PAGE_MS / 1000} s`)
}

/** Pré-rend toutes les pages ; rien n'est écrit si l'une d'elles échoue. */
export async function prerendre(dossier) {
  const dist = resolve(dossier)
  // app.html (document vide) est produit par le build ; index.html sera remplacé par l'accueil rendu.
  const coquille = await readFile(join(dist, 'app.html'), 'utf8')
  const aRendre = await chemins(dist)
  const profil = await mkdtemp(join(tmpdir(), 'prerendu-'))
  const serveur = await servir(dist, coquille)
  const origine = `http://127.0.0.1:${serveur.address().port}`
  const pages = new Map()
  let chrome
  try {
    chrome = await ouvrirChrome(profil)
    const file = [...aRendre]
    const onglet = async () => {
      const { targetId } = await chrome.envoyer('Target.createTarget', { url: 'about:blank' })
      const { sessionId } = await chrome.envoyer('Target.attachToTarget', { targetId, flatten: true })
      await chrome.envoyer('Page.enable', {}, sessionId)
      for (let chemin = file.shift(); chemin; chemin = file.shift()) {
        const etat = await rendre(chrome, sessionId, origine, chemin)
        const canonical = SANS_CANONICAL.has(chemin) ? null : etat.canonical
        pages.set(chemin, composer(coquille, { ...etat, canonical }))
      }
    }
    await Promise.all(Array.from({ length: ONGLETS }, onglet))
  } finally {
    await chrome?.fermer()
    serveur.close()
    serveur.closeAllConnections()
    // Chrome peut tenir son profil un instant de plus : quelques essais.
    await rm(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
  for (const [chemin, html] of pages) {
    const fichier = join(dist, fichierDe(chemin))
    await mkdir(dirname(fichier), { recursive: true })
    await writeFile(fichier, html, 'utf8')
  }
  return pages.size
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dossier = process.argv[2]
  if (!dossier) {
    console.error('Usage : node prerendre.mjs <dossier du site construit>')
    process.exit(2)
  }
  const debut = Date.now()
  prerendre(dossier).then(
    (n) => console.log(`pré-rendu : ${n} pages en ${Math.round((Date.now() - debut) / 1000)} s`),
    (e) => {
      console.error(`Pré-rendu échoué : ${e.message}`)
      process.exit(1)
    },
  )
}
