/* SOLLERS CODE: estudo por livro. Tudo fica salvo neste aparelho (localStorage). */
'use strict';

const VERSAO = '2.7.0';
const CHAVE_DADOS = 'sollers-code-dados-v2';
const CHAVE_DADOS_ANTIGA = 'sollers-code-dados';
const CHAVE_PIN = 'sollers-code-pin';
const CHAVE_LIVRO = 'sollers-code-livro';
const TAM_PIN = 4;
const TRAVA_APOS_MS = 2 * 60 * 1000;      // trava de novo depois de 2 min fora do app
const INTERVALOS = [3, 10, 30];           // dias até cada revisão

/* ================= DADOS ================= */
function dadosVazios() { return { versao: 2, licoes: {}, registros: [], favoritas: [] }; }

function carregar() {
  try {
    localStorage.removeItem(CHAVE_DADOS_ANTIGA);        // progresso da versão 1 (trilhas) não vale mais
    localStorage.removeItem('sollers-code-trilha');
    const d = JSON.parse(localStorage.getItem(CHAVE_DADOS));
    if (d && d.licoes && Array.isArray(d.registros)) return { ...d, favoritas: Array.isArray(d.favoritas) ? d.favoritas : [] };
  } catch (e) { /* segue com vazio */ }
  return dadosVazios();
}
let dados = carregar();

function salvar() {
  try { localStorage.setItem(CHAVE_DADOS, JSON.stringify(dados)); }
  catch (e) { aviso('Não consegui salvar neste aparelho'); }
}

/* ================= DATAS ================= */
function hojeISO() { return isoLocal(new Date()); }
function isoLocal(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function somaDias(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoLocal(d); }
function dataBR(iso) { const [a, m, d] = iso.slice(0, 10).split('-'); return `${d}/${m}/${a}`; }
function diasAte(iso) {
  return Math.round((new Date(iso + 'T12:00:00') - new Date(hojeISO() + 'T12:00:00')) / 86400000);
}

/* ================= UTIL ================= */
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const livroDe = (id) => LIVROS.find((b) => b.id === id);
const licaoDe = (id) => LICOES.find((l) => l.id === id);
const licoesDoLivro = (livroId) => LICOES.filter((l) => l.livro === livroId);
const parteDe = (l) => livroDe(l.livro).partes.find((p) => p.id === l.parte);
const estado = (id) => dados.licoes[id];
const feita = (id) => !!(estado(id) && estado(id).feita);
const favorita = (id) => dados.favoritas.includes(id);

function progresso(livroId) {
  const ls = licoesDoLivro(livroId);
  const f = ls.filter((l) => feita(l.id)).length;
  return { feitas: f, total: ls.length, pct: ls.length ? Math.round((100 * f) / ls.length) : 0 };
}

function barra(p, grande) {
  return `<div class="barra ${grande ? 'grande' : ''}"><i style="width:${p.pct}%"></i></div>
    <div class="prog-txt">${p.feitas} de ${p.total} lições · ${p.pct}%</div>`;
}

function chipsTemas(temas) {
  return `<div class="temas">${temas.map((t) => `<span class="tema t-${t}">${esc(TEMAS[t])}</span>`).join('')}</div>`;
}

function aviso(txt) {
  const el = $('#aviso'); el.textContent = txt; el.classList.remove('oculto');
  clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.add('oculto'), 2400);
}

function confirmar(texto, rotuloSim = 'Confirmar') {
  return new Promise((ok) => {
    $('#dialogo-texto').textContent = texto;
    $('#dialogo-sim').textContent = rotuloSim;
    $('#dialogo').classList.remove('oculto');
    const fim = (v) => { $('#dialogo').classList.add('oculto'); $('#dialogo-sim').onclick = $('#dialogo-nao').onclick = null; ok(v); };
    $('#dialogo-sim').onclick = () => fim(true);
    $('#dialogo-nao').onclick = () => fim(false);
  });
}

