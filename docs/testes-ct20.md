# WebKore — 20 casos automatizados

Execução UTC: 2026-12-01T23:04:22.041Z.
Resultado: 0/20 aprovados.
Navegador: chromium headless.
Isolamento: Preflight interrompido antes de criar um banco de testes.
Limpeza: Nenhum banco temporário criado.

## Análise e execução

O projeto utiliza React/Vite, Express, Prisma/MySQL e JWT. Os testes existentes com node:test foram preservados. A suíte CT20 acrescenta Playwright para usar a interface real, requisições HTTP e consultas ao banco temporário, além de funções unitárias reais de avaliação.

Execute `npm run test:ct20`. O executor cria um banco exclusivo com nome aleatório, inicializa o schema e a API e sobe o Vite em portas livres. Não usa a API nem o frontend em execução do usuário. Cada caso cria contas fictícias próprias e faz sua limpeza; o banco criado nesta execução é removido no finally. Uma falha de isolamento interrompe os testes sem recorrer ao banco principal.

O navegador usa um perfil temporário. Chromium é o padrão; instale-o com `npm run test:ct20:install`. Para um navegador já instalado, use WEBKORE_TEST_BROWSER_CHANNEL=msedge ou chrome. WEBKORE_TEST_DATABASE_URL pode fornecer a conexão de um servidor MySQL de testes; o executor sempre cria outro banco novo nesse servidor. Na ausência dessa variável, usa somente a conexão administrativa do servidor configurado em DATABASE_URL para criar e remover o banco temporário, sem consultar ou alterar as tabelas do banco principal.

## Resultados

| ID | Funcionalidade | Resultado esperado | Resultado obtido | Status |
|---|---|---|---|---|
| CT-01 | Cadastro de usuário | Contas persistidas com perfis e nascimento corretos, senha com hash e sem hash na resposta. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-02 | Login automático após cadastro | JWT válido e área inicial correspondente a cada perfil, sem repetir credenciais. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-03 | Credenciais inválidas | Login rejeitado, nenhum token persistido e recurso protegido responde 401. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-04 | Persistência e encerramento da sessão | Reload preserva sessão; logout remove token e bloqueia UI. JWT copiado é rejeitado após logout por revogação persistida; expiração e exclusão também bloqueiam o acesso. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-05 | Perfil pessoal independente | Perfil correto sem teamId; edição própria persistida; nenhum dado da outra conta exposto. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-06 | Criação de equipe | Equipe real criada com código de acesso e coachId correto. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-07 | Entrada por código | Um único vínculo PENDING; código inválido rejeitado sem novo vínculo. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-08 | Aprovação e rejeição | Status persistidos; somente atleta aprovado acessa treinos da equipe. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-09 | Permissões entre equipes | Todas as tentativas negadas e registros alheios intactos. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-10 | Saída de equipe | Vínculo removido, histórico preservado e acesso anterior revogado. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-11 | Criação de treino | Treino e registros persistidos na equipe correta; criação inválida não deixa registros parciais. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-12 | Registro de presença | Booleanos persistidos, notas históricas preservadas e avaliações novas de ausente rejeitadas. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-13 | Nota inicial automática | Notas iniciais 5 visíveis; nenhuma avaliação no banco antes de revisão e salvamento. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-14 | Edição e salvamento | Notas e medidas persistidas, médias 5,75 e 5,25, ausência sem nota nova e dados preservados no reload. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-15 | Expansão e fechamento | Expansão e recolhimento corretos; campos não fecham painel; rascunho preservado e URL válida. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-16 | Linha e Goleiro | Cada atleta recebe somente seus critérios; API rejeita critério incompatível sem gravar. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-17 | Quantitativos opcionais | Sem porcentagens inventadas: dados ausentes ou denominador zero produzem null; zero observado é preservado. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-18 | Médias e desempenho | Média coletiva 8, presença 50%, soma observada 5 e ponderação histórica preservada. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-19 | Proteção de rotas e IDs | 401/403/404 conforme contrato, UI bloqueada e identidades/recursos intactos. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |
| CT-20 | Navegação e responsividade | Sem erro de JavaScript, overflow horizontal ou textos de cards cortados; menu e destinos utilizáveis. |  Invalid `prisma.$executeRawUnsafe()` invocation:   Can't reach database server at `mysql.railway.internal:3306`  Please make sure your database server is running at `mysql.railway.internal:3306`. | Não executado |

