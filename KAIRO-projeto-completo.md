# KAIRO — Documento completo do projeto

Este arquivo reúne tudo o que foi definido sobre o Kairo até agora, para ser usado no Claude Code junto com as telas do Figma.
Para começar a construir, diga: "vamos criar".

Figma com todas as telas: https://www.figma.com/design/zQPfDE1RjzN0gF9lUbJ1rK

---

## 1. O que é o Kairo

Site de estudos pessoal do Léo (só dele). Ele ganhou livros grandes de escola particular, um por matéria do 3º ano, e quer estudar por eles para o Enem registrando o tempo de estudo.

- Só site (o Léo usa iPhone, então precisa funcionar bem no celular)
- Nome escolhido pelo Léo entre várias opções: Kairo
- Meta de longo prazo do Léo: Medicina (cirurgia geral)

## 2. Funcionalidades combinadas

- Cronômetro por matéria e por dia
  - Modo Pomodoro (configurável)
  - Modo livre
- Sons ambiente: chuva, floresta, ruído branco, ondas do mar, lareira, cafeteira
- Dashboard com gráficos
- Metas (semana, mês, diária)
- XP, níveis e conquistas
- Cronograma semanal
- Anotações por matéria
- Contagem regressiva para o Enem
- Matérias do Enem completas; depois o Léo vai passar as matérias do curso dele
- Login com Supabase (inclui Google)
- Animações e glassmorphism em tudo

## 3. Stack

- React + Vite
- Supabase (banco + login, inclusive Google)
- Hospedagem: a definir (o Léo usa GitHub Pages nos outros projetos)

## 4. Regras de trabalho (combinadas com o Léo)

- A construção acontece SÓ no Claude Code, no PC.
- Subagentes idealizados pelo Léo: Planner, Builder e UI (mais os que forem necessários).
  - Planner: planeja a estrutura e a ordem das tarefas
  - Builder: constrói as telas e a lógica
  - UI: depois da versão base, melhora animação, glassmorphism e detalhes visuais, enquanto Planner e Builder cuidam da estrutura
- Primeiro a versão base completa; depois refinamento visual contínuo.

## 5. Identidade visual

Estilo: verde e preto zen, glassmorphism forte, bem animado, aparência profissional.

### Cores
| Uso | Valor |
|---|---|
| Fundo | #050907 |
| Texto principal | #E8F5EE |
| Texto secundário | #8FB0A0 |
| Verde principal | #34D399 |
| Verde escuro (logo, avatar) | #10B981 |
| Texto sobre verde (tinta) | #04110B |
| Destaque verde claro (textos/links) | #6EE7B7 |
| Apoio: lima | #BEF264 |
| Apoio: menta | #A7F3D0 |
| Apoio: teal | #0D9488 |

Paleta das matérias: #34D399, #BEF264, #2DD4BF, #A7F3D0, #86EFAC, #99F6E4, #D9F99D, #6EE7B7, #5EEAD4.

### Fonte
Plus Jakarta Sans (400, 500, 600, 700, 800). Título de página 28px/800. Rótulos pequenos: 11px, 600, maiúsculas, com espaçamento.

### Vidro (cartões)
- Fundo branco com 5,5% de opacidade
- Borda de 1px branca com 10% de opacidade
- Desfoque de fundo (backdrop-filter) de 18px
- Raio 20px (pílulas e chips: 99px; botões e campos: 12 a 14px)
- Fundo da página: dois brilhos desfocados (verde no canto superior esquerdo, teal no inferior direito)

### Elementos repetidos
- Botão principal: fundo verde #34D399, texto escuro, raio 12px
- Item ativo do menu: fundo verde 14% + borda verde 30%
- Barras de progresso: trilho branco 10%, preenchimento verde, cantos totalmente arredondados
- Anéis de progresso e rosca: feitos com arcos (SVG ou conic-gradient), com brilho verde

## 6. Layout geral