/* livro que está sendo estudado (o último aberto) */
function livroAtual() {
  let id = null;
  try { id = localStorage.getItem(CHAVE_LIVRO); } catch (e) { /* ok */ }
  return livroDe(id) || LIVROS[0];
}
function definirLivro(id) { try { localStorage.setItem(CHAVE_LIVRO, id); } catch (e) { /* ok */ } }

function revisoesPendentes() {
  const hoje = hojeISO();
  return LICOES.filter((l) => { const e = estado(l.id); return e && e.prox && e.prox <= hoje; });
}

function sequenciaDias() {
  const dias = new Set(dados.registros.map((r) => r.data.slice(0, 10)));
  Object.values(dados.licoes).forEach((e) => { if (e.feita) dias.add(e.feita); });
  let n = 0; let d = hojeISO();
  if (!dias.has(d)) d = somaDias(d, -1);       // ainda dá tempo de estudar hoje
  while (dias.has(d)) { n++; d = somaDias(d, -1); }
  return n;
}

/* ================= PIN ================= */
async function hashPin(pin, salt) {
  const txt = salt + ':' + pin;
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(txt));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0; for (const c of txt) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; // reserva (sem https)
}
function pinSalvo() { try { return JSON.parse(localStorage.getItem(CHAVE_PIN)); } catch (e) { return null; } }

const trava = { modo: 'entrar', digitado: '', primeiro: '' };

function montarTeclado() {
  const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'];
  $('#teclado').innerHTML = teclas.map((t) => t === ''
    ? '<button class="tec-vazio" type="button" tabindex="-1"></button>'
    : `<button type="button" data-t="${t}" class="${t === '⌫' ? 'tec-acao' : ''}" aria-label="${t === '⌫' ? 'Apagar' : t}">${t}</button>`).join('');
  $('#teclado').onclick = (ev) => { const b = ev.target.closest('button[data-t]'); if (b) tecla(b.dataset.t); };
}

function desenharPontos() {
  $('#pin-pontos').innerHTML = Array.from({ length: TAM_PIN }, (_, i) => `<i class="${i < trava.digitado.length ? 'on' : ''}"></i>`).join('');
}

function msgTrava(t, erro) { const m = $('#trava-msg'); m.textContent = t; m.classList.toggle('erro', !!erro); }

function abrirTrava(modo) {
  trava.modo = modo || (pinSalvo() ? 'entrar' : 'criar');
  trava.digitado = ''; trava.primeiro = '';
  msgTrava(trava.modo === 'entrar' ? 'Digite seu PIN' : 'Crie um PIN de 4 dígitos');
  $('#btn-esqueci').classList.toggle('oculto', trava.modo === 'criar');
  $('#btn-esqueci').textContent = trava.modo === 'trocar' ? 'Cancelar' : 'Esqueci o PIN';
  desenharPontos();
  $('#trava').classList.remove('oculto');
  $('#app').classList.add('oculto');
}

function fecharTrava() {
  $('#trava').classList.add('oculto');
  $('#app').classList.remove('oculto');
  render();
}

async function tecla(t) {
  if (t === '⌫') { trava.digitado = trava.digitado.slice(0, -1); desenharPontos(); return; }
  if (trava.digitado.length >= TAM_PIN) return;
  trava.digitado += t; desenharPontos();
  if (trava.digitado.length < TAM_PIN) return;

  const pin = trava.digitado;
  trava.digitado = '';                       // libera já o próximo dígito (digitação rápida)
  await new Promise((r) => setTimeout(r, 120));
  desenharPontos();

  if (trava.modo === 'entrar') {
    const s = pinSalvo();
    if (s && (await hashPin(pin, s.salt)) === s.hash) fecharTrava();
    else msgTrava('PIN errado, tente de novo', true);
    return;
  }
  if (!trava.primeiro) { trava.primeiro = pin; msgTrava('Digite o PIN de novo pra confirmar'); return; }
  if (pin !== trava.primeiro) { trava.primeiro = ''; msgTrava('Os PINs não bateram. Crie de novo.', true); return; }
  const salt = Math.random().toString(36).slice(2) + Date.now().toString(36);
  localStorage.setItem(CHAVE_PIN, JSON.stringify({ salt, hash: await hashPin(pin, salt) }));
  aviso(trava.modo === 'trocar' ? 'PIN alterado' : 'PIN criado');
  fecharTrava();
}

