# Classificação de desempenho

O ranking responde à pergunta “quem tem o melhor desempenho observado neste grupo e período, levando em conta o tamanho da amostra?”. A média exibida nos gráficos, nas avaliações e nos relatórios continua sendo a média real.

## Cálculo

Para cada atleta, **n** é o número de treinos com avaliação válida e **M** é a média das notas desses treinos. Cada treino contribui com uma nota. Com pelo menos três avaliações, o atleta entra na classificação e no cálculo de **C**, a média simples das médias individuais dos elegíveis. Assim, um atleta com vinte registros tem o mesmo peso na referência que outro com três.

`R = (n × M + k × C) / (n + k)`

A pontuação ajustada **R** combina a média individual e a referência do grupo. O peso da referência é `k / (n + k)`. Com três avaliações e k = 5, esse peso é 62,5%. Com vinte, cai para 20%. O ajuste aproxima tanto as notas altas quanto as baixas da média do grupo.

**k = 5 é um parâmetro inicial experimental.** Ele equivale ao peso de cinco avaliações na média de referência. Seu valor não foi validado cientificamente para estas equipes. A constante `RANKING_PRIOR_WEIGHT` e a função `adjustedRankingScore` ficam em `shared/evaluations.js`.

## Exemplo

Três atletas elegíveis têm médias 9,5, 9 e 5. A referência é 7,8333… Um quarto atleta com duas notas 10 aparece como insuficiente e não participa da referência.

| Atleta | Avaliações | Média real | Posição pela média entre elegíveis | Ajustada | Nova posição |
|---|---:|---:|---:|---:|---:|
| A | 3 | 9,50 | 1º | 8,46 | 2º |
| B | 20 | 9,00 | 2º | 8,77 | 1º |
| D | 5 | 5,00 | 3º | 6,42 | 3º |

## Regras e limites

- O histórico completo e as janelas de 30 e 90 dias usam somente os treinos da equipe selecionada. As janelas incluem o dia atual. O elenco considerado é o de vínculos aprovados. A opção “Último treino” e os destaques da sessão usam a nota individual daquele treino.
- No futsal, o perfil gravado em cada avaliação determina o grupo. Um atleta que mudou de posição pode ter históricos independentes na linha e no gol. A posição atual permite mostrar quem ainda aguarda avaliações. Registros legados sem perfil avaliativo ficam fora dos dois rankings de futsal. Nas demais modalidades o grupo é o da própria equipe, com seus critérios qualitativos.
- As avaliações ponderadas e aritméticas com snapshot usam a nota final gravada. A completude é verificada pelos critérios históricos. Para registros legados sem snapshot nas demais modalidades, o sistema usa os critérios disponíveis da equipe e as notas armazenadas. Informações históricas ausentes não podem ser reconstruídas.
- Ausência, nota inválida, avaliação incompleta e medidas quantitativas não geram pontuação. Notas válidas 0 e 10 contam normalmente. A frequência não participa dos desempates.
- A ordem é pontuação ajustada, média real, número de avaliações (decrescentes) e identificador (crescente). Somente a apresentação é arredondada. Atletas insuficientes têm contagem e média quando disponível, sem posição ou pontuação ajustada.
- Sem elegíveis, não há referência. Com um único elegível, a referência e a pontuação ajustada coincidem com sua média real.
- A pontuação é relativa ao elenco e ao período. Pode mudar quando outros atletas passam a ser elegíveis. Ela não mede incerteza individual, dificuldade dos treinos ou diferenças entre avaliadores e não serve para comparação direta entre equipes ou modalidades.

## Arquivos da implementação

| Responsabilidade | Arquivos |
|---|---|
| Fórmula, elegibilidade, grupos e ordenação | `shared/evaluations.js` |
| Rankings da sessão do treinador e cálculo local | `server/src/routes/auth.routes.js`, `src/app/state/selectors.js` |
| Seleção da visão e destaque do treino | `src/features/performance/CoachDashboard.jsx`, `src/features/performance/model/athleteHighlights.js` |
| Cards, filtros, avatar e explicação da pontuação | `src/features/performance/components/AverageRankings.jsx`, `src/features/performance/CoachDashboard.css` |
| Verificação do elenco de demonstração e fixture da interface | `prisma/seed-coach-squad.js`, `tests/dados/position-ui.jsx` |
| Testes unitários | `tests/unitarios/adjusted-rankings.test.js`, `position-evaluations.test.js`, `athlete-highlights.test.js`, `coach-performance.test.js`, `athlete-components.test.js` no mesmo diretório |
| Integração MySQL/HTTP | `tests/integracao/positions.check.js` |
| Documentação | `docs/engenharia/rankings.md` |
