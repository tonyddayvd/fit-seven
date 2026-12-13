import React, { useState, useEffect, useMemo } from 'react';
import { Play, Pause, RefreshCw, ChevronLeft, ChevronRight, Volume2, VolumeX, Check, X, Sparkles, Timer } from 'lucide-react';
import { FEEDBACK_LEVEL_META } from '../utils/studentAnalytics';

const WARMUP_STEPS = [
  {
    id: 'warmup_1',
    phase: 'aquecimento',
    phaseLabel: 'Aquecimento',
    title: 'Mobilidade Articular (Ombros, Quadril e Tornozelos)',
    subtitle: 'Movimentos leves e controlados para lubrificar as articulações antes da carga.',
    durationSec: 90
  },
  {
    id: 'warmup_2',
    phase: 'aquecimento',
    phaseLabel: 'Aquecimento',
    title: 'Ativação Cardio Leve (Polichinelo ou Marcha Estacionária)',
    subtitle: 'Eleve gradualmente os batimentos sem fadigar a musculatura principal.',
    durationSec: 90
  }
];

const COOLDOWN_STEPS = [
  {
    id: 'cooldown_1',
    phase: 'alongamento',
    phaseLabel: 'Alongamento',
    title: 'Alongamento dos Músculos Trabalhados',
    subtitle: 'Segure cada posição por 25 a 30 segundos sem dor, mantendo respiração profunda.',
    durationSec: 90
  },
  {
    id: 'cooldown_2',
    phase: 'alongamento',
    phaseLabel: 'Alongamento',
    title: 'Respiração de Volta à Calma',
    subtitle: 'Inspire pelo nariz por 4 segundos e solte devagar pela boca por 6 segundos.',
    durationSec: 60
  }
];

const formatSec = (sec) => {
  const safe = Math.max(0, Number(sec) || 0);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};