document.addEventListener('keydown', (ev) => {
  if ($('#trava').classList.contains('oculto')) return;
  if (/^[0-9]$/.test(ev.key)) tecla(ev.key);
  else if (ev.key === 'Backspace') tecla('⌫');
});

$('#btn-esqueci').onclick = async () => {
  if (trava.modo === 'trocar') { fecharTrava(); return; }
  const ok = await confirmar('Pra criar um PIN novo, todo o progresso e os registros deste aparelho serão apagados. Se você tem um backup, dá pra importar depois. Continuar?', 'Apagar e criar PIN');
  if (!ok) return;
  localStorage.removeItem(CHAVE_PIN); localStorage.removeItem(CHAVE_DADOS);
  dados = dadosVazios(); abrirTrava('criar');
};

let saiuEm = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saiuEm = Date.now();
  else if (saiuEm && Date.now() - saiuEm > TRAVA_APOS_MS && pinSalvo()) abrirTrava('entrar');
});

/* ================= NAVEGAÇÃO ================= */
function ir(rota) { if (location.hash === '#' + rota) render(); else location.hash = rota; }
window.addEventListener('hashchange', () => { if ($('#trava').classList.contains('oculto')) render(); });

$('#nav').onclick = (ev) => { const b = ev.target.closest('.nav-btn'); if (b) ir(b.dataset.view); };

function rotaAtual() { return location.hash.slice(1) || 'inicio'; }

function render() {
  const rota = rotaAtual();
  const base = rota.startsWith('livro-') || rota.startsWith('licao-') ? 'inicio'
    : rota.startsWith('ficha-') ? 'fichas' : rota;
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('ativo', b.dataset.view === base));
  const n = revisoesPendentes().length;
  $('#badge-rev').textContent = n; $('#badge-rev').classList.toggle('oculto', !n);

  const c = $('#conteudo');
  if (rota.startsWith('livro-')) c.innerHTML = telaLivro(rota.slice(6));
  else if (rota.startsWith('licao-')) c.innerHTML = telaLicao(rota.slice(6));
  else if (rota.startsWith('ficha-')) c.innerHTML = telaFicha(rota.slice(6));
  else if (rota === 'revisar') c.innerHTML = telaRevisar();
  else if (rota === 'diario') c.innerHTML = telaDiario();
  else if (rota === 'fichas') c.innerHTML = telaFichas();
  else if (rota === 'salvas') c.innerHTML = telaSalvas();
  else if (rota === 'dados') c.innerHTML = telaDados();
  else c.innerHTML = telaInicio();
  ligarEventos(rota);
  window.scrollTo(0, 0);
}

