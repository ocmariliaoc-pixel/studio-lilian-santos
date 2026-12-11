# Briefing — Sistema Administrativo Studio Lilian Santos

Construa uma fase por vez (seção 8). Só passe para a próxima quando a anterior estiver funcionando.

## 1. Contexto

- **Negócio:** Studio Lilian Santos — estúdio de estética.
- **Quem atende:** somente a Lilian Santos, responsável técnica (uma profissional, uma agenda).
- **Quem administra:** Ana Jessica, administradora do studio (financeiro, metas, cadastros, configurações).
- **Quem usa o sistema agora:** Ana Jessica, Lilian e Marilia (dona do sistema) — 3 usuárias internas. Clientes não acessam nesta versão.
- **Futuro** (não construir agora, mas deixar a estrutura preparada): página pública para clientes agendarem online.
- **Objetivo:** substituir caderno/WhatsApp/planilhas por um sistema único com CRM, agenda, receita e metas.

## 2. Stack técnica

- Next.js (App Router) + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase: banco Postgres, autenticação por e-mail e senha, Row Level Security (RLS)
- Vercel: hospedagem e deploy automático a partir do GitHub
- Idioma pt-BR, moeda R$ (BRL), datas dd/mm/aaaa, fuso America/Fortaleza
- Mobile-first: a Lilian vai usar principalmente pelo celular, entre um atendimento e outro

## 3. Usuários e acesso

- Login com e-mail e senha (Supabase Auth). Sem cadastro público: as contas são criadas pela Ana Jessica.
- Perfis:
  - `admin` — Ana Jessica: acesso total (financeiro, metas, configurações, usuárias, serviços e preços).
  - `profissional` — Lilian: agenda, clientes, anamnese e painel do dia (completo). Financeiro e metas somente leitura; não altera preços, configurações nem usuárias. (Permissões ajustáveis pela admin.)
- O painel inicial se adapta ao perfil: para a Ana Jessica, destaque para faturamento, metas e pendências administrativas; para a Lilian, destaque para os atendimentos do dia e as fichas das clientes.
- RLS ativo em todas as tabelas: só usuários autenticados leem e escrevem.
- Dados de clientes são sensíveis (LGPD): nenhuma rota pública expõe dados de clientes.

## 4. Modelo de dados (tabelas)

- **servicos** — nome, categoria (facial, corporal, depilação, sobrancelha etc.), duração em minutos, preço, intervalo de retorno recomendado em dias (ex.: limpeza de pele = 30), ativo/inativo.
- **clientes** — nome, WhatsApp, e-mail, data de nascimento, origem (Instagram, indicação, Google, passou na frente, outro), indicada por (cliente), status (lead / ativa / inativa), observações, data do cadastro, aceite LGPD (sim/não + data).
- **fichas_anamnese** — cliente, data, alergias, medicamentos em uso, gestante/lactante, condições de pele, contraindicações, observações. (Uma cliente pode ter várias fichas ao longo do tempo.)
- **agendamentos** — cliente, serviço, início, fim (calculado pela duração), status (agendado / confirmado / realizado / faltou / cancelado), valor cobrado (vem do serviço, editável), observações, pacote usado (opcional).
- **pacotes** — cliente, serviço, nº de sessões contratadas, sessões usadas, valor total, data da compra, validade.
- **receitas** — data, cliente, agendamento (opcional), pacote (opcional), descrição, valor bruto, forma de pagamento (Pix, dinheiro, débito, crédito à vista, crédito parcelado), nº de parcelas, taxa da maquininha (%), valor líquido (calculado).
- **despesas** — data, categoria (produtos, aluguel, energia/água, marketing, equipamentos, impostos, outros), descrição, valor, recorrente mensal (sim/não).
- **metas** — mês/ano, meta de faturamento, meta de atendimentos, meta de novas clientes, meta de ticket médio.
- **configuracoes** — horário de funcionamento por dia da semana, intervalo padrão entre atendimentos (minutos), taxas da maquininha por forma de pagamento, dias sem visita para considerar cliente inativa (padrão 60).
- **bloqueios_agenda** — início, fim, motivo (folga, feriado, compromisso).

## 5. Telas

1. **Início (painel do dia)**
   - Agenda de hoje com status de cada horário e botão de WhatsApp da cliente
   - Faturamento do mês x meta (barra de progresso) e projeção até o fim do mês
   - Aniversariantes da semana
   - Clientes que passaram do prazo de retorno do último serviço
   - Agendamentos ainda não confirmados para amanhã
2. **Agenda**
   - Visões de dia e semana; no celular, abrir em "dia"
   - Criar agendamento tocando num horário livre: escolher cliente (busca ou cadastro rápido) e serviço
   - Mudar status com um toque
   - Respeitar horário de funcionamento e bloqueios
3. **Clientes (CRM)**
   - Lista com busca por nome/telefone e filtros por status, origem e última visita
   - Ficha da cliente: dados, anamnese, histórico de atendimentos, total gasto, ticket médio, pacotes ativos, próxima visita, observações
   - Botão de WhatsApp com mensagem pronta (confirmação, aniversário, retorno)
