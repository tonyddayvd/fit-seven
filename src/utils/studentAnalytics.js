// Utilitarios de analise de atividade, feedbacks por exercicio e exportacao CSV (custo zero, 100% no navegador)

export const FEEDBACK_LEVEL_META = {
  facil: {
    key: 'facil',
    label: 'Fácil',
    emoji: '😊',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.35)'
  },
  ok: {
    key: 'ok',
    label: 'OK',
    emoji: '👌',
    color: '#3b82f6',
    bg: 'rgba(59, 130, 246, 0.14)',
    border: 'rgba(59, 130, 246, 0.35)'
  },
  dificil: {
    key: 'dificil',
    label: 'Difícil',
    emoji: '🔥',
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.14)',
    border: 'rgba(239, 68, 68, 0.35)'
  }
};

export const normalizeFeedbackLevel = (val) => {
  if (!val || typeof val !== 'string') return null;
  const clean = val.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (clean === 'facil' || clean === 'leve') return 'facil';
  if (clean === 'ok' || clean === 'moderado' || clean === 'ideal' || clean === 'normal') return 'ok';
  if (clean === 'dificil' || clean === 'pesado' || clean === 'intenso') return 'dificil';
  return null;
};

export const parseSafeDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  const str = String(value).trim();
  if (!str) return null;

  // Formato brasileiro dd/mm/yyyy
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) {
    const d = new Date(Number(brMatch[3]), Number(brMatch[2]) - 1, Number(brMatch[1]), 12, 0, 0);
    return isNaN(d.getTime()) ? null : d;
  }

  const d = new Date(str);
  return isNaN(d.getTime()) ? null : d;
};

export const formatDateBR = (dateVal) => {
  const d = parseSafeDate(dateVal);
  if (!d) return '—';
  return d.toLocaleDateString('pt-BR');
};

export const getDaysAgo = (dateVal) => {
  const d = parseSafeDate(dateVal);
  if (!d) return null;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
};