/* ================= TELAS ================= */
function telaInicio() {
  const b = livroAtual();
  const p = progresso(b.id);
  const prox = licoesDoLivro(b.id).find((l) => !feita(l.id));
  const rev = revisoesPendentes();
  const seq = sequenciaDias();

  let h = `<h1>Olá, Guilherme</h1>
    <p class="sub">${seq ? `Sequência: ${seq} ${seq === 1 ? 'dia' : 'dias seguidos'} estudando.` : 'Uma lição por dia. Leia, pratique e registre.'}</p>`;

  if (rev.length) {
    h += `<button class="card btn-largo destaque alerta" data-ir="revisar" type="button">
      <span class="rotulo">Revisão</span><h3>${rev.length} ${rev.length === 1 ? 'lição pra revisar hoje' : 'lições pra revisar hoje'}</h3>
      <span class="fonte">Revisar fixa o que você praticou.</span></button>`;
  }

  h += `<div class="card livro-atual">
      <span class="rotulo">Estudando agora</span>
      <h2 class="titulo-livro">${esc(b.titulo)}</h2>
      <p class="fonte">${esc(b.autor)}</p>
      ${barra(p, true)}
    </div>`;

  if (prox) {
    h += `<button class="card btn-largo destaque" data-ir="licao-${prox.id}" type="button">
      <span class="rotulo">Próxima lição · ${esc(parteDe(prox).nome)}</span><h3>${esc(prox.titulo)}</h3>
      <span class="fonte">${esc(prox.pratica)}</span></button>`;
  } else {
    h += `<div class="card"><b>Você concluiu todas as lições de ${esc(b.titulo)}.</b><p class="fonte">Continue nas revisões e use a ficha do livro para consultar.</p></div>`;
  }
  h += `<button class="btn btn-sec btn-largo" data-ir="livro-${b.id}" type="button">Ver todas as lições do livro</button>`;

  h += `<h2>Estante</h2><div class="estante">`;
  LIVROS.forEach((l) => {
    const pl = progresso(l.id);
    h += `<button class="livro ${l.id === b.id ? 'atual' : ''}" data-ir="livro-${l.id}" type="button">
      <b>${esc(l.titulo)}</b><small>${esc(l.autor)}</small>${barra(pl)}</button>`;
  });
  return h + `</div><p class="fonte" style="margin-top:14px">Os próximos livros entram aqui na estante, cada um com sua barra de progresso.</p>`;
}

function telaLivro(id) {
  const b = livroDe(id); if (!b) return telaInicio();
  definirLivro(id);
  const p = progresso(id);
  let h = `<button class="voltar" data-ir="inicio" type="button">‹ Início</button>
    <h1>${esc(b.titulo)}</h1><p class="fonte">${esc(b.autor)}</p>
    <p class="sub">${esc(b.resumo)}</p>
    ${barra(p, true)}
    <div class="acoes"><button class="btn btn-sec" data-ir="ficha-${b.id}" type="button">☰ Ficha do livro</button></div>`;
  let n = 0;
  b.partes.forEach((parte) => {
    const ls = licoesDoLivro(id).filter((l) => l.parte === parte.id);
    if (!ls.length) return;
    const f = ls.filter((l) => feita(l.id)).length;
    h += `<h2 class="parte">${esc(parte.nome)} <small>${f}/${ls.length}</small></h2><ul class="lista-licoes">`;
    ls.forEach((l) => {
      n++;
      const e = estado(l.id);
      const meta = e && e.feita ? `Feita em ${dataBR(e.feita)}${e.prox ? ` · revisão ${quando(e.prox)}` : ' · revisões completas'}` : 'Nova';
      h += `<li><button data-ir="licao-${l.id}" type="button"><span class="st ${e && e.feita ? 'feita' : ''}">${e && e.feita ? '✓' : n}</span>
        <span><b>${favorita(l.id) ? '<span class="estrela">★</span> ' : ''}${esc(l.titulo)}</b><br><span class="meta">${meta}</span></span></button></li>`;
    });
    h += '</ul>';
  });
  return h;
}

function quando(iso) {
  const d = diasAte(iso);
  if (d <= 0) return 'hoje';
  if (d === 1) return 'amanhã';
  return `em ${d} dias`;
}

function bloco(rotulo, texto, classe) {
  return texto ? `<div class="bloco ${classe || ''}"><div class="rotulo">${rotulo}</div><p>${esc(texto)}</p></div>` : '';
}