## Regras e limites

- CT-04 foi atualizado para a política implementada na auditoria: logout revoga a sessão persistida no servidor. O teste exige 401 ao reutilizar uma cópia do JWT.
- CT-13 distingue rascunho automático de nota persistida: 5 só é gravado após confirmação e salvamento.
- As medições de CT-20 cobrem os tamanhos listados em Chromium/Edge/Chrome conforme o canal escolhido. Não equivalem a uma matriz completa de navegadores ou dispositivos.
- Falhas geram saída não zero; não há retries nem resultados esperados rebaixados. Evidências de navegador (captura e trace em falhas) ficam em test-results/ct20.

## Diagnóstico e correções

Na primeira execução, CT-02 usava um nome acessível exato que excluía o texto auxiliar do campo de nascimento, e CT-14 procurava um status global em uma página com dois status. Os seletores foram corrigidos para o campo correto e para a área de salvamento, mantendo todas as asserções funcionais. A referência obsoleta a PositionRankings na página antiga tests/dadosFicticios/position-ui.jsx foi substituída pelo componente atual AverageRankings. Não foi necessário alterar cálculos ou regras de negócio.

## Especificação dos casos

### CT-01 — Cadastro de usuário

- Camada: API + MySQL
- Objetivo: Cadastrar treinador e atleta com dados válidos.
- Pré-condições: Banco isolado vazio para as contas fictícias.
- Entrada: Nomes CT20, e-mails únicos example.invalid, senha fictícia e nascimento válido.
- Passos: Enviar cadastros; consultar os usuários no MySQL; comparar dados e hash.
- Esperado: Contas persistidas com perfis e nascimento corretos, senha com hash e sem hash na resposta.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-02 — Login automático após cadastro

- Camada: Ponta a ponta
- Objetivo: Autenticar e redirecionar os dois perfis sem outro login.
- Pré-condições: Navegador sem sessão e e-mails novos.
- Entrada: Cadastro de treinador e atleta pelo formulário real.
- Passos: Preencher cadastro; aceitar consentimento; enviar; verificar URL, token e /auth/me.
- Esperado: JWT válido e área inicial correspondente a cada perfil, sem repetir credenciais.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-03 — Credenciais inválidas

- Camada: Interface + API
- Objetivo: Impedir login com senha incorreta ou perfil diferente.
- Pré-condições: Conta fictícia válida e navegador sem token.
- Entrada: Senha errada, e-mail inexistente e perfil incompatível.
- Passos: Tentar login; verificar erro e armazenamento; acessar recurso protegido sem token.
- Esperado: Login rejeitado, nenhum token persistido e recurso protegido responde 401.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-04 — Persistência e encerramento da sessão

- Camada: Ponta a ponta + API
- Objetivo: Restaurar sessão no reload e revogar a sessão no servidor ao sair.
- Pré-condições: Conta fictícia autenticada por login real.
- Entrada: JWT válido, token expirado e token de conta excluída.
- Passos: Recarregar perfil; sair; voltar à URL protegida; conferir rejeição de tokens inválidos.
- Esperado: Reload preserva sessão; logout remove token e bloqueia UI. JWT copiado é rejeitado após logout por revogação persistida; expiração e exclusão também bloqueiam o acesso.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-05 — Perfil pessoal independente

