/* SOLLERS CODE: livros e lições.
   Cada livro vira uma sequência de lições escritas com as palavras do app (resumo próprio, sem cópia de texto).
   Campos da lição: id, livro, parte, titulo, temas, ideia, trabalho, pessoal, protecao, cuidado, pratica, pergunta.
   Cada livro fica no seu arquivo em livros/ e chama registrarLivro(livro, licoes).
   A ordem dos <script> no index.html é a ordem da estante. */

const TEMAS = {
  leitura: 'Leitura de pessoas',
  protecao: 'Proteção',
  persuasao: 'Persuasão',
  poder: 'Poder e postura',
  emocional: 'Controle emocional',
  ie: 'Inteligência emocional',
  relacao: 'Relacionamento',
};

const LIVROS = [];
const LICOES = [];

function registrarLivro(livro, licoes) {
  LIVROS.push(livro);
  licoes.forEach((l) => LICOES.push({ ...l, livro: livro.id }));
}