const GuidedRoutineModal = ({
  isOpen,
  onClose,
  splitLabel = 'A',
  exercises = [],
  speakText,
  playBeep,
  onSetExerciseFeedback,
  onQuickCompleteExercise
}) => {
  const steps = useMemo(() => {
    const mainSteps = (exercises || []).map((ex, idx) => ({
      id: `ex_step_${ex.id || idx}`,
      phase: 'treino',
      phaseLabel: `Treino ${splitLabel} (${idx + 1}/${exercises.length})`,
      title: ex.name || `Exercício ${idx + 1}`,
      subtitle: `${ex.category || 'Geral'} • Meta: ${ex.reps || 'Conforme orientação'} • Carga: ${ex.load || 'Carga livre'}`,
      durationSec: 60,
      exercise: ex
    }));
    return [...WARMUP_STEPS, ...mainSteps, ...COOLDOWN_STEPS];
  }, [exercises, splitLabel]);

  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(steps[0]?.durationSec || 60);
  const [isRunning, setIsRunning] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const [isRestSubMode, setIsRestSubMode] = useState(false);

  const currentStep = steps[stepIndex] || steps[0];

  useEffect(() => {
    if (!isOpen) {
      setIsRunning(false);
      return;
    }
    setStepIndex(0);
    setSecondsLeft(steps[0]?.durationSec || 60);
    setIsRunning(false);
    setIsRestSubMode(false);
  }, [isOpen, splitLabel]);

  useEffect(() => {
    if (!isOpen || !currentStep) return;
    setIsRunning(false);
    setIsRestSubMode(false);
    setSecondsLeft(currentStep.durationSec || 60);
    if (voiceOn && speakText) {
      speakText(`${currentStep.phaseLabel}: ${currentStep.title}.`);
    }
  }, [stepIndex]);

  useEffect(() => {
    if (!isOpen || !isRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          if (playBeep) playBeep(880, 0.15);
          if (voiceOn && speakText) {
            speakText(isRestSubMode ? 'Descanso concluído! Pode iniciar a próxima série.' : 'Tempo da etapa concluído! Toque em avançar quando estiver pronto.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isOpen, isRunning, voiceOn, isRestSubMode]);

  if (!isOpen || !currentStep) return null;

  const phaseColor = currentStep.phase === 'aquecimento'
    ? '#f59e0b'
    : currentStep.phase === 'alongamento'
      ? '#10b981'
      : 'var(--primary)';

  const liveExercise = currentStep.exercise
    ? (exercises.find((e) => e.id === currentStep.exercise.id) || currentStep.exercise)
    : null;

  const progressPct = Math.round(((stepIndex + 1) / steps.length) * 100);

  const handleGoPrev = () => {
    if (stepIndex > 0) setStepIndex((i) => i - 1);
  };

  const handleGoNext = () => {
    if (stepIndex < steps.length - 1) {
      setStepIndex((i) => i + 1);
    } else {
      if (voiceOn && speakText) {
        speakText('Parabéns! Você concluiu toda a rotina guiada de hoje.');
      }
      onClose();
    }
  };

  const handleStartRest = (sec) => {
    setIsRestSubMode(true);
    setSecondsLeft(sec);
    setIsRunning(true);
    if (voiceOn && speakText) {
      speakText(`Descanso de ${sec} segundos iniciado.`);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        backgroundColor: 'rgba(2, 6, 23, 0.85)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        overflowY: 'auto'
      }}
      onClick={onClose}
    >
      <div
        className="glass animate-fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '20px',
          padding: '20px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
          maxHeight: '92vh',
          overflowY: 'auto'
        }}
      >
        {/* Cabeçalho */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={18} color={phaseColor} />
            <strong style={{ fontSize: '0.95rem', color: 'var(--text-primary)' }}>
              Rotina Guiada • Treino {splitLabel}
            </strong>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setVoiceOn((v) => !v)}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: `1px solid ${voiceOn ? 'var(--primary)' : 'var(--border-color)'}`,
                backgroundColor: voiceOn ? 'rgba(139, 92, 246, 0.14)' : 'var(--bg-tertiary)',
                color: voiceOn ? 'var(--primary)' : 'var(--text-secondary)',
                fontSize: '0.75rem',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
              title="Ligar ou desligar orientação por voz (todos os controles funcionam por toque)"
            >
              {voiceOn ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{voiceOn ? 'Voz ON' : 'Toque'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'var(--bg-tertiary)',
                border: '1px solid var(--border-color)',
                borderRadius: '8px',
                color: 'var(--text-primary)',
                padding: '5px',
                cursor: 'pointer',
                display: 'inline-flex'
              }}
              title="Fechar Rotina Guiada"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Trilha de 3 Fases */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '10px' }}>
          {[
            { key: 'aquecimento', label: '1. Aquecimento', color: '#f59e0b' },
            { key: 'treino', label: '2. Treino do Dia', color: '#8b5cf6' },
            { key: 'alongamento', label: '3. Alongamento', color: '#10b981' }
          ].map((p) => {
            const active = currentStep.phase === p.key;
            return (
              <div
                key={p.key}
                style={{
                  padding: '6px 8px',
                  borderRadius: '8px',
                  textAlign: 'center',
                  fontSize: '0.72rem',
                  fontWeight: '800',
                  border: `1px solid ${active ? p.color : 'var(--border-color)'}`,
                  backgroundColor: active ? `${p.color}22` : 'var(--bg-tertiary)',
                  color: active ? p.color : 'var(--text-muted)'
                }}
              >
                {p.label}
              </div>
            );
          })}
        </div>

        {/* Progresso Geral */}
        <div style={{ marginBottom: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>
            <span>Etapa {stepIndex + 1} de {steps.length}</span>
            <strong>{progressPct}%</strong>
          </div>
          <div style={{ height: '6px', borderRadius: '99px', backgroundColor: 'var(--bg-tertiary)', overflow: 'hidden' }}>
            <div style={{ width: `${progressPct}%`, height: '100%', backgroundColor: phaseColor, transition: 'width 0.3s ease' }} />
          </div>
        </div>

        {/* Card da Etapa Atual */}
        <div style={{
          padding: '18px',
          borderRadius: '14px',
          backgroundColor: 'var(--bg-tertiary)',
          border: `1px solid ${phaseColor}`,
          marginBottom: '14px',
          textAlign: 'center'
        }}>
          <span style={{
            display: 'inline-block',
            padding: '3px 10px',
            borderRadius: '99px',
            fontSize: '0.72rem',
            fontWeight: '800',
            textTransform: 'uppercase',
            backgroundColor: `${phaseColor}22`,
            color: phaseColor,
            marginBottom: '8px'
          }}>
            {isRestSubMode ? 'Descanso entre séries' : currentStep.phaseLabel}
          </span>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', fontWeight: '800', color: 'var(--text-primary)' }}>
            {currentStep.title}
          </h3>
          <p style={{ margin: '0 0 14px 0', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
            {currentStep.subtitle}
          </p>

          {/* Timer da Etapa */}
          <div style={{
            fontSize: '2.8rem',
            fontWeight: '800',
            fontVariantNumeric: 'tabular-nums',
            color: secondsLeft <= 5 && secondsLeft > 0 ? '#f59e0b' : 'var(--text-primary)',
            marginBottom: '12px'
          }}>
            {formatSec(secondsLeft)}
          </div>

          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                if (!isRunning && secondsLeft <= 0) setSecondsLeft(currentStep.durationSec || 60);
                setIsRunning((r) => !r);
              }}
              style={{
                padding: '9px 18px',
                borderRadius: '10px',
                border: 'none',
                backgroundColor: isRunning ? '#f59e0b' : 'var(--primary)',
                color: '#ffffff',
                fontWeight: '800',
                fontSize: '0.86rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              {isRunning ? <><Pause size={15} /> Pausar</> : <><Play size={15} /> {isRunning ? 'Pausar' : 'Iniciar Timer'}</>}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setIsRestSubMode(false);
                setSecondsLeft(currentStep.durationSec || 60);
              }}
              style={{
                padding: '9px 14px',
                borderRadius: '10px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-secondary)',
                color: 'var(--text-primary)',
                fontWeight: '700',
                fontSize: '0.82rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              <RefreshCw size={14} /> Reiniciar
            </button>
          </div>

          {/* Atalhos de descanso rápido quando estiver em etapa de treino */}
          {currentStep.phase === 'treino' && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '12px', flexWrap: 'wrap' }}>
              {[30, 45, 60, 90].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleStartRest(sec)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    color: 'var(--text-secondary)',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Timer size={12} /> Descanso {sec}s
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Ações rápidas no exercício (Feedback Fácil/OK/Difícil + Concluir) */}
        {liveExercise && (
          <div style={{
            padding: '12px',
            borderRadius: '12px',
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border-color)',
            marginBottom: '14px'
          }}>
            <span style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '8px' }}>
              Como sentiu este exercício? (Feedback para o professor)
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '10px' }}>
              {Object.values(FEEDBACK_LEVEL_META).map((meta) => {
                const selected = liveExercise.feedbackNivel === meta.key;
                return (
                  <button
                    key={meta.key}
                    type="button"
                    onClick={() => onSetExerciseFeedback && onSetExerciseFeedback(liveExercise.id, meta.key)}
                    style={{
                      padding: '8px 6px',
                      borderRadius: '8px',
                      border: `1px solid ${selected ? meta.color : 'var(--border-color)'}`,
                      backgroundColor: selected ? meta.bg : 'var(--bg-secondary)',
                      color: selected ? meta.color : 'var(--text-primary)',
                      fontWeight: '700',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    {meta.emoji} {meta.label}
                  </button>
                );
              })}
            </div>

            {liveExercise.status !== 'concluido' ? (
              <button
                type="button"
                onClick={() => onQuickCompleteExercise && onQuickCompleteExercise(liveExercise)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--status-success)',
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
                <Check size={15} /> Marcar Exercício como Concluído
              </button>
            ) : (
              <div style={{ textAlign: 'center', fontSize: '0.8rem', fontWeight: '700', color: 'var(--status-success)' }}>
                ✓ Exercício já marcado como concluído
              </div>
            )}
          </div>
        )}

        {/* Navegação Avançar / Voltar (100% por toque) */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={handleGoPrev}
            disabled={stepIndex === 0}
            style={{
              flex: 1,
              padding: '11px 14px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              backgroundColor: 'var(--bg-tertiary)',
              color: stepIndex === 0 ? 'var(--text-muted)' : 'var(--text-primary)',
              fontWeight: '700',
              fontSize: '0.88rem',
              cursor: stepIndex === 0 ? 'not-allowed' : 'pointer',
              opacity: stepIndex === 0 ? 0.5 : 1,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px'
            }}
          >
            <ChevronLeft size={16} /> Voltar
          </button>
          <button
            type="button"
            onClick={handleGoNext}
            className="btn-primary"
            style={{
              flex: 1.4,
              padding: '11px 14px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: stepIndex === steps.length - 1 ? 'var(--status-success)' : 'var(--primary)',
              color: '#ffffff',
              fontWeight: '800',
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '5px'
            }}
          >
            {stepIndex === steps.length - 1 ? (
              <><Check size={16} /> Concluir Rotina</>
            ) : (
              <>Avançar <ChevronRight size={16} /></>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default GuidedRoutineModal;