- Camada: Ponta a ponta + API
- Objetivo: Exibir e editar somente a própria conta sem equipe.
- Pré-condições: Treinador e atleta sem equipes; outra conta privada existente.
- Entrada: Rota #/perfil e alteração do próprio nome.
- Passos: Abrir perfil; verificar menu ativo e ausência de equipe/conta alheia; salvar e recarregar.
- Esperado: Perfil correto sem teamId; edição própria persistida; nenhum dado da outra conta exposto.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-06 — Criação de equipe

- Camada: Ponta a ponta + MySQL
- Objetivo: Vincular a equipe criada ao treinador autenticado.
- Pré-condições: Treinador sem equipes.
- Entrada: Nome Equipe CT20 e modalidade Futsal.
- Passos: Criar equipe pelo formulário; conferir card, API e proprietário no banco.
- Esperado: Equipe real criada com código de acesso e coachId correto.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-07 — Entrada por código

- Camada: API + MySQL
- Objetivo: Criar solicitação pendente por código válido.
- Pré-condições: Equipe existente e atleta sem vínculo.
- Entrada: Código válido com espaços e código inexistente.
- Passos: Solicitar entrada; repetir solicitação; consultar vínculo; enviar código inválido.
- Esperado: Um único vínculo PENDING; código inválido rejeitado sem novo vínculo.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-08 — Aprovação e rejeição

- Camada: API + MySQL
- Objetivo: Aplicar corretamente as duas decisões do treinador.
- Pré-condições: Duas solicitações pendentes.
- Entrada: APPROVED para um atleta e REJECTED para outro.
- Passos: Responder às solicitações; consultar banco e sessões dos atletas.
- Esperado: Status persistidos; somente atleta aprovado acessa treinos da equipe.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-09 — Permissões entre equipes

- Camada: API + MySQL
- Objetivo: Isolar equipes de dois treinadores.
- Pré-condições: Dois treinadores, cada qual com equipe e treino.
- Entrada: IDs reais da equipe e do treino alheios.
- Passos: Tentar leitura, edição, exclusão e avaliação cruzadas; reler o banco.
- Esperado: Todas as tentativas negadas e registros alheios intactos.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-10 — Saída de equipe

- Camada: API + MySQL
- Objetivo: Remover vínculo preservando histórico esportivo.
- Pré-condições: Atleta aprovado com presença e avaliação salvas.
- Entrada: DELETE do próprio vínculo.
- Passos: Sair; verificar vínculo, registros e sessão; tentar ler treinos novamente.
- Esperado: Vínculo removido, histórico preservado e acesso anterior revogado.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-11 — Criação de treino

- Camada: API + MySQL
- Objetivo: Associar treino e participantes à equipe autorizada.
- Pré-condições: Treinador e três atletas aprovados.
- Entrada: Data civil, tipo, descrição e IDs de participantes.
- Passos: Cadastrar treino válido; comparar banco; tentar atleta externo e campos inválidos.
- Esperado: Treino e registros persistidos na equipe correta; criação inválida não deixa registros parciais.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-12 — Registro de presença

- Camada: API + MySQL
- Objetivo: Persistir presença e ausência sem apagar avaliação histórica.
- Pré-condições: Treino com avaliação de um participante.
- Entrada: Alternâncias true/false e valor inválido.
- Passos: Alterar presença; reler API/banco; verificar avaliação anterior; rejeitar nova nota de ausente.
- Esperado: Booleanos persistidos, notas históricas preservadas e avaliações novas de ausente rejeitadas.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-13 — Nota inicial automática

- Camada: Interface + MySQL
- Objetivo: Mostrar 5 como rascunho sujeito à revisão, sem gravar automaticamente.
- Pré-condições: Treino sem avaliações com perfis Linha e Goleiro.
- Entrada: Critérios reais configurados na equipe.
- Passos: Abrir treino e cada participante; conferir quatro notas 5 e ausência de gravação ao navegar.
- Esperado: Notas iniciais 5 visíveis; nenhuma avaliação no banco antes de revisão e salvamento.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-14 — Edição e salvamento