function telaLicao(id) {
  const l = licaoDe(id); if (!l) return telaInicio();
  const b = livroDe(l.livro); definirLivro(b.id);
  const e = estado(id);
  const lista = licoesDoLivro(b.id); const idx = lista.indexOf(l);
  const emRevisao = e && e.prox && e.prox <= hojeISO();
  const regs = dados.registros.filter((r) => r.licao === id).sort((x, y) => y.data.localeCompare(x.data));

  let status = '';
  if (e && e.feita) status = `<p class="fonte">Feita em ${dataBR(e.feita)}. ${e.prox ? (emRevisao ? '<b>Revisão de hoje.</b>' : `Próxima revisão ${quando(e.prox)}.`) : 'Revisões completas.'}</p>`;

  let botoes;
  if (!e || !e.feita) botoes = `<button class="btn" id="btn-concluir" type="button">✓ Concluir lição</button>`;
  else if (emRevisao) botoes = `<button class="btn" id="btn-revisei" type="button">↻ Revisei</button>`;
  else botoes = `<button class="btn btn-sec" id="btn-registrar" type="button">✎ Salvar registro</button>`;

  return `<button class="voltar" data-ir="livro-${b.id}" type="button">‹ ${esc(b.titulo)}</button>
    <span class="tag">${esc(parteDe(l).nome)} · ${idx + 1} de ${lista.length}</span>
    <h1>${esc(l.titulo)}</h1>
    ${chipsTemas(l.temas)}
    <button class="btn-fav ${favorita(id) ? 'ativo' : ''}" id="btn-fav" type="button">${favorita(id) ? '★ Favorita' : '☆ Favoritar'}</button>
    ${status}
    ${bloco('A ideia', l.ideia)}
    ${bloco('No trabalho', l.trabalho, 'trabalho')}
    ${bloco('Na vida pessoal', l.pessoal, 'pessoal')}
    ${bloco('Como se proteger', l.protecao, 'protecao')}
    ${bloco('Cuidado', l.cuidado, 'cuidado')}
    ${bloco('Prática de hoje', l.pratica, 'pratica')}
    <div class="bloco"><div class="rotulo">Pergunta pro registro</div><p><b>${esc(l.pergunta)}</b></p></div>
    <textarea id="registro" placeholder="Escreva aqui o que você observou ou pensou. Pode ser uma linha."></textarea>
    <p class="lembrete">Não escreva nome, matrícula nem nada que identifique colega ou interno.</p>
    <div class="acoes">${botoes}</div>
    <div class="acoes">
      ${idx > 0 ? `<button class="btn btn-sec" data-ir="licao-${lista[idx - 1].id}" type="button">‹ Anterior</button>` : ''}
      ${idx < lista.length - 1 ? `<button class="btn btn-sec" data-ir="licao-${lista[idx + 1].id}" type="button">Próxima ›</button>` : ''}
    </div>
    ${regs.length ? `<div class="historico"><b>Seus registros desta lição</b>${regs.map((r) =>
      `<p><time>${dataBR(r.data)} · ${r.tipo === 'revisao' ? 'revisão' : 'registro'}</time>${esc(r.texto)}</p>`).join('')}</div>` : ''}`;
}

function telaRevisar() {
  const rev = revisoesPendentes();
  const futuras = LICOES.filter((l) => { const e = estado(l.id); return e && e.prox && e.prox > hojeISO(); })
    .sort((x, y) => estado(x.id).prox.localeCompare(estado(y.id).prox)).slice(0, 8);
  let h = `<h1>Revisar</h1><p class="sub">Cada lição volta em 3, 10 e 30 dias depois de feita. É o que faz a ideia virar hábito.</p>`;
  if (!rev.length) h += `<div class="vazio">Nada pra revisar hoje.</div>`;
  else h += '<ul class="lista-licoes">' + rev.map((l) => itemLista(l, 'Revisar hoje')).join('') + '</ul>';
  if (futuras.length) {
    h += '<h2>Próximas revisões</h2><ul class="lista-licoes">' +
      futuras.map((l) => itemLista(l, `Revisão ${quando(estado(l.id).prox)} · ${dataBR(estado(l.id).prox)}`)).join('') + '</ul>';
  }
  return h;
}

