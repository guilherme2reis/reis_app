# SOLLERS CODE

Estudo por livro: cada livro vira uma sequência de lições práticas sobre leitura de pessoas,
poder, persuasão, controle emocional, inteligência emocional e relacionamento. Página única,
instalável no celular e no computador, sem servidor: os dados ficam salvos no próprio aparelho
(`localStorage`).

## Estante

| Livro | Autores | Lições |
| --- | --- | --- |
| Decifrar Pessoas | Jo-Ellan Dimitrius e Mark Mazzarella | 40 |
| Desvendando os Segredos da Linguagem Corporal | Allan e Barbara Pease | 10 |
| 50 Sinais Não Verbais | Vitor Santos | 8 |
| Games Criminals Play | Bud Allen e Diana Bosta | 24 |
| A Psicologia da Mentira | Apostila baseada em David J. Lieberman | 9 |
| Manual de Persuasão do FBI | Jack Schafer e Marvin Karlins | 16 |
| Como Fazer Amigos e Influenciar Pessoas | Dale Carnegie | 16 |
| Além da Ética: 50 Técnicas Ocultas da Manipulação | Doctor X | 17 |
| Antiotário | Rafael Aires | 10 |
| A Arte da Guerra | Sun Tzu | 13 |
| Os 7 Hábitos das Pessoas Muito Eficazes | Stephen R. Covey | 10 |
| A Sutil Arte de Ligar o F*da-se | Mark Manson | 11 |
| Macetes e Segredos sobre Negociação | Apostila de negociação | 7 |
| O Tao da Negociação | Joel Edelman e Mary Beth Crain | 6 |
| O Princípio dos Interesses Coincidentes | Petrucio Chalegre | 6 |
| Vendas para Quem Não "Nasceu" Vendedor | Dick Kendall | 6 |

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
| `livros.js` | Temas e a função `registrarLivro` |
| `livros/*.js` | Um arquivo por livro: partes, ficha e lições |
| `app.js` | Lógica: PIN, telas, progresso por livro, revisão espaçada, diário, backup |
| `style.css` | Visual |
| `sw.js` | Funciona sem internet (rede primeiro, cache como reserva) |

## Incluir um livro

Crie `livros/<id>.js` chamando `registrarLivro({ id, titulo, autor, resumo, partes, ficha }, [lições])`,
inclua o `<script>` no `index.html` e o arquivo na lista do `sw.js`. Depois suba a versão em
`app.js`, `sw.js` e nos `?v=` do `index.html`.