4. **Financeiro**
   - Entradas e saídas do mês, lucro (receita líquida − despesas)
   - Receita por forma de pagamento, por serviço e por categoria
   - Lançamento rápido de despesa
   - Comparativo com o mês anterior
5. **Metas**
   - Definir metas do mês
   - Meta x realizado em cada indicador, com o quanto falta por dia útil restante
   - Histórico dos últimos 12 meses em gráfico
6. **Configurações**
   - Serviços (cadastrar, editar preço/duração, desativar)
   - Horários, bloqueios, taxas da maquininha, usuárias

## 6. Regras de negócio

- **Sem conflito de horário:** não permitir dois agendamentos sobrepostos (considerando o intervalo entre atendimentos).
- **Ao marcar "realizado":** abrir o lançamento de receita já preenchido (valor, cliente, serviço) para confirmar a forma de pagamento. Se o atendimento usar pacote, descontar uma sessão em vez de gerar receita.
- **Valor líquido** = valor bruto − taxa da forma de pagamento (configurável).
- **Status da cliente:** vira "ativa" no primeiro atendimento realizado; vira "inativa" automaticamente após X dias sem visita (configurável).
- **Retorno:** data sugerida de retorno = último atendimento + intervalo de retorno do serviço.
- **Ticket médio** = faturamento do mês ÷ atendimentos realizados no mês.
- **Faltas:** contar faltas por cliente e mostrar na ficha.
- **WhatsApp:** usar links `wa.me` com texto pré-preenchido (sem API paga nesta versão).
- **Excluir é raro:** preferir "desativar/cancelar" para manter o histórico.

## 7. Identidade visual

- Elegante, limpo e acolhedor, coerente com estética e bem-estar.
- Cores e logo: [a preencher — enviar logo e cores do studio]. Sem logo, propor uma paleta suave e uma tipografia refinada.
- Interface rápida de usar com uma mão no celular: botões grandes, poucas etapas por ação.

## 8. Ordem de construção (uma fase por pedido)

1. **Base:** projeto Next.js + Supabase, login, layout com menu, tema visual, deploy na Vercel. ✅ (Fase 1)
2. **Configurações e serviços:** cadastro de serviços, horários, taxas. ✅ (Fase 2)
3. **Clientes:** lista, cadastro, ficha, anamnese.
4. **Agenda:** visão dia/semana, criar e editar agendamentos, status, bloqueios, regra de conflito.
5. **Financeiro:** receitas (inclusive automáticas a partir do atendimento), despesas, pacotes, relatórios do mês.
6. **Metas e painel inicial:** metas mensais, meta x realizado, painel do dia, aniversariantes, retornos.
7. **Ajustes finais:** testes com dados reais, importação das clientes atuais (planilha CSV), revisão no celular.
8. **Futuro:** página pública de agendamento para clientes.

## 6.1 Requisitos levantados com dados reais (inauguração, nov/2026)

A planilha de vendas da inauguração mostrou o que o Financeiro (Fase 5) precisa cobrir:

- **Entradas por dia, mês e ano**: é a visão principal que Ana Jessica e Lilian querem ver.
- **Um atendimento/venda com vários itens**: "Design + Buço" = R$ 55 + R$ 15. Receita e agendamento devem aceitar mais de um serviço (itens), não um só.
- **Venda de produtos** (ex.: brinco R$ 29,90), sozinha ou junto com serviço. Precisa de cadastro simples de produtos (nome, preço, ativo). Cursos, e-book e voucher também entram como produto/venda avulsa.
- **Brinde/cortesia**: atendimento com valor R$ 0 (ex.: spa labial na inauguração). Conta como atendimento e cliente atendida, mas não como faturamento; mostrar total de brindes à parte.
- **Preço cobrado ≠ preço da tabela**: o valor do item é editável (ex.: nanofios cobrado R$ 599, tabela R$ 450).
- **Crédito parcelado** com nº de parcelas (ex.: 3x) → taxa da Ton por parcela; "crédito" sem parcelas = à vista.
- **Observação livre** na venda (ex.: "troco de R$ 15 feito por Pix").
- Mostrar sempre bruto, taxas da maquininha e líquido.
- Importar as vendas da inauguração como primeiros dados reais (Fase 5 ou 7), sem versionar a planilha no Git (dados de clientes).

## 6.2 Vários serviços no mesmo atendimento (regra para a Fase 4)

- Um agendamento pode ter **vários serviços** (ex.: design + buço, design + spa labial). Modelar como itens do agendamento (`agendamento_itens`: serviço, duração, valor), não um serviço só.
- **Slot = soma das durações dos serviços + 1 intervalo entre atendimentos** (o intervalo entra uma vez, no fim). Ex.: design 30 + buço 5 + intervalo 10 = 45 min ocupados.
- **Valor = soma dos preços dos serviços**, editável por item (desconto, cortesia: item com valor 0 = brinde, ex.: "ganhou buço").
- Adicionar/remover serviço num agendamento já marcado recalcula fim e valor e **rechecar conflito** com o próximo horário.
- Ao marcar "realizado", o lançamento no caixa sai com a descrição dos itens ("Design personalizado + Epilação de buço") e o total.

## 6.3 Pacotes/combos conhecidos (Fase 5)

