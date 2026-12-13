import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Search } from 'lucide-react';

const FAQ_ITEMS_ALUNO = [
  {
    id: 'a1',
    categoria: 'Acesso',
    pergunta: 'Como entro no aplicativo FIT SEVEN?',
    resposta: 'Na tela inicial, informe seu e-mail cadastrado ou seu CPF (com ou sem pontos) e sua senha. Se você tiver mais de um perfil no mesmo CPF, o app mostrará uma tela para escolher qual perfil deseja abrir.'
  },
  {
    id: 'a2',
    categoria: 'Acesso',
    pergunta: 'Esqueci minha senha ou quero trocar de senha. Como faço?',
    resposta: 'Na tela de login, toque em "Esqueci minha senha" e informe seu CPF junto com um dado de confirmação (data de nascimento, e-mail ou WhatsApp) para definir uma nova senha imediatamente, sem depender de e-mail.'
  },
  {
    id: 'a3',
    categoria: 'Treinos',
    pergunta: 'Onde vejo meu treino do dia e como registro cada exercício?',
    resposta: 'Abra a aba "Treinos", selecione a divisão do dia (Treino A, B, C...) e informe suas séries e carga em cada exercício. Você pode marcar a percepção de esforço (Fácil, OK ou Difícil) e tocar em "Concluído" ou "Pular". Ao terminar todos, toque em "Finalizar e Enviar Treino".'
  },
  {
    id: 'a4',
    categoria: 'Treinos',
    pergunta: 'Como funciona a Rotina Guiada Completa?',
    resposta: 'Na aba "Treinos", toque em "Rotina Guiada (Aquecimento → Treino → Alongamento)". O app conduz você etapa por etapa com temporizador, botões de Avançar/Voltar e aviso por voz opcional (funciona 100% por toque caso o celular esteja no silencioso).'
  },
  {
    id: 'a5',
    categoria: 'Treinos',
    pergunta: 'Para que serve o feedback Fácil / OK / Difícil em cada exercício?',
    resposta: 'Ele mostra ao seu professor como você sentiu a carga e o esforço naquele exercício. Assim o treinador consegue ajustar peso, volume ou descanso nas próximas atualizações da sua ficha.'
  },
  {
    id: 'a6',
    categoria: 'Ferramentas',
    pergunta: 'Como usar a aba Contador (temporizador de descanso)?',
    resposta: 'Toque na aba "Contador" no menu. Escolha entre "Descanso (Regressivo)" ou "Cronômetro Livre", selecione um tempo rápido (30s, 45s, 60s, 90s, 2 min ou 3 min) e clique em Iniciar. Você também pode ativar/desativar o aviso por voz e contar suas séries concluídas.'
  },
  {
    id: 'a7',
    categoria: 'Vídeos',
    pergunta: 'O vídeo de execução não carregou dentro do app. O que faço?',
    resposta: 'Toque em "Vídeo" no card do exercício. Caso o navegador ou o site de origem bloqueie a reprodução embutida, use o botão "Abrir vídeo em nova aba" exibido logo abaixo do player (ou no aviso central).'
  },
  {
    id: 'a8',
    categoria: 'Offline',
    pergunta: 'Consigo ver meu treino se a academia estiver sem internet?',
    resposta: 'Sim! Depois do primeiro acesso conectado, sua ficha fica salva em cache no aparelho. Se ficar offline, um aviso aparece no topo e você continua vendo seu treino; ao voltar a conexão, os registros feitos offline são sincronizados automaticamente.'
  },
  {
    id: 'a9',
    categoria: 'Professor',
    pergunta: 'Como falo com meu professor ou envio minhas medidas?',
    resposta: 'Toque no cartão "Meu Treinador" no topo da tela para ver perfil, vídeos e contato do professor. Para enviar peso, altura, circunferências e objetivos, acesse a aba "Medidas".'
  }
];