- Camada: Ponta a ponta + MySQL
- Objetivo: Salvar notas, medidas e presença de vários atletas.
- Pré-condições: Treino com dois atletas presentes e terceiro a marcar ausente.
- Entrada: Notas 8 e 6 em um critério, demais 5; Gols=3, Defesas=2; terceiro ausente.
- Passos: Editar e confirmar dois atletas; marcar ausência; salvar; consultar banco; recarregar.
- Esperado: Notas e medidas persistidas, médias 5,75 e 5,25, ausência sem nota nova e dados preservados no reload.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-15 — Expansão e fechamento

- Camada: Ponta a ponta
- Objetivo: Alternar dois treinos preservando rascunhos e navegação.
- Pré-condições: Dois treinos existentes; desktop e mobile.
- Entrada: Cliques no cabeçalho, Recolher treino e campos internos.
- Passos: Abrir, editar rascunho, fechar/reabrir; abrir outro; testar Voltar/Avançar e mobile.
- Esperado: Expansão e recolhimento corretos; campos não fecham painel; rascunho preservado e URL válida.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-16 — Linha e Goleiro

- Camada: Interface + API
- Objetivo: Aplicar critérios específicos de cada posição.
- Pré-condições: Equipe com perfis configurados e participantes Ala/Goleiro.
- Entrada: Critérios personalizados distintos por perfil.
- Passos: Configurar critérios; abrir cada participante; tentar usar critério do outro perfil.
- Esperado: Cada atleta recebe somente seus critérios; API rejeita critério incompatível sem gravar.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-17 — Quantitativos opcionais

- Camada: Unitário + API
- Objetivo: Distinguir ausência de dados, zero e denominador inválido.
- Pré-condições: Goleiro com estatísticas inicialmente não informadas.
- Entrada: Campos omitidos, null, zero, pares incompletos e valores válidos.
- Passos: Calcular indicadores; enviar PATCH parcial; reler estatísticas; limpar campo.
- Esperado: Sem porcentagens inventadas: dados ausentes ou denominador zero produzem null; zero observado é preservado.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-18 — Médias e desempenho

- Camada: Unitário + interface + API
- Objetivo: Conferir fórmulas contra resultados numéricos conhecidos.
- Pré-condições: Dois treinos com notas e presenças controladas.
- Entrada: Notas 6, 8 e 10; três presenças em seis registros; medidas 2 e 3.
- Passos: Salvar registros; calcular médias coletivas e ponderadas; conferir indicadores exibidos.
- Esperado: Média coletiva 8, presença 50%, soma observada 5 e ponderação histórica preservada.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-19 — Proteção de rotas e IDs

- Camada: Interface + API + MySQL
- Objetivo: Bloquear acesso anônimo, escalada de perfil e manipulação de IDs.
- Pré-condições: Atleta aprovado, atleta pendente, equipe alheia e conta protegida.
- Entrada: Sem token, token adulterado, IDs alheios, role/id no PATCH /auth/me.
- Passos: Tentar consultas e mutações proibidas; abrir URL administrativa como atleta; conferir banco.
- Esperado: 401/403/404 conforme contrato, UI bloqueada e identidades/recursos intactos.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado

### CT-20 — Navegação e responsividade

- Camada: Ponta a ponta
- Objetivo: Garantir páginas acessíveis e sem overflow em quatro resoluções.
- Pré-condições: Equipe com dados, treinador e atleta autenticáveis.
- Entrada: 360×800, 768×1024, 1366×900 e 1920×1080.
- Passos: Navegar equipe, perfil, elenco e treino; recarregar; testar menu móvel; medir cards e página.
- Esperado: Sem erro de JavaScript, overflow horizontal ou textos de cards cortados; menu e destinos utilizáveis.
- Obtido: 
Invalid `prisma.$executeRawUnsafe()` invocation:


Can't reach database server at `mysql.railway.internal:3306`

Please make sure your database server is running at `mysql.railway.internal:3306`.
- Status: Não executado
