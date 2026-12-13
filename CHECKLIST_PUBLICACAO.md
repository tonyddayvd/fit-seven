# Checklist de Publicação — FIT SEVEN

Guia de 1 página para publicar com segurança em **https://tonyddayvd.github.io/fit-seven/** (branch `gh-pages`, custo zero via GitHub Pages + Supabase plano gratuito).

---

## 1. Pré-Publicação e Build Local
- [ ] Conferir alterações pendentes com `git status` e `git diff --stat`.
- [ ] **Segurança:** Confirmar que **nenhuma senha ou segredo novo** foi colocado em arquivo versionado (`git status` sem `.env.local` ou arquivos de credenciais).
- [ ] Conferir se a versão do cache do Service Worker em `public/sw.js` (`CACHE_NAME`) foi incrementada quando houver mudança de interface.
- [ ] Executar `npm run build` na raiz do projeto e confirmar saída sem erros (`dist/` gerado).

## 2. Commit, Push e Publicação (`gh-pages`)
- [ ] Commitar alterações na branch `master` com mensagem clara.
- [ ] Enviar para o remoto com `git push origin master`.
- [ ] Confirmar que o workflow `.github/workflows/deploy.yml` concluiu o deploy na branch `gh-pages` (ou sincronizar `gh-pages` se o Actions falhar).
- [ ] Abrir **https://tonyddayvd.github.io/fit-seven/** em aba anônima / hard reload (`Ctrl+Shift+R`) para evitar cache antigo do PWA.

## 3. Validação Ao Vivo — 4 Perfis (Somente Testes Não Destrutivos)
> Usar exclusivamente as **contas de teste dedicadas (QA)** descritas na documentação do projeto. Nunca alterar ou apagar dados reais de alunos/professores e nunca disparar WhatsApp real ou cobrança.

### Login Direto (4 Perfis)
- [ ] Login direto como **Master (Teste)** funciona e abre o painel Master.
- [ ] Login direto como **Academia / Estabelecimento (Teste)** funciona e abre o painel da Academia.
- [ ] Login direto como **Professor (Teste)** funciona e abre o painel do Professor.
- [ ] Login direto como **Aluno (Teste)** funciona e abre o painel do Aluno (sem travar no modal de troca de senha).

### Painel Master
- [ ] **Simulador Multi-Tenant (escudo flutuante):** alterna entre Master, Academia, Professor e Aluno e volta com *Resetar Bypass*.
- [ ] **Acessar como... (olho):** abre o perfil de um usuário de teste com banner amarelo no topo e retorna ao painel Master.
- [ ] **Transferência de vínculo:** modal abre e exibe opções corretamente (fechar sem transferir aluno real).
- [ ] **Convite:** botão de convite gera link corretamente (fechar sem enviar WhatsApp real).

### Painel Professor
- [ ] **Alternador "Modo Aluno (Meu Treino)"** aparece no topo (barra do painel e cabeçalho) e alterna corretamente entre visão Aluno e visão Professor.
- [ ] **Botão "Ver como Aluno" (olho)** aparece na tabela de alunos e abre a tela do aluno com banner de retorno ao Professor.
- [ ] **Contador de vagas (`Vagas Utilizadas`):** reflete corretamente a quantidade de alunos ativos sobre o limite do plano (ex.: `1 / 10` com 1 aluno ativo).
- [ ] **Última Atividade & Feedbacks no CRM:** tabela e cartão do aluno exibem "Último treino em" (com alerta para inativos), última avaliação/fotos e resumo de feedbacks (`Fácil / OK / Difícil`).
- [ ] **Relatórios & FAQ:** aba `Relatórios` exibe KPIs, tabela consolidada e exportação CSV/texto no navegador; aba `FAQ / Ajuda` responde buscas e acordeão.
- [ ] **Prescrição:** bloqueia salvar/publicar exercício sem nome válido (ex.: vazio ou `"Outro"`) ou sem séries/repetições.

### Painel Aluno
- [ ] **Ficha de Treinos & Feedback:** exibe exercícios válidos sem cards vazios/quebrados e permite marcar `Fácil / OK / Difícil` por exercício.
- [ ] **Rotina Guiada & Voz da Assistente:** botão abre sequência `Aquecimento → Treino → Alongamento`; seletor de voz exibe voz automática pt-BR, "Ouvir teste", velocidade/tom salvos no aparelho e contagens inicial/final pontuais sem sobreposição.
- [ ] **Aba Contador & FAQ:** `Contador` exibe temporizador/cronômetro funcional com presets; `FAQ / Ajuda` exibe dúvidas filtráveis.
- [ ] **Modal de Vídeo:** carrega o vídeo do exercício **ou** exibe fallback claro com botão para abrir em nova aba (nunca tela preta sem opção).
- [ ] **Offline PWA:** após um primeiro acesso online, ficha permanece legível sem internet com aviso de modo offline no topo e sincronização ao reconectar.

## 4. Aprovação e Registro
- [ ] Registrar o hash do commit publicado e quaisquer pendências encontradas.
- [ ] Caso haja falha em produção, reverter o commit com `git revert <hash>` e republicar na `master`.
