import React from 'react';
import { useApp } from './context/AppContext';
import Header from './components/Header';
import BypassConsole from './components/BypassConsole';
import Login from './views/Login';
import Estabelecimento from './views/Estabelecimento';
import Professor from './views/Professor';
import Aluno from './views/Aluno';
import Master from './views/Master';

import Planos from './views/Planos';
import PwaInstallPrompt from './components/PwaInstallPrompt';

function App() {
  const {
    user,
    activeRole,
    virtualRoute,
    originalUser,
    revertToMaster,
    isLoading,
    isOnline,
    pendingSyncCount,
    isSyncingOffline,
    syncOfflineQueue
  } = useApp();

  if (isLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(circle at center, #111827 0%, #07090e 100%)',
        color: '#ffffff',
        fontFamily: 'Inter, sans-serif'
      }}>
        <div style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '28px'
        }}>
          {/* Brilho neon de fundo */}
          <div style={{
            position: 'absolute',
            width: '150px',
            height: '150px',
            background: 'radial-gradient(circle, rgba(139, 92, 246, 0.45) 0%, rgba(6, 182, 212, 0.2) 50%, transparent 70%)',
            borderRadius: '50%',
            filter: 'blur(16px)'
          }} />
          
          {/* Logo Fit Seven completa com cantos arredondados suaves para nunca cortar o texto */}
          <img 
            src="/fit-seven/assets/logo.jpg" 
            alt="Fit Seven" 
            style={{
              width: '128px',
              height: '128px',
              objectFit: 'contain',
              borderRadius: '24px',
              position: 'relative',
              zIndex: 1,
              boxShadow: '0 12px 35px rgba(0, 0, 0, 0.7), 0 0 25px rgba(139, 92, 246, 0.35)'
            }}
          />
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <div style={{
            width: '22px',
            height: '22px',
            border: '2.5px solid rgba(139, 92, 246, 0.25)',
            borderTopColor: '#8b5cf6',
            borderRadius: '50%',
            animation: 'appSpin 0.9s linear infinite'
          }} />
          <span style={{ 
            color: '#94a3b8', 
            fontSize: '0.92rem', 
            fontWeight: '600', 
            letterSpacing: '0.5px' 
          }}>
            Carregando ecossistema Fit Seven...
          </span>
        </div>

        <style>{`
          @keyframes appSpin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Se não estiver autenticado, exibe a tela de login com o prompt PWA
  if (!user) {
    return (
      <main style={styles.loginContainer}>
        <Login />
        <PwaInstallPrompt />
      </main>
    );
  }

  // Roteamento de acordo com o papel ativo (com suporte a bypass do Master)
  const renderView = () => {
    if (virtualRoute === '/planos') {
      return <Planos />;
    }
    switch (activeRole) {
      case 'estabelecimento':
        return <Estabelecimento />;
      case 'professor':
        return <Professor />;
      case 'aluno':
        return <Aluno />;
      case 'master':
        return <Master />;
      default:
        return (
          <div style={styles.errorState}>
            <h2>Erro de Roteamento</h2>
            <p>Perfil "{activeRole}" não reconhecido.</p>
          </div>
        );
    }
  };

  return (
    <div style={styles.layout}>
      {(!isOnline || pendingSyncCount > 0) && (
        <div style={{
          backgroundColor: !isOnline ? '#b45309' : '#0f766e',
          color: '#ffffff',
          padding: '8px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          fontSize: '0.82rem',
          fontWeight: '700',
          zIndex: 9999998
        }}>
          <span>
            {!isOnline
              ? `📡 Modo Offline: sua ficha salva em cache continua disponível.${pendingSyncCount > 0 ? ` (${pendingSyncCount} registro(s) aguardando conexão)` : ''}`
              : isSyncingOffline
                ? `🔄 Conexão restabelecida! Sincronizando ${pendingSyncCount} registro(s) feitos offline...`
                : `☁️ ${pendingSyncCount} registro(s) feitos offline prontos para sincronizar.`}
          </span>
          {isOnline && pendingSyncCount > 0 && !isSyncingOffline && (
            <button
              type="button"
              onClick={syncOfflineQueue}
              style={{
                backgroundColor: '#ffffff',
                color: '#0f766e',
                border: 'none',
                padding: '4px 10px',
                borderRadius: '6px',
                fontWeight: '800',
                fontSize: '0.76rem',
                cursor: 'pointer'
              }}
            >
              Sincronizar agora
            </button>
          )}
        </div>
      )}
      {originalUser && (
        <div style={styles.bypassBanner}>
          <span>🕵️ MODO VISUALIZAÇÃO: Você está acessando como <strong>{user?.name}</strong> ({user?.role?.toUpperCase()}).</span>
          <button onClick={revertToMaster} style={styles.revertBtn}>
            Voltar ao meu Painel {originalUser?.role === 'professor' ? '(Professor)' : '(Master)'}
          </button>
        </div>
      )}
      <div style={styles.container}>
        <Header />
        
        <main style={styles.mainContent}>
          {renderView()}
        </main>
      </div>

      {/* Console de bypass flutuante do perfil MASTER */}
      <BypassConsole />

      {/* Prompt / Modal Inteligente de Instalação PWA */}
      <PwaInstallPrompt />
    </div>
  );
}

const styles = {
  bypassBanner: {
    backgroundColor: '#eab308',
    color: '#000000',
    padding: '10px 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.9rem',
    fontWeight: '700',
    boxShadow: 'var(--shadow-md)',
    zIndex: 9999999,
  },
  revertBtn: {
    backgroundColor: '#000000',
    color: '#ffffff',
    border: 'none',
    padding: '6px 12px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: '700',
    transition: 'opacity 0.2s',
  },
  loginContainer: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'radial-gradient(circle at 10% 20%, rgba(139, 92, 246, 0.15) 0%, transparent 40%), radial-gradient(circle at 90% 80%, rgba(6, 182, 212, 0.15) 0%, transparent 40%)',
  },
  layout: {
    minHeight: '100vh',
    background: 'radial-gradient(circle at 0% 0%, rgba(139, 92, 246, 0.05) 0%, transparent 35%), radial-gradient(circle at 100% 100%, rgba(6, 182, 212, 0.05) 0%, transparent 35%)',
    display: 'flex',
    flexDirection: 'column',
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    width: '100%',
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  mainContent: {
    padding: '8px 16px 140px 16px',
    flex: 1,
  },
  errorState: {
    padding: '40px',
    textAlign: 'center',
    borderRadius: 'var(--radius-lg)',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
  }
};

export default App;