- Tela de referência: 1280 x 800 (computador)
- Menu lateral: 248px de largura, vai de cima até embaixo da tela, vidro, cantos arredondados à direita
  - Topo: logo + "Kairo" + "estude no seu tempo"
  - Itens: Dashboard, Cronômetro, Matérias, Cronograma, Anotações, Metas, Conquistas, Enem
  - Base: Configurações + cartão do usuário (nível, sequência de dias, barra de XP)
- Conteúdo: começa a 280px da esquerda, margem de 32px à direita e 28px em cima, espaçamento de 16px entre blocos
- Regra do Léo: aproveitar o espaço, sem blocos vazios

## 7. Telas (todas desenhadas no Figma)

1. **Login**: texto "Estude no seu tempo." à esquerda, cartão de login à direita (e-mail, senha, Entrar, Continuar com Google, Criar conta).
2. **Dashboard**: saudação, chip de dias para o Enem, botão "Iniciar estudo"; 4 cards (hoje, semana, sequência, XP); gráfico de barras de horas por dia (últimos 7 dias); rosca de tempo por matéria; meta da semana com barras por matéria; blocos de hoje no cronograma.
3. **Cronômetro**: alternância Pomodoro/Livre; anel grande com tempo, ciclo e botões (reiniciar, pausar, pular); lista de matérias com tempo de hoje; sons ambiente com volume; tempos do Pomodoro (foco 25, pausa 5, longa 15).
4. **Matérias**: grade 3x3 com as matérias do Enem (Matemática, Português, Redação, Biologia, Física, Química, História, Geografia, Filosofia e Sociologia): capítulo atual, progresso, horas estudadas, botão Estudar.
5. **Cronograma semanal**: 7 colunas (seg a dom) com blocos coloridos por matéria, bloco concluído, espaço livre para adicionar, resumo da semana (planejado, feito, restante).
6. **Anotações**: lista com busca e filtros por matéria; editor com título, texto, caixa de exemplo, caixa de dúvida, exercícios com checklist e tags.
7. **Metas**: 3 cards (semana, mês, capítulos); lista de metas ativas com progresso; meta diária em anel; sequência dos últimos 7 dias.
8. **Conquistas e XP**: cartão de nível com anel e barra de XP; grade de 8 conquistas (desbloqueadas, em progresso, bloqueadas).
9. **Enem**: contagem regressiva (dias, horas, minutos, segundos); etapas do plano (Base, Aprofundamento, Revisão, Reta final); horas por área do Enem; meta total de horas; próximo simulado.
10. **Configurações**: perfil, estudo (Pomodoro, meta diária, data do Enem), notificações, aparência (tema, intensidade do vidro, animações, reduzir movimento), sons, conta (exportar dados, sair).

Observação: todos os números e nomes nas telas são exemplos. Os dados reais vêm do uso.

### Versão de celular (390x844, pensada para iPhone)

Já desenhada no Figma, 10 telas + 4 quadros de abertura. Todas seguem o mesmo estilo (verde e preto zen, vidro forte).
- **Cabeçalho fixo no topo**: a logo (quadrado verde com K) + "Kairo" sempre visível, chip de XP e avatar.
- **Barra de abas embaixo** (vidro): Início, Cronômetro, Matérias, Cronograma e Mais. As telas Anotações, Metas, Conquistas, Enem e Configurações ficam dentro de "Mais" (aba Mais fica ativa).
- Cards empilhados em uma coluna; o conteúdo rola por baixo da barra de abas.
- Anotações tem botão flutuante "+" (nova anotação).
- Telas: Login, Dashboard, Cronômetro, Matérias, Cronograma, Anotações, Metas, Conquistas, Enem, Configurações.

## 8. Animação de abertura (igual à ideia do sistema Borracharia)

**Regra do Léo:** a logo NÃO gira em nenhum momento. O K só aparece quando a logo já está no lugar dela.