- **Remoção a laser** (sob demanda): sessão avulsa R$ 200; **combo 3 sessões R$ 500** → pacote com 3 sessões, cada atendimento desconta uma sessão.
- Reconstrução — Protocolo LS: pacote de 3 sessões (preço a definir).
- Limpeza de pele: assinatura (formato a definir).

## 6.4 Cursos e agenda (regra para a Fase 4)

- Cursos são produtos **sem estoque** (`produtos.controla_estoque = false`); dependem da **disponibilidade da agenda**.
- Duração em dias em `produtos.duracao_dias`: design de sobrancelha 2 dias, brow lamination 0,5 dia (meio período), micropigmentação 3 dias (dermaplaning: a definir).
- **Na Agenda, marcar uma turma de curso ocupa a agenda da Lilian**: dias inteiros (horário de funcionamento do dia) ou meio período (manhã ou tarde) quando 0,5. Esses horários não são oferecidos para atendimentos — tratar como bloqueio gerado pela turma, respeitando dias fechados (turma de 2 dias que começa sábado continua no próximo dia aberto).
- Preço do curso é à vista; no cartão a cliente paga a taxa da maquininha (o caixa tem o botão "Repassar a taxa": valor = preço ÷ (1 − taxa)).

## 9. Informações a preencher pela Lilian

- [ ] Lista de serviços: nome, preço, duração, intervalo de retorno
- [ ] Dias e horários de atendimento; intervalo entre clientes
- [ ] Formas de pagamento aceitas e taxas da maquininha
- [ ] Metas para o próximo mês
- [ ] Logo e cores (se houver)
- [ ] Lista atual de clientes (planilha ou contatos), se for importar

---

## Notas técnicas do projeto (para o Claude Code)

