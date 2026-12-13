import React, { useState, useEffect } from 'react';
import { Volume2, VolumeX, RefreshCw, Sparkles, Play } from 'lucide-react';
import {
  DEFAULT_VOICE_PREFS,
  isSpeechSupported,
  loadVoicePrefs,
  saveVoicePrefs,
  subscribeVoices,
  resolveActiveVoice,
  getVoiceQualityTag,
  getSampleTestPhrase,
  speakSmart,
  stopSpeaking
} from '../utils/voiceCoach';

const VoiceSettingsPanel = ({ userName = '', compact = false, onPrefsChange = null }) => {
  const [prefs, setPrefs] = useState(() => loadVoicePrefs());
  const [voices, setVoices] = useState([]);
  const [lastPreviewText, setLastPreviewText] = useState('');
  const supported = isSpeechSupported();

  useEffect(() => {
    if (!supported) return;
    const unsubscribe = subscribeVoices((list) => {
      setVoices([...list]);
    });
    return unsubscribe;
  }, [supported]);

  const { voice: activeVoice, autoBest, ranked } = resolveActiveVoice(prefs, voices);

  const updatePref = (patch) => {
    const next = saveVoicePrefs(patch);
    setPrefs(next);
    if (onPrefsChange) onPrefsChange(next);
  };

  const handleTestVoice = () => {
    const sample = getSampleTestPhrase(userName);
    setLastPreviewText(sample);
    speakSmart(sample, {
      priority: 'critical',
      overridePrefs: { ...prefs, enabled: true },
      force: true
    });
  };

  const handleResetDefaults = () => {
    stopSpeaking();
    const next = saveVoicePrefs({ ...DEFAULT_VOICE_PREFS });
    setPrefs(next);
    if (onPrefsChange) onPrefsChange(next);
  };

  if (!supported) {
    return (
      <div style={{
        padding: '12px',
        borderRadius: '10px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        fontSize: '0.8rem',
        color: 'var(--text-secondary)'
      }}>
        Este navegador não oferece síntese de voz nativa (Web Speech API). Todos os recursos do treino funcionam normalmente por toque.
      </div>
    );
  }

  return (
    <div style={{
      padding: compact ? '12px' : '16px',
      borderRadius: '14px',
      backgroundColor: 'var(--bg-secondary)',
      border: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      textAlign: 'left'
    }}>
      {/* Cabeçalho + Toggle Voz */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Sparkles size={16} color="var(--primary)" />
          <strong style={{ fontSize: compact ? '0.86rem' : '0.95rem', color: 'var(--text-primary)' }}>
            Voz da Assistente (Gratuita do Aparelho)
          </strong>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextEnabled = !prefs.enabled;
            if (!nextEnabled) stopSpeaking();
            updatePref({ enabled: nextEnabled });
          }}
          style={{
            padding: '5px 10px',
            borderRadius: '8px',
            border: `1px solid ${prefs.enabled ? 'var(--primary)' : 'var(--border-color)'}`,
            backgroundColor: prefs.enabled ? 'rgba(139, 92, 246, 0.16)' : 'var(--bg-tertiary)',
            color: prefs.enabled ? 'var(--primary)' : 'var(--text-secondary)',
            fontSize: '0.76rem',
            fontWeight: '700',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px'
          }}
        >
          {prefs.enabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          <span>{prefs.enabled ? 'Voz Ativada' : 'Voz Silenciada'}</span>
        </button>
      </div>

      {/* Voz escolhida automaticamente */}
      <div style={{
        padding: '9px 11px',
        borderRadius: '10px',
        backgroundColor: 'var(--bg-tertiary)',
        border: '1px solid var(--border-color)',
        fontSize: '0.77rem',
        color: 'var(--text-secondary)'
      }}>
        <div>
          <strong>Voz automática recomendada:</strong>{' '}
          <span style={{ color: 'var(--text-primary)', fontWeight: '700' }}>
            {autoBest ? `${autoBest.name} (${autoBest.lang})` : 'Padrão do navegador (carregando vozes pt-BR...)'}
          </span>
          {autoBest && (
            <span style={{
              marginLeft: '6px',
              padding: '1px 7px',
              borderRadius: '99px',
              fontSize: '0.68rem',
              fontWeight: '800',
              backgroundColor: 'rgba(16, 185, 129, 0.14)',
              color: '#10b981'
            }}>
              {getVoiceQualityTag(autoBest)}
            </span>
          )}
        </div>
        {prefs.voiceURI !== 'auto' && activeVoice && (
          <div style={{ marginTop: '4px', color: 'var(--primary)', fontWeight: '600' }}>
            Em uso agora (sua escolha): {activeVoice.name}
          </div>
        )}
      </div>

      {/* Seletor de Vozes pt disponíveis no aparelho */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <label style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
          Escolher voz em Português ({ranked.length} encontrada{ranked.length === 1 ? '' : 's'} neste aparelho):
        </label>
        <select
          value={prefs.voiceURI}
          onChange={(e) => updatePref({ voiceURI: e.target.value })}
          style={{
            width: '100%',
            padding: '9px 10px',
            borderRadius: '8px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-primary)',
            fontSize: '0.82rem',
            cursor: 'pointer'
          }}
        >
          <option value="auto">
            ✨ Automática (Melhor voz feminina pt-BR{autoBest ? `: ${autoBest.name}` : ''})
          </option>
          {ranked.map((item) => (
            <option key={item.voice.voiceURI} value={item.voice.voiceURI}>
              {item.voice.name} ({item.voice.lang}) — {item.qualityTag}
            </option>
          ))}
        </select>
      </div>

      {/* Sliders de Velocidade e Tom */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            <span>Velocidade (ritmo)</span>
            <strong style={{ color: 'var(--text-primary)' }}>{prefs.rate.toFixed(2)}x</strong>
          </div>
          <input
            type="range"
            min="0.75"
            max="1.20"
            step="0.02"
            value={prefs.rate}
            onChange={(e) => updatePref({ rate: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            <span>Tom (suavidade)</span>
            <strong style={{ color: 'var(--text-primary)' }}>{prefs.pitch.toFixed(2)}</strong>
          </div>
          <input
            type="range"
            min="0.85"
            max="1.20"
            step="0.02"
            value={prefs.pitch}
            onChange={(e) => updatePref({ pitch: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: 'var(--primary)', cursor: 'pointer' }}
          />
        </div>
      </div>

      {/* Ações: Ouvir teste + Restaurar padrão */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleTestVoice}
          className="btn-primary"
          style={{
            flex: '1 1 160px',
            padding: '9px 14px',
            borderRadius: '10px',
            border: 'none',
            backgroundColor: 'var(--primary)',
            color: '#ffffff',
            fontWeight: '800',
            fontSize: '0.82rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          <Play size={14} /> Ouvir teste
        </button>

        <button
          type="button"
          onClick={handleResetDefaults}
          style={{
            padding: '9px 12px',
            borderRadius: '10px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--text-secondary)',
            fontWeight: '700',
            fontSize: '0.78rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px'
          }}
        >
          <RefreshCw size={13} /> Padrão natural
        </button>
      </div>

      {lastPreviewText && (
        <div style={{
          fontSize: '0.75rem',
          color: 'var(--text-muted)',
          backgroundColor: 'var(--bg-tertiary)',
          padding: '7px 10px',
          borderRadius: '8px',
          fontStyle: 'italic'
        }}>
          💬 "{lastPreviewText}"
        </div>
      )}

      <p style={{ margin: 0, fontSize: '0.71rem', color: 'var(--text-muted)', lineHeight: '1.35' }}>
        Dica: a qualidade final depende das vozes instaladas no celular ou navegador (vozes Google no Android e Microsoft Natural no Windows/Edge soam bem mais fluidas). Suas escolhas ficam salvas neste aparelho.
      </p>
    </div>
  );
};

export default VoiceSettingsPanel;