function itemLista(l, meta) {
  return `<li><button data-ir="licao-${l.id}" type="button"><span class="st feita">↻</span>
    <span><b>${esc(l.titulo)}</b><br><span class="meta">${esc(livroDe(l.livro).titulo)} · ${esc(meta)}</span></span></button></li>`;
}

let filtroDiario = 'todos';
let livroDiario = 'todos';
function telaDiario() {
  const regs = dados.registros
    .filter((r) => {
      const l = licaoDe(r.licao);
      return l && (livroDiario === 'todos' || l.livro === livroDiario) && (filtroDiario === 'todos' || l.temas.includes(filtroDiario));
    })
    .sort((x, y) => y.data.localeCompare(x.data));
  const botao = (v, rot) => `<button class="filtro ${filtroDiario === v ? 'ativo' : ''}" data-filtro="${v}" type="button">${esc(rot)}</button>`;
  let h = `<h1>Diário</h1><p class="sub">Tudo que você registrou, do mais novo pro mais antigo.</p>
    <select id="livro-diario" class="seletor" aria-label="Livro">
      <option value="todos">Todos os livros</option>
      ${LIVROS.map((b) => `<option value="${b.id}" ${livroDiario === b.id ? 'selected' : ''}>${esc(b.titulo)}</option>`).join('')}
    </select>
    <div class="filtros">${botao('todos', 'Todos os temas')}${Object.entries(TEMAS).map(([k, v]) => botao(k, v)).join('')}</div>`;
  if (!regs.length) return h + '<div class="vazio">Nenhum registro aqui ainda. Conclua uma lição e escreva o que observou.</div>';
  return h + regs.map((r) => {
    const l = licaoDe(r.licao);
    return `<div class="entrada"><div class="topo"><span>${esc(livroDe(l.livro).titulo)}</span>
      <span>${dataBR(r.data)}${r.tipo === 'revisao' ? ' · revisão' : ''}</span></div>
      <b>${esc(l.titulo)}</b><p>${esc(r.texto)}</p></div>`;
  }).join('');
}

let abaSalvas = 'favoritas';
function telaSalvas() {
  const aba = (v, rot, n) => `<button class="filtro ${abaSalvas === v ? 'ativo' : ''}" data-aba="${v}" type="button">${rot} (${n})</button>`;
  const favs = dados.favoritas.map(licaoDe).filter(Boolean);
  const feitas = LICOES.filter((l) => feita(l.id));
  let h = `<h1>Salvas</h1><p class="sub">Suas lições favoritas e tudo que você já concluiu.</p>
    <div class="filtros">${aba('favoritas', '★ Favoritas', favs.length)}${aba('concluidas', '✓ Concluídas', feitas.length)}</div>`;
  if (abaSalvas === 'favoritas') {
    if (!favs.length) return h + '<div class="vazio">Nenhuma favorita ainda. Dentro de uma lição, toque em ☆ Favoritar.</div>';
    return h + '<ul class="lista-licoes">' + favs.map((l) => `<li><button data-ir="licao-${l.id}" type="button"><span class="st fav">★</span>
      <span><b>${esc(l.titulo)}</b><br><span class="meta">${esc(livroDe(l.livro).titulo)}${feita(l.id) ? ' · concluída' : ''}</span></span></button></li>`).join('') + '</ul>';
  }
  if (!feitas.length) return h + '<div class="vazio">Nenhuma lição concluída ainda.</div>';
  LIVROS.forEach((b) => {
    const ls = feitas.filter((l) => l.livro === b.id);
    if (!ls.length) return;
    h += `<h2 class="parte">${esc(b.titulo)} <small>${ls.length}/${licoesDoLivro(b.id).length}</small></h2><ul class="lista-licoes">` +
      ls.map((l) => `<li><button data-ir="licao-${l.id}" type="button"><span class="st feita">✓</span>
      <span><b>${favorita(l.id) ? '<span class="estrela">★</span> ' : ''}${esc(l.titulo)}</b><br><span class="meta">Feita em ${dataBR(estado(l.id).feita)}</span></span></button></li>`).join('') + '</ul>';
  });
  return h;
}