const FAQ_ITEMS_PROFESSOR = [
  {
    id: 'p1',
    categoria: 'Alunos & CRM',
    pergunta: 'Como acompanho quem está sem treinar recentemente?',
    resposta: 'Na tabela "Meus Alunos" e na aba "Relatórios", a coluna "Última Atividade" exibe a data do último treino e destaca visualmente em alerta os alunos sem atividade recente (7 dias ou mais ou sem registro).'
  },
  {
    id: 'p2',
    categoria: 'Alunos & CRM',
    pergunta: 'Onde vejo os feedbacks (Fácil / OK / Difícil) dos meus alunos?',
    resposta: 'Abra o botão "Cartão" do aluno e acesse a aba "Treinos" (há um resumo no topo com contagem de Fácil, OK e Difícil e os últimos relatos), ou consulte o consolidado de todos os alunos na aba "Relatórios".'
  },
  {
    id: 'p3',
    categoria: 'Visualização',
    pergunta: 'Como testo o app como se fosse um aluno ou faço meu próprio treino?',
    resposta: 'Para ver exatamente o que um aluno específico enxerga, clique em "Ver como Aluno" (ícone de olho) na linha dele e retorne pelo banner amarelo no topo. Para usar o app para os seus próprios treinos, clique em "Modo Aluno (Meu Treino)" no cabeçalho.'
  },
  {
    id: 'p4',
    categoria: 'Prescrição',
    pergunta: 'Por que o sistema bloqueia salvar um exercício sem nome ou chamado "Outro"?',
    resposta: 'Para evitar cards vazios na ficha do aluno, todo exercício publicado precisa ter um nome válido (mínimo 2 letras, sem nomes genéricos como "Outro") e o campo "Séries & Reps" preenchido.'
  },
  {
    id: 'p5',
    categoria: 'Relatórios',
    pergunta: 'Como exporto os dados de atividade e feedbacks dos meus alunos?',
    resposta: 'Acesse a aba "Relatórios" no seu painel. Lá você pode baixar uma planilha aberta (.CSV compatível com Excel, LibreOffice e Google Sheets) ou copiar um resumo em texto — tudo gerado direto no navegador, sem custo adicional.'
  },
  {
    id: 'p6',
    categoria: 'Vagas & Convite',
    pergunta: 'Como funciona a contagem de vagas e o convite de alunos?',
    resposta: 'O indicador "Vagas Utilizadas" contabiliza todos os seus alunos ativos sobre o limite do seu plano. Use "Pré-Cadastrar Novo Aluno" ou "Convite WhatsApp" para gerar o link direto de ativação.'
  }
];

const FaqSection = ({ role = 'aluno' }) => {
  const [search, setSearch] = useState('');
  const [audience, setAudience] = useState(role === 'professor' ? 'professor' : 'aluno');
  const [openId, setOpenId] = useState(role === 'professor' ? 'p1' : 'a1');

  const items = audience === 'professor'
    ? FAQ_ITEMS_PROFESSOR
    : audience === 'todos'
      ? [...FAQ_ITEMS_ALUNO, ...FAQ_ITEMS_PROFESSOR]
      : FAQ_ITEMS_ALUNO;

  const filtered = items.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      item.pergunta.toLowerCase().includes(q) ||
      item.resposta.toLowerCase().includes(q) ||
      item.categoria.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ width: '100%', maxWidth: '820px', margin: '0 auto', textAlign: 'left' }} className="animate-fade-in">
      <div style={{
        padding: '20px',
        borderRadius: '16px',
        backgroundColor: 'var(--bg-secondary)',
        border: '1px solid var(--border-color)',
        marginBottom: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
          <HelpCircle size={22} color="var(--primary)" />
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-primary)' }}>
            Central de Dúvidas Frequentes (FAQ)
          </h3>
        </div>
        <p style={{ margin: '0 0 14px 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
          Guia rápido para usar o FIT SEVEN no dia a dia. Toque em uma pergunta para ver a resposta.
        </p>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {[
            { id: 'aluno', label: '🏋️ Dúvidas do Aluno' },
            { id: 'professor', label: '👨‍🏫 Dúvidas do Professor' },
            { id: 'todos', label: '📚 Ver Todas' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAudience(tab.id)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: `1px solid ${audience === tab.id ? 'var(--primary)' : 'var(--border-color)'}`,
                backgroundColor: audience === tab.id ? 'rgba(139, 92, 246, 0.16)' : 'var(--bg-tertiary)',
                color: audience === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
                fontWeight: '700',
                fontSize: '0.8rem',
                cursor: 'pointer'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search size={15} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar dúvida (ex: senha, contador, vídeo, offline, relatório)..."
            style={{
              width: '100%',
              padding: '10px 12px 10px 36px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-tertiary)',
              color: 'var(--text-primary)',
              fontSize: '0.86rem'
            }}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {filtered.length === 0 ? (
          <div style={{
            padding: '24px',
            borderRadius: '12px',
            backgroundColor: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            textAlign: 'center',
            color: 'var(--text-secondary)',
            fontSize: '0.88rem'
          }}>
            Nenhuma dúvida encontrada para "{search}". Tente outro termo ou clique em "Ver Todas".
          </div>
        ) : (
          filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                style={{
                  borderRadius: '12px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: `1px solid ${isOpen ? 'var(--primary)' : 'var(--border-color)'}`,
                  overflow: 'hidden',
                  transition: 'border-color 0.2s'
                }}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  style={{
                    width: '100%',
                    padding: '14px 16px',
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    color: 'var(--text-primary)'
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{
                      fontSize: '0.68rem',
                      fontWeight: '800',
                      textTransform: 'uppercase',
                      color: 'var(--primary)',
                      letterSpacing: '0.5px'
                    }}>
                      {item.categoria}
                    </span>
                    <strong style={{ fontSize: '0.92rem', lineHeight: '1.35' }}>{item.pergunta}</strong>
                  </div>
                  {isOpen ? <ChevronUp size={18} color="var(--primary)" /> : <ChevronDown size={18} color="var(--text-secondary)" />}
                </button>
                {isOpen && (
                  <div style={{
                    padding: '0 16px 15px 16px',
                    fontSize: '0.86rem',
                    lineHeight: '1.55',
                    color: 'var(--text-secondary)',
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '12px'
                  }}>
                    {item.resposta}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default FaqSection;
