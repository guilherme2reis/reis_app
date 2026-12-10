# SOLLERS CODE

Estudo por livro: cada livro vira uma sequência de lições práticas sobre leitura de pessoas,
poder, persuasão, controle emocional, inteligência emocional e relacionamento. Página única,
instalável no celular e no computador, sem servidor: os dados ficam salvos no próprio aparelho
(`localStorage`).

## Estante

| Livro | Autores | Lições |
| --- | --- | --- |
| Decifrar Pessoas | Jo-Ellan Dimitrius e Mark Mazzarella | 40 |

Cada livro tem uma barra de progresso, as lições agrupadas pelas partes do livro e uma ficha de
consulta rápida.

Cada lição tem: a ideia, um exemplo no trabalho, um exemplo na vida pessoal, como se proteger,
cuidados, a prática do dia, uma pergunta e um campo de registro. Os resumos são escritos com as
palavras do app, sem cópia do texto dos livros.

## Telas

| Tela | O que faz |
| --- | --- |
| **Início** | Livro que está sendo estudado, barra de progresso, próxima lição, revisões do dia e estante |
| **Revisar** | Lições que voltam 3, 10 e 30 dias depois de feitas (revisão espaçada) |
| **Diário** | Todos os registros, filtráveis por livro e por tema |
| **Fichas** | O essencial de cada livro, pra consultar rápido |
| **Dados** | Progresso por livro, backup (exportar/importar), trocar PIN, travar, apagar |

## Segurança

- PIN de 4 dígitos para abrir. O app trava de novo após 2 minutos fora dele.
- O PIN fica guardado como hash, nunca em texto.
- Esqueceu o PIN: só dá para criar outro apagando os dados do aparelho (o backup pode ser importado depois).
- O conteúdo das lições é público (repositório público). Os registros não saem do aparelho.
- Não registrar nome, matrícula ou qualquer dado que identifique colega ou interno.

## Celular e computador

O mesmo endereço funciona nos dois. No celular: abrir no Chrome e "Adicionar à tela inicial".
No computador: abrir no Chrome ou Edge e clicar no ícone de instalar na barra de endereço.
Os dados não sincronizam sozinhos entre aparelhos: use Exportar/Importar backup.

## Arquivos

| Arquivo | Conteúdo |
| --- | --- |
| `livros.js` | Temas, livros (com partes e ficha) e as lições de cada livro |
| `app.js` | Lógica: PIN, telas, progresso por livro, revisão espaçada, diário, backup |
| `style.css` | Visual |
| `sw.js` | Funciona sem internet (rede primeiro, cache como reserva) |

## Incluir um livro

Acrescente um item em `LIVROS` (id, título, autor, resumo, partes, ficha) e as lições dele em
`LICOES` com `livro` igual ao id. Depois suba a versão em `app.js`, `sw.js` e nos `?v=` do
`index.html`.