export const getStudentActivitySummary = (
  student,
  workoutsByStudent = {},
  workoutSessionsHistory = [],
  pendingEvaluations = [],
  approvedEvaluations = []
) => {
  if (!student?.id) {
    return {
      lastWorkoutDate: null,
      daysSinceLastWorkout: null,
      inactivityLevel: 'inativo',
      inactivityLabel: 'Sem treino registrado',
      lastEvalDate: null,
      lastEvalHasPhotos: false,
      lastEvalWeight: null,
      weightDelta: null,
      totalSessions: 0,
      feedbackCounts: { facil: 0, ok: 0, dificil: 0, total: 0 },
      recentFeedbacks: []
    };
  }

  const studentId = student.id;
  const studentWorkout = workoutsByStudent?.[studentId] || null;
  const workoutExercises = Array.isArray(studentWorkout?.exercises) ? studentWorkout.exercises : [];

  // 1. Sessoes de treino registradas em avaliacoes (workoutSessionsHistory)
  const studentSessions = (workoutSessionsHistory || []).filter(
    (s) => s.userId === studentId || s.formData?.userId === studentId
  );

  // Datas candidatas de ultimo treino
  const workoutDates = [];
  studentSessions.forEach((s) => {
    const d = parseSafeDate(s.formData?.completedAt || s._approvedAt || s.date);
    if (d) workoutDates.push(d);
  });
  workoutExercises.forEach((ex) => {
    if (ex?.completedAt) {
      const d = parseSafeDate(ex.completedAt);
      if (d) workoutDates.push(d);
    }
    if (ex?.feedbackAt) {
      const d = parseSafeDate(ex.feedbackAt);
      if (d) workoutDates.push(d);
    }
  });

  workoutDates.sort((a, b) => b.getTime() - a.getTime());
  const lastWorkoutDate = workoutDates.length > 0 ? workoutDates[0] : null;
  const daysSinceLastWorkout = getDaysAgo(lastWorkoutDate);

  let inactivityLevel = 'inativo';
  let inactivityLabel = 'Sem treino registrado';
  if (daysSinceLastWorkout !== null) {
    if (daysSinceLastWorkout <= 3) {
      inactivityLevel = 'ativo';
      inactivityLabel = daysSinceLastWorkout === 0 ? 'Treinou hoje' : `Há ${daysSinceLastWorkout} dia(s)`;
    } else if (daysSinceLastWorkout <= 6) {
      inactivityLevel = 'atencao';
      inactivityLabel = `Há ${daysSinceLastWorkout} dias`;
    } else {
      inactivityLevel = 'inativo';
      inactivityLabel = `Sem treino há ${daysSinceLastWorkout} dias`;
    }
  }

  // 2. Avaliacoes fisicas e fotos (pendentes + aprovadas)
  const allEvals = [...(approvedEvaluations || []), ...(pendingEvaluations || [])]
    .filter((ev) => ev.userId === studentId || ev.formData?.userId === studentId)
    .map((ev) => {
      const fd = ev.formData || {};
      const dateObj = parseSafeDate(ev._approvedAt || ev.date || fd.dataAvaliacao);
      const hasPhotos = Boolean(
        fd.fotoFrenteBase64 || fd.fotoCostasBase64 || fd.fotoPerfilBase64 ||
        fd.fotoFrente || fd.fotoCostas || fd.fotoPerfil
      );
      const pesoNum = fd.peso !== undefined && fd.peso !== null && String(fd.peso).trim() !== ''
        ? parseFloat(String(fd.peso).replace(',', '.'))
        : null;
      return {
        raw: ev,
        dateObj,
        hasPhotos,
        pesoNum: Number.isFinite(pesoNum) ? pesoNum : null
      };
    })
    .sort((a, b) => (b.dateObj?.getTime() || 0) - (a.dateObj?.getTime() || 0));

  const lastEval = allEvals[0] || null;
  const evalsWithWeight = allEvals.filter((e) => e.pesoNum !== null);
  const lastEvalWeight = evalsWithWeight.length > 0 ? evalsWithWeight[0].pesoNum : null;
  const weightDelta = evalsWithWeight.length >= 2
    ? Number((evalsWithWeight[0].pesoNum - evalsWithWeight[evalsWithWeight.length - 1].pesoNum).toFixed(1))
    : null;

  // 3. Feedbacks por exercicio (deduplicados por chave exercicio+data+nivel)
  const feedbackMap = new Map();
  const registerFeedback = (ex, fallbackDate) => {
    if (!ex) return;
    const nivel = normalizeFeedbackLevel(ex.feedbackNivel);
    const obs = (ex.feedbackDificuldade || '').trim();
    if (!nivel && !obs) return;
    const dateObj = parseSafeDate(ex.feedbackAt || ex.completedAt || fallbackDate);
    const dateKey = dateObj ? dateObj.toISOString().slice(0, 16) : 'sem-data';
    const dedupKey = `${ex.name || ex.id}_${nivel || 'obs'}_${obs}_${dateKey}`;
    if (!feedbackMap.has(dedupKey)) {
      feedbackMap.set(dedupKey, {
        id: dedupKey,
        exerciseName: ex.name || 'Exercício',
        split: ex.split || 'A',
        nivel,
        obs,
        dateObj,
        dateLabel: dateObj ? dateObj.toLocaleDateString('pt-BR') : 'Recente'
      });
    }
  };

  workoutExercises.forEach((ex) => registerFeedback(ex, studentWorkout?.updatedAt));
  studentSessions.forEach((s) => {
    const snap = Array.isArray(s.formData?.exercisesSnapshot) ? s.formData.exercisesSnapshot : [];
    const sessDate = s.formData?.completedAt || s._approvedAt || s.date;
    snap.forEach((ex) => registerFeedback(ex, sessDate));
  });

  const recentFeedbacks = Array.from(feedbackMap.values()).sort(
    (a, b) => (b.dateObj?.getTime() || 0) - (a.dateObj?.getTime() || 0)
  );

  const feedbackCounts = { facil: 0, ok: 0, dificil: 0, total: 0 };
  recentFeedbacks.forEach((fb) => {
    if (fb.nivel && feedbackCounts[fb.nivel] !== undefined) {
      feedbackCounts[fb.nivel] += 1;
      feedbackCounts.total += 1;
    }
  });

  return {
    lastWorkoutDate,
    daysSinceLastWorkout,
    inactivityLevel,
    inactivityLabel,
    lastEvalDate: lastEval?.dateObj || null,
    lastEvalHasPhotos: Boolean(lastEval?.hasPhotos),
    lastEvalWeight,
    weightDelta,
    totalSessions: studentSessions.length,
    feedbackCounts,
    recentFeedbacks
  };
};

const escapeCsvField = (val) => {
  const str = val === null || val === undefined ? '' : String(val);
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const exportProfessorReportCsv = (rows, professorName = 'professor') => {
  const headers = [
    'Aluno',
    'Status Atividade',
    'Ultimo Treino',
    'Dias sem Treinar',
    'Sessoes Registradas',
    'Ultima Avaliacao',
    'Peso Atual (kg)',
    'Variacao Peso (kg)',
    'Feedbacks Facil',
    'Feedbacks OK',
    'Feedbacks Dificil',
    'Ultimo Feedback'
  ];

  const lines = [
    headers.map(escapeCsvField).join(';'),
    ...rows.map((r) => [
      r.name,
      r.statusLabel,
      r.lastWorkoutStr,
      r.daysSinceLastWorkout !== null ? r.daysSinceLastWorkout : 'Sem registro',
      r.totalSessions,
      r.lastEvalStr,
      r.lastEvalWeight !== null ? String(r.lastEvalWeight).replace('.', ',') : '',
      r.weightDelta !== null ? `${r.weightDelta > 0 ? '+' : ''}${String(r.weightDelta).replace('.', ',')}` : '',
      r.feedbackCounts.facil,
      r.feedbackCounts.ok,
      r.feedbackCounts.dificil,
      r.lastFeedbackSummary
    ].map(escapeCsvField).join(';'))
  ];

  // BOM UTF-8 para abrir com acentos corretos no Excel / LibreOffice / Google Sheets
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const safeName = String(professorName || 'professor').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `relatorio-fitseven-${safeName}-${dateStamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
