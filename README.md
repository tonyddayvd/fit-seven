# FIT SEVEN — Plataforma de Treinos & Avaliação Física

Aplicação web progressiva (PWA) multi-tenant para gestão de academias, professores/personais e alunos, com prescrição de treinos por divisão (splits A–E), avaliação física/anamnese, acompanhamento de evolução, assistente de séries por voz, temporizador de descanso e vídeos de execução.

* **Endereço público (produção):** https://tonyddayvd.github.io/fit-seven/
* **Checklist de publicação:** [CHECKLIST_PUBLICACAO.md](./CHECKLIST_PUBLICACAO.md)

---

## Tecnologias (Custo Zero)

* **Frontend:** React 18 + Vite 5 (`base: '/fit-seven/'`)
* **Ícones:** `lucide-react`
* **PWA:** `public/manifest.json` + Service Worker em `public/sw.js`
* **Backend / Banco de Dados:** Supabase (plano gratuito) via `@supabase/supabase-js`
* **Hospedagem / Deploy:** GitHub Pages (branch `gh-pages`) via GitHub Actions (`.github/workflows/deploy.yml`)

---

## Como Rodar Localmente

Pré-requisitos: Node.js 20+ e npm.

```bash
# 1. Instalar dependências
npm install

# 2. Subir servidor de desenvolvimento
npm run dev

# 3. Gerar build de produção (pasta dist/)
npm run build

# 4. Pré-visualizar o build localmente
npm run preview
```

Variáveis de ambiente públicas do cliente Supabase ficam em `.env` (`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`). **Nunca salve senhas de usuários em arquivos versionados.**

---

## Como Publicar (`gh-pages`)

1. Execute todos os itens de pré-publicação do [CHECKLIST_PUBLICACAO.md](./CHECKLIST_PUBLICACAO.md), incluindo `npm run build` sem erros.
2. Se houver alterações de interface ou assets, incremente `CACHE_NAME` em `public/sw.js`.
3. Faça commit e envie para a branch `master`:
   ```bash
   git add <arquivos>
   git commit -m "descrição clara da mudança"
   git push origin master
   ```
4. O workflow `.github/workflows/deploy.yml` instala as dependências, executa `npm run build` e publica automaticamente a pasta `dist/` na branch `gh-pages`.
5. Após o deploy concluir, abra https://tonyddayvd.github.io/fit-seven/ em aba anônima ou com hard reload (`Ctrl+Shift+R`) e conclua a validação dos 4 perfis do checklist.

---

## Onde Estão os Dados

Os dados são armazenados no **Supabase** (configurado em `src/context/AppContext.jsx`), com cache auxiliar em `localStorage` do navegador:

* **`tenants`**: academias e espaços de professores independentes (`id`, `nome`, `subdomain`, `plano`, `limite_alunos`).
* **`users`**: contas de todos os perfis (`id`, `tenant_id`, `role`, `plano_vip` e metadados no campo JSONB `dados_pessoais`).
* **`treinos_html`**: fichas de treino e exercícios por aluno (`user_id`, `html_content` contendo JSON com `exercises`, `finishedSplits`, `isVip`, `vipHtml` e `status`).
* **`avaliacoes`**: avaliações físicas, anamneses, registros de sessões concluídas e reports de bugs (`medidas` em JSONB).

---

## Perfis da Plataforma

O roteamento por perfil está em `src/App.jsx`:

1. **`master` (`src/views/Master.jsx`)**: gestão global de academias, professores, alunos, transferências de vínculo, vídeo tutorial de medidas, Simulador Multi-Tenant (`BypassConsole`) e acesso em modo visualização (`Acessar como...`).
2. **`estabelecimento` (`src/views/Estabelecimento.jsx`)**: painel da academia para acompanhamento de professores, alunos e indicadores do tenant.
3. **`professor` (`src/views/Professor.jsx`)**: gestão de alunos e vagas, coluna e dossiê de **Última Atividade**, resumo de feedbacks por exercício (`Fácil/OK/Difícil`), convites, anamnese/avaliação, Studio de Prescrição, Revisão IA, aba **Relatórios** com exportação CSV/texto no navegador, aba **FAQ / Ajuda**, modo **"Ver como Aluno"** na tabela e alternador **"Modo Aluno (Meu Treino)"** no topo.
4. **`aluno` (`src/views/Aluno.jsx`)**: ficha de treinos por split com feedback por exercício (`Fácil/OK/Difícil`), **Rotina Guiada Completa** (`Aquecimento → Treino → Alongamento`), assistente de série (voz + cadência), aba **Contador** (descanso regressivo, cronômetro livre e contador de séries), modal de vídeos com fallback para nova aba, aba **FAQ / Ajuda**, modo **Offline PWA** com cache local e fila de sincronização, medidas, evolução e financeiro.

---

## Como Avaliar com as Contas de Teste (QA)

Para avaliações e testes não destrutivos, existem **4 contas de teste dedicadas e isoladas** no tenant `t_qa_demo` (**Academia QA Demo (Teste)**), separadas dos dados reais de produção e configuradas com `isTestAccount: true` e `primeiroAcesso: false` (não disparam troca obrigatória de senha):

| Perfil | Identificação da Conta | Usuário (E-mail) | Tenant |
| :--- | :--- | :--- | :--- |
| **Master** | `QA Master (Teste)` (`u_qa_master`) | `qa.master@fitseven.test` | `master` |
| **Academia** | `QA Academia (Teste)` (`u_qa_academia`) | `qa.academia@fitseven.test` | `t_qa_demo` |
| **Professor** | `QA Professor (Teste)` (`u_qa_professor`) | `qa.professor@fitseven.test` | `t_qa_demo` |
| **Aluno** | `QA Aluno (Teste)` (`u_qa_aluno`) | `qa.aluno@fitseven.test` | `t_qa_demo` |

* **Onde fica a senha:** Por segurança, nenhuma senha das contas QA é armazenada em arquivos versionados do Git. A senha de avaliação fica salva apenas localmente no arquivo não versionado `.env.local` (ignorado pelo `.gitignore` via `*.local`) na máquina do administrador/cofre de credenciais do projeto.
* **Regras de avaliação segura:** Ao testar em produção, utilize apenas as contas QA acima; não apague registros, não transfira nem altere alunos reais, não dispare mensagens de WhatsApp reais e não gere cobranças.