Sequência (cerca de 3 a 5 segundos):
1. Aparece no meio da tela um selo verde (quadrado arredondado) **vazio, sem K**, parado, com brilho suave. Embaixo, uma barra de carregamento ("preparando seu espaço de estudo").
2. Quando os dados carregam, o selo viaja em linha suave até o canto (topo do menu lateral no computador, cabeçalho no celular), **sem girar e ainda sem o K**, deixando um rastro leve.
3. Ele chega e encaixa no lugar com um pequeno "tuc" (um anel de pulso sai dele).
4. **Só agora o K aparece dentro do selo** (fade/scale rápido) e o nome "Kairo" aparece ao lado.
5. Logo depois, uma onda verde em círculo sai do selo e vai até os cantos da tela. Cada bloco (menu, cards, gráficos) aparece no instante em que a onda passa por ele; os números começam a contar nessa hora.

Também vale depois do login (o selo do cartão de login vai para o centro e repete o caminho).

Detalhes técnicos sugeridos:
- Selo vazio e o K separados: o K é um elemento próprio com `opacity: 0` e `scale(.7)` até o passo 4
- Viagem do selo só com `transform: translate()`, sem `rotate`
- Revelação com `clip-path: circle()` crescendo a partir da posição do selo
- Anel da onda separado, com borda verde e brilho, expandindo junto
- Respeitar `prefers-reduced-motion`: sem viagem nem onda, só um fade rápido (K já visível)

Referência dos quadros no Figma:
- Computador: "Abertura 1" (selo vazio no centro), "Abertura 2" (viajando), "Abertura 3" (chegou, K aparece), "Abertura 4" (onda), "Abertura 5" (sistema final)
- Celular: "Abertura 1" a "Abertura 4" (mesma ideia)

## 9. Dados (proposta de tabelas no Supabase — a confirmar na construção)

Sugestão, não definição:
- `profiles`: id (usuário), nome, meta diária, data do Enem, xp, nível, tema e preferências
- `subjects`: id, usuário, nome, cor, total de capítulos, capítulo atual
- `study_sessions`: id, usuário, matéria, início, fim, duração, modo (pomodoro ou livre)
- `schedule_blocks`: id, usuário, matéria, dia, hora de início, hora de fim, tópico, status
- `notes`: id, usuário, matéria, título, conteúdo, tags, data
- `goals`: id, usuário, título, tipo, alvo, progresso, prazo, concluída
- `achievements` e `user_achievements`: definição das conquistas e quais o usuário já desbloqueou
- `xp_events`: id, usuário, motivo, pontos, data

Segurança: ativar RLS em todas as tabelas, com política "cada usuário só vê e altera as próprias linhas".

## 10. Sistema de XP (proposta)

- Ganhar XP por tempo estudado, por ciclo de Pomodoro concluído, por capítulo concluído, por meta batida e por conquistas
- Níveis com meta crescente de XP (ex.: nível 7 vai de 1.240 a 2.000 XP no exemplo das telas)
- Sequência de dias estudados (mostrada no menu, no dashboard e nas metas)

## 11. Ordem de construção sugerida

1. Projeto React + Vite, tokens de cor e fonte, componentes base de vidro (cartão, chip, botão, barra de progresso, anel)
2. Menu lateral e estrutura de rotas
3. Supabase: login (e-mail e Google), tabelas, RLS
4. Cronômetro (Pomodoro e livre) gravando sessões
5. Matérias e Cronograma
6. Dashboard com gráficos reais
7. Metas, XP e Conquistas
8. Anotações
9. Enem (contagem e plano)
10. Configurações
11. Animação de abertura
12. Versão de celular
13. Refinamento visual com o subagente de UI

## 12. Como usar este arquivo

No Claude Code, na pasta do projeto, coloque este arquivo (por exemplo como `KAIRO.md`) e peça para ler o Figma. Depois diga: "vamos criar".