function telaFichas() {
  if (LIVROS.length === 1) return telaFicha(LIVROS[0].id, true);
  let h = `<h1>Fichas</h1><p class="sub">O essencial de cada livro, pra consultar rápido.</p><div class="estante">`;
  LIVROS.forEach((b) => { h += `<button class="livro" data-ir="ficha-${b.id}" type="button"><b>${esc(b.titulo)}</b><small>${esc(b.autor)}</small></button>`; });
  return h + '</div>';
}

function telaFicha(id, sozinha) {
  const b = livroDe(id); if (!b) return telaFichas();
  let h = sozinha ? '' : `<button class="voltar" data-ir="livro-${b.id}" type="button">‹ ${esc(b.titulo)}</button>`;
  h += `<h1>Ficha: ${esc(b.titulo)}</h1><p class="sub">O essencial do livro, pra consultar rápido no dia a dia.</p>`;
  b.ficha.forEach((sec) => {
    h += `<div class="card"><h2 style="margin-top:0">${esc(sec.titulo)}</h2><ol class="passos">${
      sec.itens.map(([n, d]) => `<li><div><b>${esc(n)}</b>${d ? `<span>${esc(d)}</span>` : ''}</div></li>`).join('')}</ol></div>`;
  });
  return h;
}

function telaDados() {
  return `<h1>Dados</h1><p class="sub">Tudo fica salvo só neste aparelho. Faça backup de vez em quando.</p>
    <div class="card">
      ${LIVROS.map((b) => { const p = progresso(b.id); return `<div class="linha-dado"><span>${esc(b.titulo)}</span><b>${p.feitas} de ${p.total} · ${p.pct}%</b></div>`; }).join('')}
      <div class="linha-dado"><span>Registros escritos</span><b>${dados.registros.length}</b></div>
      <div class="linha-dado"><span>Sequência atual</span><b>${sequenciaDias()} ${sequenciaDias() === 1 ? "dia" : "dias"}</b></div>
    </div>
    <div class="card">
      <b>Backup</b>
      <p class="fonte">Exporte pra guardar ou pra levar seu progresso do celular pro computador (e vice-versa). Importar substitui os dados deste aparelho.</p>
      <div class="acoes"><button class="btn" id="btn-exportar" type="button">Exportar backup</button>
      <button class="btn btn-sec" id="btn-importar" type="button">Importar backup</button></div>
      <input type="file" id="arquivo" accept=".json,application/json">
    </div>
    <div class="card">
      <b>Segurança</b>
      <div class="acoes"><button class="btn btn-sec" id="btn-trocar-pin" type="button">Trocar PIN</button>
      <button class="btn btn-sec" id="btn-travar" type="button">Travar agora</button></div>
    </div>
    <div class="card">
      <b>Apagar tudo</b>
      <p class="fonte">Remove progresso e registros deste aparelho. O PIN continua.</p>
      <div class="acoes"><button class="btn btn-alerta" id="btn-apagar" type="button">Apagar dados</button></div>
    </div>
    <p class="fonte" style="text-align:center">SOLLERS CODE v${VERSAO}</p>`;
}

