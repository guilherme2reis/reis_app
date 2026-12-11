const VERSAO = '2.7.0';
const CACHE = `sollers-code-${VERSAO}`;

const ARQUIVOS = [
  './',
  './index.html',
  `./style.css?v=${VERSAO}`,
  `./app.js?v=${VERSAO}`,
  `./livros.js?v=${VERSAO}`,
  `./livros/decifrar.js?v=${VERSAO}`,
  `./livros/corporal.js?v=${VERSAO}`,
  `./livros/sinais.js?v=${VERSAO}`,
  `./livros/games.js?v=${VERSAO}`,
  `./livros/mentira.js?v=${VERSAO}`,
  `./livros/fbi.js?v=${VERSAO}`,
  `./livros/amigos.js?v=${VERSAO}`,
  `./livros/etica.js?v=${VERSAO}`,
  `./livros/antiotario.js?v=${VERSAO}`,
  `./livros/guerra.js?v=${VERSAO}`,
  `./livros/habitos.js?v=${VERSAO}`,
  `./livros/sutil.js?v=${VERSAO}`,
  `./livros/macetes.js?v=${VERSAO}`,
  `./livros/tao.js?v=${VERSAO}`,
  `./livros/interesses.js?v=${VERSAO}`,
  `./livros/vendas.js?v=${VERSAO}`,
  './icon-192.png',
  './manifest.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ARQUIVOS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((chaves) => Promise.all(
        chaves.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

/**
 * Rede primeiro, cache como reserva.
 *
 * A estratégia inversa (cache primeiro) era mais rápida, mas fazia o app continuar
 * exibindo a versão antiga mesmo depois de uma atualização publicada — o celular
 * respondia do cache antes de olhar a rede. Agora, havendo internet, sempre chega
 * a versão mais nova; sem internet, o cache assume e o app continua funcionando.
 */
self.addEventListener('fetch', (event) => {
  const requisicao = event.request;

  if (requisicao.method !== 'GET') return;

  event.respondWith(
    fetch(requisicao)
      .then((resposta) => {
        if (resposta && resposta.ok) {
          const copia = resposta.clone();
          caches.open(CACHE)
            .then((cache) => cache.put(requisicao, copia))
            .catch(() => {});
        }
        return resposta;
      })
      .catch(() => caches.match(requisicao).then((cached) => {
        if (cached) return cached;
        // navegação offline em uma URL não cacheada (ex: com ?parametro) cai na tela principal
        if (requisicao.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      }))
  );
});