- Código em `src/`. Rotas autenticadas no grupo `src/app/(app)/`; login em `src/app/login/`.
- Supabase: clientes em `src/lib/supabase/` (`client.ts` navegador, `server.ts` server components/actions, `middleware.ts` refresh de sessão).
- O `middleware.ts` na raiz de `src/` redireciona quem não está logado para `/login`.
- Migrações SQL em `supabase/migrations/` (rodar em ordem no SQL Editor do Supabase ou via `supabase db push`).
- Perfil da usuária vem da tabela `perfis` (`id` = `auth.users.id`, `papel` = `admin` | `profissional`). Helper `getPerfil()` em `src/lib/auth.ts`.
- Formatação pt-BR (moeda, data, fuso America/Fortaleza) em `src/lib/format.ts` — sempre usar esses helpers.
- Componentes shadcn/ui em `src/components/ui/` (escritos à mão: ui.shadcn.com é bloqueado na rede do ambiente de build). `Dialog` vira painel inferior no celular; `NativeSelect` usa o seletor do sistema.
- Configurações (só admin): `src/app/(app)/configuracoes/{servicos,horarios,taxas,usuarias}`. Tipos, rótulos e cálculos (valor líquido, `parseNumeroBR`) em `src/lib/configuracoes.ts`.
- Server actions retornam `AcaoState` (`src/lib/acoes.ts`) e sempre checam `requireAdmin()` além do RLS.
- RLS padrão: usuárias ativas leem (`is_usuaria_ativa()`), só admin altera (`is_admin()`); sem DELETE (desativar em vez de excluir). Trigger impede ficar sem nenhuma admin ativa.
- Bloqueios de agenda ficam para a Fase 4 (Agenda).
- **Caixa (Fase 5 adiantada, pedido da Marilia):** tabela única `lancamentos` (entrada/saída) substitui o Google Forms "LS | Controle Financeiro" e é a base de receitas e despesas da Fase 5 (que vai acrescentar itens, vínculo com cliente/agendamento e pacotes — evoluir esta tabela, não criar outra). A taxa da maquininha é copiada por trigger de `taxas_pagamento`; `valor_liquido` é coluna gerada. Valor 0 = brinde. Cancelar em vez de excluir.
- **Exceção de permissão:** a profissional (Lilian) LANÇA no caixa e corrige/cancela o que ela mesma lançou; admin corrige tudo. O resto do financeiro e as metas seguem só leitura para ela.
- **Produtos e estoque** (`/produtos`, todas veem; só admin cadastra/edita preço): venda no caixa com categoria "Produto" aponta `produto_id` + `quantidade` e um trigger baixa o estoque (corrigir/cancelar devolve). Estoque pode ficar negativo — o inventário corrige.
- **Inventário quinzenal:** `registrar_inventario(jsonb)` (security definer, qualquer usuária ativa) grava a contagem em `inventarios` e ajusta o estoque. Alerta no Início e em Produtos quando passam `configuracoes.inventario_intervalo_dias` (15) desde o último. Funções de servidor em `src/lib/produtos-server.ts` (separadas de `src/lib/produtos.ts`, que é usado por componentes de cliente).
- **Clientes v0** (`/clientes`): view `clientes_resumo` (security_invoker) com última visita, último pagamento, visitas e total gasto a partir de `lancamentos.cliente_id`; telefone e Instagram editáveis na lista (salvam ao sair do campo). Caixa e agenda ligam/cadastram a cliente pelo nome (`acharOuCriarCliente` em `src/lib/clientes-server.ts`).
- **Agenda v0** (`/agenda`): `agendamentos` + `agendamento_itens`; `salvar_agendamento()` calcula fim e `fim_ocupado` (= fim + intervalo) ; **sobreposição é permitida** (a trava `agendamentos_sem_conflito` saiu na migração 0016): a tela só avisa em vermelho e a visão Dia mostra os atendimentos sobrepostos lado a lado. Horário de funcionamento/pausa gera aviso com "Marcar mesmo assim". "Realizado" pede a forma de pagamento e cria o lançamento (com `agendamento_id`) uma vez só. Datas/horas sempre em America/Fortaleza (UTC−3 fixo, `src/lib/agenda.ts`). Ainda falta: bloqueios, turmas de curso, pacotes, lembretes no Início.
- **Funil de clientes:** status `lead` · `ativa` (= "lead ganho") · `inativa` · `perdido` (+ `motivo_perda`). Gráfico do funil em `clientes/funil-grafico.tsx` (paleta categórica de referência, slots 1–3, validada). Aniversário editável com **Dia + Mês + ano opcional** (`components/campo-aniversario.tsx`; sem calendário — o do celular abria no ano atual e, com limite "até hoje", voltava para hoje); ano não informado grava 1904 (`ANO_DESCONHECIDO`, bissexto para aceitar 29/02; qualquer ano < 1905 = sem ano, 1900 foi usado no início; Excel mostra só dd/mm). Revisão de datas: `isDataISO` recusa dia inexistente (31/02), `formatData`/`formatDataExtenso` não voltam um dia com "aaaa-mm-dd", "hoje" sempre por `hojeISO()` (Fortaleza); aviso e WhatsApp de parabéns nos 7 dias anteriores. No filtro Leads, sub-filtro Todos / Com agendamento / Sem agendamento (pelo `proximo_agendamento` da view: agendado/confirmado daqui para frente). Ordem da lista: Quem mais gasta · Veio por último · Sem vir há mais tempo (sempre pela data do ÚLTIMO atendimento, nunca pela data do cadastro; quem nunca veio fica no fim).
- **Resultados** (antiga Metas; rota continua `/metas`, menu "Resultados"): período **Desde/Até** (`?de=&ate=`, padrão = 1º lançamento até hoje); quadros "Dinheiro arrecadado desde…" (bruto + líquido), "Dinheiro gasto até…" (saídas, inclui investimento) e saldo; **Atendimentos × esperado** por mês (toque no mês → semanas daquele mês; toque na semana → agenda da semana) — atendimento = lançamento Serviço ou Brinde (sem sinal), esperado = atendimentos do mês da meta proporcional aos dias de atendimento; rankings **Serviços mais procurados** (itens da agenda não cancelados + vendas antigas sem agendamento, "A + B" conta os dois), **Produtos mais vendidos** (por produto ligado; "2x Brinco 29,90" vira 2 × Brinco) e **Cursos mais realizados** (agenda sem "dia k de N" + vendas de curso sem agendamento, sem sinal); **Leads** do período (cadastro) ganhos/possíveis/perdidos + por origem (barras empilhadas, slots 1–3). Também: 8 **quadros clicáveis** (`Quadro`: arrecadado em destaque grafite, gasto, saldo, atendimentos, ticket, clientes novas, taxas, vendas pagas), **Entradas × saídas por mês** (toque → caixa do mês), formas de pagamento, entradas por categoria, saídas por categoria, dias da semana mais movimentados e clientes que mais gastaram (`BarrasLista`, linhas clicáveis). **Cores da marca**: grafite #2b2622 (série principal), dourado #ad8f47 (2ª série/selecionado), cinza #8f8a80 tracejado = esperado; leads em rampa dourada (escuro→areia #d8c9a3) com números visíveis. **Prioridade de abordagem este mês** (`prioridades()` em `lib/resultados.ts`, `PrioridadesLista`): leads/inativas (e ativas com desconto) sem agendamento marcado, não perdidas; pontos: desconto válido +3 (+2 se vence em ≤ 7 dias), lead +1 a cada 15 dias (máx. 4), inativa +2, aniversário no mês +1, sem WhatsApp −1; motivos em etiquetas + botão WhatsApp. **Clientes clicáveis:** `/clientes?c=<id>` abre a lista mostrando só aquela cliente (faixa "Mostrando só X · Ver todas", rola até ela) — usado na prioridade e em "Clientes que mais gastaram". Cálculos em `lib/resultados.ts`, gráficos em `metas/resultados-graficos.tsx`. A "Meta do mês" continua embaixo.
- **Metas v0** (`/metas`, tabela `metas` por mês): meta = (custos fixos + pessoas + lucro) ÷ (1 − taxa média dos últimos 90 dias − % insumos). Mostra por semana, por dia de atendimento (dias abertos do mês), atendimentos pelo ticket (real dos últimos 90 dias ou definido) e quanto falta por dia restante. Só admin edita. Cálculo em `src/lib/metas.ts`.
- **Visual executivo:** grafite + off-white, dourado da logo (`--gold` #ad8f47, `--gold-dark` #7f6630); menu lateral escuro; `font-serif` aponta para a fonte de texto (Inter) e a marca usa `font-brand` (Cinzel). Logo oficial em `public/` (logo-branca/dourada.png, monograma-branco/dourado.png; dourada gerada da branca com as cores da marca); ícone em `src/app/icon.png` e `apple-icon.png`. Componente `components/logo.tsx` (variante completa ou horizontal).
- **Horários livres ao agendar:** o campo Horário lista os inícios livres de 15 em 15 min (`horariosLivres`/`choqueCom` em `lib/agenda.ts`; dados de `ocupacaoDoDia(data, ignorarId)` em `agenda/actions.ts`): duração dos serviços + intervalo, outros atendimentos, horários fechados e pausa; hoje mostra também os horários que já passaram, marcados "(já passou)", para registrar quem já está sendo atendida; agendamento novo já começa no primeiro livre a partir de agora. "Outro horário (digitar)" aceita qualquer hora; se chocar com outra cliente aparece "⚠ Horário sobreposto com…" em vermelho, **sem travar** (a Lilian decide).
- **Cursos no agendamento:** o campo "Agendamento" (antes "Serviços") tem a seção **Cursos** (produtos da categoria Cursos, `CursoAgenda` em `lib/agenda.ts`). Meio dia ocupa 4h; dia inteiro 8h (`minutosDoCurso`). Turma de N dias: a tela sugere os dias seguintes (dias corridos, mesmo horário) com **data, início e término editáveis** e o aviso "confira e edite"; o término do 1º dia também é editável; o servidor cria os dias seguintes a partir do `dias_curso` enviado (valor 0, item "Curso X — dia k de N"). Concluído com curso lança no caixa como categoria **Curso**; os dias seguintes (`DIA_DE_CURSO`) só marcam concluído, sem venda. Retoque e Avaliação valem R$ 0 (`supabase/dados/010`); serviço provisório "Curso Design Intensy" desativado (`dados/011`).
- **Escolher serviço no agendamento:** lista própria `EscolherServico` (em `agendamento-dialog.tsx`, botão `#adicionar-servico`) com busca, grupos (Black LS primeiro, Cursos no fim) e o **nome inteiro** + duração · preço embaixo — o seletor nativo do iPhone cortava nomes longos. Listas de serviços (Produtos e serviços, Configurações) também mostram o nome inteiro.
- **WhatsApp ao agendar:** depois de salvar um agendamento novo (ou remarcado), o diálogo mostra a mensagem "Olá, Fulana! Seu agendamento … foi marcado para {dia}, às {hora} ({serviços})" (`mensagemMarcado` em `lib/agenda.ts`) com o botão "Mandar no WhatsApp" (sem número no cadastro, abre o WhatsApp para escolher o contato).
- **Lembrete das tarefas na Agenda:** aviso fixo no topo da Agenda (todas as visões, todos os dias) — "reserve 30 min do dia para as tarefas: mensagens, checklist, mensagens diretas" + quantas tarefas suas faltam hoje (`components/lembrete-tarefas.tsx`). Não sugere horário nem aparece na grade.
- **Agendar pelo Início:** o botão "Agendar novo atendimento" abre o `AgendamentoDialog` ali mesmo (não navega para a Agenda).
- Agenda tem visões Dia, Semana e Mês; **abre sempre na Semana** (Dia: `?v=dia`; os atalhos "de hoje" do Início vão direto para o Dia).
- **Meta até o fim de 2026 = "se pagar":** sem lucro; rever para 2027. A meta soma automaticamente as **contas fixas** (Contas a pagar: valor × vencimentos no mês; categoria Pessoas vai para "pessoas") + os extras da tabela `metas` (hoje só insumos R$ 300). Contador R$ 200 com vencimento dia 10 (a confirmar).
- Fonte: manter Inter (Aptos é da Microsoft, sem licença para web e não existe nos celulares).
- **Pós-atendimento** (`regras_acompanhamento`, view `acompanhamentos`): regra por grupo de serviço (termos no nome do lançamento ou categoria): design 15 dias → retorno 20; micro (sobrancelha e boca) 20 dias feedback → retorno 40; nanofios 180 dias convite; limpeza/dermaplaning 25 dias → 1x/mês; curso 30 dias relacionamento; **3 dias depois** da limpeza de pele e da micro (sobrancelha e boca): "como está a pele / tem dúvidas?" (`pele_3d`, `micro_3d`, `supabase/dados/009`; atendimentos com mais de 7 dias ficaram como já enviados). Mensagem com {nome}, {servico}, {retorno}. "Mensagem enviada" grava em `acompanhamentos_feitos`. Aparece no Início (Mensagens para mandar) e na ficha da lista de clientes (`components/acompanhamento-itens.tsx`).
- **Cupons** (`cupons`): descontos da ação do balão na inauguração (válidos até 30/11/2026), lembrete pelo WhatsApp e "usou o desconto".
- **Agenda aberta todos os dias** (08:00–20:00, sem pausa fixa). Fechar dia/turno: `bloqueios_agenda` (botão "Fechar horário"; reabrir apaga o bloqueio); agendar em horário fechado gera aviso com "Marcar mesmo assim".
- **Saídas por natureza:** `grupoSaida()` em `lib/financeiro.ts` separa dia a dia, investimento de abertura (Equipamentos e móveis, Reforma e estrutura, Inauguração e divulgação, Compras diversas) e caução (volta no fim do contrato). Quadro "Saídas por categoria" no Financeiro.
- **Conciliação com o banco (até 09/11/2026):** Pix bate centavo a centavo; dois repasses de cartão sem venda lançada (23/10 R$ 415,98 e 09/11 R$ 733,59 líquidos) entraram como "Vendas no cartão — a identificar".
- **Financeiro em abas:** Caixa (`/financeiro`, períodos Dia/Semana/Mês/Ano/Total + "Balanço mês a mês" em Ano e Total), **Contas a pagar** (`/financeiro/pagar`: `contas_fixas` com dias de vencimento; "Pagar" cria saída com `conta_fixa_id` + `vencimento`, único por vencimento) e **Contas a receber** (`/financeiro/receber`: previsão pelos agendamentos marcados + upload do PDF do extrato da Ton → `extrato_movimentos`, lido por `lib/extrato-ton.ts` com unpdf; conciliação automática por valor ±3 dias; "Lançar no caixa"/"Ignorar"). Quadrinhos de resumo são clicáveis: em Contas a pagar filtram a lista (todas/pagas/falta pagar/atrasadas); em Contas a receber a previsão abre a lista de atendimentos (`?prev=`, cada um abre na agenda) e os do extrato filtram os movimentos (`?ext=`). Contas fixas: aluguel 1.750 (5), luz 400 (10), Lilian 1.000 (15 e 30), Jocélia 650 (30), internet 79,90 (5), IPTU 23,36 (5), DAS 87,05 (20).
- **Sem venda repetida pelo extrato:** "Lançar no caixa" (`lancarDoExtrato`) primeiro procura venda da mesma cliente com o mesmo valor em ±3 dias ainda sem ligação ao extrato e só liga as duas. Limpeza das repetidas antigas: `supabase/dados/017_vendas_duplicadas.sql` (cancela, mantém a ligada ao agendamento / com descrição de verdade / mais antiga).
- **Sinal de agendamento (ex.: curso):** no extrato, "É sinal" (`lancarSinal` em `receber/actions.ts`) lança a entrada como "Sinal — <serviços>" ligada ao agendamento (categoria Curso se for curso). `ehSinal()` em `lib/agenda.ts`: no "Concluído" a tela mostra o sinal e cobra só o que falta; `marcarRealizado` não conta o sinal como a venda e grava `valor_total` = restante + sinal. A previsão de Contas a receber desconta o sinal.
- **Lembrete do extrato da Ton (Início, só admin):** `components/alerta-extrato.tsx` + `lib/extrato-alerta.ts`. Todo dia 15 e 30 (ou último dia do mês) mostra "Subir o extrato da Ton" até haver importação no dia do prazo ou depois (ou extrato cobrindo até a véspera); depois do prazo fica vermelho com os dias de atraso. Embaixo, as **pendências** do extrato (entradas do banco sem lançamento no caixa, sem repasse de cartão e não ignoradas) com total e botão "Resolver" → `/financeiro/receber?ext=faltam`.
- **Início:** botões "Registrar nova venda", "Agendar novo atendimento", "Lançar despesa" no topo (o lançamento saiu do Financeiro); agenda de hoje (toque abre o atendimento em `/agenda?a=id`); status exibido como Agendado/Confirmado/Concluído/Faltou/Cancelado (no banco `realizado` = Concluído).
- **Retorno de micro faz parte do pacote** (valor R$ 0).
- **"Registrar venda" é só para vendas** (Produto, Curso, Brinde, Outro; abre em Produto). Serviço NÃO é lançado ali: entra no caixa ao marcar Concluído na Agenda (evita lançar duas vezes). Lançamentos antigos de Serviço continuam editáveis no Financeiro.
- **Registrar venda:** o seletor se chama **"Venda"** e separa em seções: Serviços (por tipo), Produtos e Cursos — escolher produto/curso troca a categoria e preenche valor. Categoria Serviço tem seletor de serviços (vários, viram chips): descrição = nomes com " + " e valor = soma da tabela. Produto/serviço deixa o valor travado; a caixinha **"Valor diferenciado"** libera para digitar (mostra o preço de tabela). "+ Nova cliente" no campo cliente pede nome + WhatsApp (salvo na ficha se ela ainda não tinha número).
- **Vários produtos na mesma venda:** em "Registrar venda" (Produto, venda nova) o botão **"+ Adicionar outro produto"** (produto + quantidade + Tirar); valor = soma da tabela (ou "Valor diferenciado"). O servidor (`salvarLancamento`, campo `outros_produtos`) grava **um lançamento por produto** (mesma data, cliente e forma; valor dividido pelo preço de tabela, sobra de centavos no último) — o estoque baixa de cada um e a conciliação do extrato já soma lançamentos da mesma cliente.
- **Venda: observação e duas formas de pagamento** (venda nova em "Registrar venda", sem migração): campo **Observação** vai no fim da descrição (" — Obs: …"); **"Pagou com duas formas"** → 2ª forma (sem parcelado) + "quanto foi nela"; o servidor grava a 1ª parte normal (com o produto/estoque) e a 2ª como outro lançamento **sem produto**, descrição + `MARCA_SEGUNDA_FORMA` (" (2ª forma de pagamento)", `ehSegundaForma`/`descricaoLimpa` em `lib/financeiro.ts`); nos Resultados a 2ª parte não conta unidade/turma. No Concluído da agenda ainda não tem (pendência 4).
- **Checklist** (`/checklist`, migração 0013: `tarefas` + `tarefa_conclusoes`): Ana Jessica pede para Lilian e vice-versa (padrão = a outra pessoa). Etiquetas `clientes_ativos` / `novos_clientes` / `geral` (Studio); repetição única (prazo), diária ou semanal (dia da semana). Mini painel no topo (`components/checklist-painel.tsx`: feitas/total, pendentes, atrasadas, por pessoa, por etiqueta); card "Checklist do dia" no Início. Quem pediu, quem faz ou admin altera; "Tirar da lista" desativa. Cálculo em `lib/tarefas.ts` (`situacao`, `resumirChecklist`), leitura em `lib/tarefas-server.ts`.
- **Etiquetas na Agenda:** atendimentos mostram etiqueta **Nova** (primeira visita no studio) ou **Ativa**.
- **Padrão brasileiro (revisão final):** nunca usar `type="date"`/`type="time"` direto (seguem o idioma do celular: mm/dd e AM/PM). Usar `CampoData` (digita dd/mm/aaaa com barras automáticas, aceita dd/mm/aa, ícone abre o calendário do sistema; envia aaaa-mm-dd num hidden com o `name`) e `CampoHora` (hora : minuto em 24h, `compacto` para colunas estreitas) de `components/ui/campo-data.tsx`. `ValidacaoPtBR` (no layout raiz) traduz as mensagens nativas de validação ("Preencha este campo."). Números na tela com vírgula (eixo do gráfico "12,3 mil"). Páginas de erro em português (`(app)/error.tsx`, `global-error.tsx`).
- **Metas — dias de atendimento:** botões "Terça a sábado" (padrão) e "Terça a domingo" (`ESCALAS` em `lib/metas.ts`, `?dias=` + cookie `metas_dias`); a meta por dia, os dias restantes e o ritmo do gráfico usam só esses dias (não os horários da agenda).
- Exportação Excel: `src/app/(app)/financeiro/exportar/route.ts` (exceljs), abas Lançamentos e Resumo.
- **Cliente sem duplicar:** campo `CampoCliente` (`components/campo-cliente.tsx`) na venda e no agendamento: lista própria que abre embaixo do campo (o `<datalist>` não abria no iPhone), busca sem acento e por nome parecido (`lib/nomes.ts`: `normalizarNome`, `parecenca`, `nomeCombina`). Nome novo parecido com cadastro existente ("Jade" × "Jade Lima", "Gabriela Schoen" × "Gabrielle Schoene") mostra "É ela?" e só cadastra com "É outra pessoa" (`confirmar_nova=1`). O servidor confere de novo em `resolverCliente()` (`lib/clientes-server.ts`; também barra WhatsApp de outra cliente). Busca da lista de Clientes usa `nomeCombina`. Em Clientes, quadro "Possíveis cadastros repetidos" com **Juntar** (`juntar_clientes(fica, sai)`, migração 0014: move vendas, agendamentos, cupons, mensagens e tarefas e apaga o repetido) ou "São pessoas diferentes" (lembrado no aparelho); **"Ver e corrigir"** mostra só as duas fichas na lista (rola até elas) com faixa "Juntar" / corrigir nome no lápis / "Ver todas" (`soIds` em `clientes-lista.tsx`).
- **WhatsApp de cliente nova no agendamento:** só AVISA em vermelho quando falta (`CampoCliente exigirWhatsapp`), não trava — dá para salvar sem número. Número digitado errado (fora de 10–11 dígitos com DDD) continua sendo recusado. Na venda o aviso não aparece.
- **Origem no agendamento:** o antigo "Marcado por" virou **Origem** (lista `ORIGENS` em `lib/clientes.ts`; continua gravado em `agendamentos.marcado_por`) e preenche `clientes.origem` se estiver vazio.
- **Excel de clientes:** botão "Baixar Excel" em Clientes → `clientes/exportar/route.ts` (exceljs; uma linha por cliente com contato, status, origem, visitas, total gasto, ticket, última visita, último pagamento, próximo agendamento; datas e R$ como valores de verdade, filtro e cabeçalho fixo).
- **Nome da cliente editável:** lápis ao lado do nome em Clientes (`clientes/nome-cliente.tsx`) → `renomear_cliente(id, nome)` (migração 0015, security definer: troca também `lancamentos.cliente_nome`; recusa nome de outra cliente e sugere Juntar).
- **Serviço de modelo:** botão "Serviço de modelo" (admin; Configurações › Serviços e Produtos e serviços) lista os **tipos gerais** (um por categoria com serviço pago, nome amigável em `nomeGrupoModelo`: Micro labial, Micro sobrancelha, Lash, Design de sobrancelha, Limpeza de pele…) + campo "Outro" → `salvarModelos()` cria/reativa "Modelo — <tipo>" (categoria `Modelo`, preço 0, duração/retorno do maior serviço pago do grupo; outro = 60 min) e desativa os desmarcados. Preço 0 de modelo aparece como **"a combinar"** (`ehModelo`/`precoTexto` em `lib/configuracoes.ts`); no agendamento e no Concluído aparece aviso para digitar o valor combinado.
- **Lash Lifting R$ 120** (era 80): `aplicarCorrecoesDePreco()` em `lib/black-ls-server.ts` roda no Início (admin) e corrige tabela + agendamentos agendados/confirmados com item a R$ 80 (total recalculado); alternativa `supabase/dados/020_lash_lifting_120.sql`; seed 001 já com 120.
- **Black LS (28–30/11/2026):** 7 serviços na categoria `Black LS` (`supabase/dados/019_black_ls.sql`): Combo 1 Nanofios + Micro labial sem retoque R$ 689,90; Combo 2 Nanofios + Dermaplaning **ou** Lash lifting R$ 599,90 (um serviço por escolha); Combo 3 Brow lamination + Dermaplaning **ou** Lash lifting R$ 199,90; Nanofios R$ 489,90; Shadow R$ 349,90. Duração = soma das durações dos serviços existentes. Pagamento na Black: Pix/débito/crédito, a partir de R$ 150 em até 3x. **Sobe sozinha:** `garantirBlackLS()` (`lib/black-ls-server.ts`) roda no Início quando uma administradora abre a página até 30/11 e cria os serviços se ainda não existem (não mexe se já existem, mesmo desativados). **Sem quadro na tela** (a Marilia não quis o quadro preto no Início nem em Configurações): fica só nos serviços. **Depois de 30/11 a Marilia pede para tirar** — usar `desativarBlackLS` (em `configuracoes/servicos/actions.ts`) ou desativar automaticamente no Início (admin), como foi feito para subir. **Sem repetidos:** `garantirBlackLS` grava só os que faltam num pedido só e, a cada abertura do Início (admin), desativa serviços Black LS repetidos (mesmo nome; fica o mais antigo/ativo) — duas aberturas simultâneas tinham gravado em dobro. O SQL 019 continua como alternativa.
- **Serviços:** qualquer usuária ativa CADASTRA serviço novo (botão "Novo serviço" em Produtos e serviços › Serviços; policy da 0014); editar preço/duração de um existente continua só admin (Configurações → Serviços).
- **Sem `<datalist>`:** a lista do navegador só mostra opções que combinam com o que já está escrito (a seta "some" depois de escolher). Categoria de produto/serviço usa `CampoCategoria` (`components/campo-categoria.tsx`: lista com todas + "+ Nova categoria…"); cliente usa `CampoCliente`.
- **Formulários não resetam:** usar `<form onSubmit={semResetar(action)}>` (`lib/form.ts`), nunca `action={action}` — o React 19 limpa o formulário depois de cada envio e, num aviso/erro, a tela voltava com campos errados (horário 00:00, WhatsApp vazio) enquanto o estado guardava os antigos.
- **Lis — tira-dúvidas grátis (só admin)** (`/ajuda`, menu "Lis"): **sem IA** (decisão da Marilia: não usar IA paga). Respostas prontas em `src/lib/ajuda-faq.ts` (~40 perguntas sobre regras, definições, como fazer e o que a Ana ajusta × pedir à Marilia) + busca no navegador (`buscarFaq`, `parecidas`; `precisaDosDados` manda perguntas de números para "veja em Resultados/Financeiro/Clientes"). Não achou: sugere perguntas parecidas. **Ao mudar uma regra do sistema, atualizar a resposta em `ajuda-faq.ts`.** (A versão com IA — rota `/api/ajuda`, ferramentas de dados — existe no histórico do Git, PRs #42–#46, se um dia quiserem.)
- **PENDÊNCIAS pedidas pela Marilia (analisadas, fazer quando ela mandar):**
  1. Meta de dezembro: tirar Contador e Jocélia, Luz média R$ 350 — proposta: contas fixas com "vale a partir de / até" (não mexer no histórico de novembro).
  2. Aba "Fechamento do mês" no Financeiro: entradas reais (bruto/taxas/líquido), saídas reais (dia a dia × investimento × caução), resultado, previsto × realizado por conta fixa, conferências (contas não pagas, pendências do extrato), "Fechar mês" opcional (só registra, não trava).
  3. Exportar para Google Planilhas: recomendação = abrir o Excel no Planilhas; se quiser botão, conta de serviço do Google + pasta no Drive (só financeiro). Nunca link público (LGPD).
  4. Pagamento dividido (2+ formas): "Dividir o pagamento" no Concluído e no Registrar venda → lançamentos ligados (`grupo`), contar como 1 atendimento/visita/ticket; + campo observação (migração). Por enquanto: Concluído com a 1ª parte + venda "Outro" com a 2ª, explicando na descrição.
  5. Filtro **por mês** em Resultados (hoje só Desde/Até) e onde faltar no Financeiro (o Caixa já tem Mês).
  6. Tirar a Black LS da agenda (acabou 30/11) — `desativarBlackLS`.
- Variáveis de ambiente: ver `.env.example`.
- Antes de commitar: `npm run lint` e `npm run build`.