/* ================= AÇÕES ================= */
function ligarEventos(rota) {
  const c = $('#conteudo');
  c.onclick = (ev) => {
    const alvo = ev.target.closest('[data-ir]'); if (alvo) { ir(alvo.dataset.ir); return; }
    const fi = ev.target.closest('[data-filtro]'); if (fi) { filtroDiario = fi.dataset.filtro; render(); return; }
    const ab = ev.target.closest('[data-aba]'); if (ab) { abaSalvas = ab.dataset.aba; render(); }
  };

  if (rota.startsWith('licao-')) {
    const id = rota.slice(6);
    const txt = () => ($('#registro').value || '').trim();
    const b1 = $('#btn-concluir'), b2 = $('#btn-revisei'), b3 = $('#btn-registrar');
    $('#btn-fav').onclick = (ev) => {
      const i = dados.favoritas.indexOf(id);
      if (i >= 0) dados.favoritas.splice(i, 1); else dados.favoritas.push(id);
      salvar();
      const on = favorita(id);
      ev.currentTarget.classList.toggle('ativo', on);
      ev.currentTarget.textContent = on ? '★ Favorita' : '☆ Favoritar';
      aviso(on ? 'Adicionada às favoritas' : 'Removida das favoritas');
    };
    if (b1) b1.onclick = () => {
      const hoje = hojeISO();
      dados.licoes[id] = { feita: hoje, nivel: 0, prox: somaDias(hoje, INTERVALOS[0]) };
      registrar(id, 'licao', txt()); salvar();
      const p = progresso(licaoDe(id).livro);
      aviso(`Lição concluída · ${p.pct}% do livro. Revisão em ${INTERVALOS[0]} dias.`);
      ir('livro-' + licaoDe(id).livro);
    };
    if (b2) b2.onclick = () => {
      const e = dados.licoes[id]; e.nivel = (e.nivel || 0) + 1;
      e.prox = e.nivel < INTERVALOS.length ? somaDias(hojeISO(), INTERVALOS[e.nivel]) : null;
      registrar(id, 'revisao', txt()); salvar();
      aviso(e.prox ? `Revisado. Volta em ${INTERVALOS[e.nivel]} dias.` : 'Revisões completas.');
      const resto = revisoesPendentes(); ir(resto.length ? 'licao-' + resto[0].id : 'revisar');
    };
    if (b3) b3.onclick = () => {
      if (!txt()) { aviso('Escreva algo antes de salvar'); return; }
      registrar(id, 'licao', txt()); salvar(); aviso('Registro salvo'); render();
    };
  }

  if (rota === 'diario') $('#livro-diario').onchange = (ev) => { livroDiario = ev.target.value; render(); };

  if (rota === 'dados') {
    $('#btn-exportar').onclick = exportar;
    $('#btn-importar').onclick = () => $('#arquivo').click();
    $('#arquivo').onchange = importar;
    $('#btn-trocar-pin').onclick = () => abrirTrava('trocar');
    $('#btn-travar').onclick = () => abrirTrava('entrar');
    $('#btn-apagar').onclick = async () => {
      if (!(await confirmar('Apagar todo o progresso e os registros deste aparelho? Isso não tem volta.', 'Apagar'))) return;
      dados = dadosVazios(); salvar(); aviso('Dados apagados'); render();
    };
  }
}

function registrar(id, tipo, texto) {
  if (!texto) return;
  dados.registros.push({ licao: id, tipo, data: new Date().toISOString(), texto });
}

function exportar() {
  const blob = new Blob([JSON.stringify({ app: 'sollers-code', exportado: new Date().toISOString(), ...dados }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `sollers-code-backup-${hojeISO()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  aviso('Backup exportado');
}

function importar(ev) {
  const f = ev.target.files[0]; ev.target.value = '';
  if (!f) return;
  const r = new FileReader();
  r.onload = async () => {
    try {
      const d = JSON.parse(r.result);
      if (d.app !== 'sollers-code' || d.versao !== 2 || !d.licoes || !Array.isArray(d.registros)) throw new Error('formato');
      const n = Object.keys(d.licoes).length;
      if (!(await confirmar(`Importar backup com ${n} lições feitas e ${d.registros.length} registros? Os dados atuais deste aparelho serão substituídos.`, 'Importar'))) return;
      dados = { versao: 2, licoes: d.licoes, registros: d.registros, favoritas: Array.isArray(d.favoritas) ? d.favoritas : [] }; salvar(); aviso('Backup importado'); render();
    } catch (e) { aviso('Esse arquivo não é um backup desta versão do SOLLERS CODE'); }
  };
  r.readAsText(f);
}

/* ================= INÍCIO ================= */
montarTeclado();
abrirTrava();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
