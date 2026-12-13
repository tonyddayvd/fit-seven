// Motor de Voz Natural (Web Speech API - 100% gratuito) + Banco de Frases Variadas pt-BR

const STORAGE_KEY = 'fitseven-voice-prefs';

export const DEFAULT_VOICE_PREFS = {
  voiceURI: 'auto', // 'auto' = melhor voz feminina pt-BR pontuada automaticamente
  rate: 0.96,       // levemente abaixo de 1 para fala mais limpa e fluida
  pitch: 1.04,      // levemente acima de 1 para tom feminino natural sem exagero
  enabled: true
};

// Palavras-chave para pontuacao de qualidade e genero (sem custo, 100% local)
const HIGH_QUALITY_TOKENS = ['natural', 'neural', 'online', 'wavenet', 'enhanced', 'premium'];
const GOOGLE_PT_TOKENS = ['google português', 'google portugues', 'google brazilian'];
const FEMALE_PT_NAMES = [
  'francisca', 'thalita', 'leila', 'leticia', 'letícia', 'manuela', 'yara',
  'brenda', 'elza', 'giovanna', 'vitoria', 'vitória', 'camila', 'fernanda',
  'luciana', 'raquel', 'maria', 'helena', 'joana', 'ines', 'inês',
  'female', 'feminina', 'pt-br-x-ptd', 'pt-br-x-pte'
];
const MALE_PT_NAMES = [
  'daniel', 'antonio', 'antônio', 'donato', 'fabio', 'fábio', 'humberto',
  'julio', 'júlio', 'nicolau', 'valerio', 'valério', 'felipe', 'ricardo',
  'tiago', 'duarte', 'cristiano', 'male', 'masculin', 'pt-br-x-ptm'
];
const ROBOTIC_LEGACY_TOKENS = ['espeak', 'festival', 'mbrola', 'sapi', 'compact'];

let cachedVoices = [];
let listenersBound = false;
const subscribers = new Set();
let activePriority = null; // 'normal' | 'high' | 'critical' | 'countdown' | null
let safetyTimer = null;

const PRIORITY_RANK = {
  normal: 1,
  high: 2,
  critical: 3,
  countdown: 4
};

// Historico do ultimo indice sorteado por contexto para evitar repeticao seguida
const lastPhraseIndexByContext = new Map();

export const isSpeechSupported = () => {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
};

export const loadVoicePrefs = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_PREFS };
    const parsed = JSON.parse(raw);
    return {
      voiceURI: typeof parsed.voiceURI === 'string' && parsed.voiceURI ? parsed.voiceURI : 'auto',
      rate: Number.isFinite(Number(parsed.rate)) ? Math.min(1.25, Math.max(0.7, Number(parsed.rate))) : DEFAULT_VOICE_PREFS.rate,
      pitch: Number.isFinite(Number(parsed.pitch)) ? Math.min(1.25, Math.max(0.8, Number(parsed.pitch))) : DEFAULT_VOICE_PREFS.pitch,
      enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : true
    };
  } catch {
    return { ...DEFAULT_VOICE_PREFS };
  }
};

export const saveVoicePrefs = (partialPrefs) => {
  const next = { ...loadVoicePrefs(), ...partialPrefs };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
  return next;
};

const refreshVoiceCache = () => {
  if (!isSpeechSupported()) {
    cachedVoices = [];
    return cachedVoices;
  }
  const list = window.speechSynthesis.getVoices() || [];
  if (list.length > 0) {
    cachedVoices = list;
  }
  return cachedVoices;
};

const bindVoiceListenerOnce = () => {
  if (listenersBound || !isSpeechSupported()) return;
  listenersBound = true;
  const handleVoicesChanged = () => {
    const updated = refreshVoiceCache();
    subscribers.forEach((cb) => {
      try { cb(updated); } catch {}
    });
  };
  window.speechSynthesis.onvoiceschanged = handleVoicesChanged;
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
  }
  refreshVoiceCache();
};

export const subscribeVoices = (callback) => {
  bindVoiceListenerOnce();
  subscribers.add(callback);
  const current = refreshVoiceCache();
  if (current.length > 0) {
    try { callback(current); } catch {}
  }
  return () => {
    subscribers.delete(callback);
  };
};

export const scorePortugueseVoice = (voice) => {
  if (!voice) return -999;
  const lang = String(voice.lang || '').toLowerCase().replace('_', '-');
  const name = String(voice.name || '').toLowerCase();
  const uri = String(voice.voiceURI || '').toLowerCase();
  const full = `${name} ${uri}`;

  let score = 0;

  // Idioma
  if (lang === 'pt-br' || lang.startsWith('pt-br')) score += 130;
  else if (lang.startsWith('pt')) score += 55;
  else return -500; // Nao e portugues

  // Qualidade neural / natural / online
  const hasHighQuality = HIGH_QUALITY_TOKENS.some((t) => full.includes(t));
  const isGooglePt = GOOGLE_PT_TOKENS.some((t) => full.includes(t)) || (full.includes('google') && lang.startsWith('pt'));
  if (hasHighQuality) score += 110;
  if (isGooglePt) score += 95;
  if (voice.localService === false) score += 30;

  // Preferencia forte por voz feminina pt-BR
  const isFemale = FEMALE_PT_NAMES.some((t) => full.includes(t));
  const isMale = MALE_PT_NAMES.some((t) => full.includes(t));

  if (isFemale && !isMale) score += 85;
  if (full.includes('francisca') && hasHighQuality) score += 35; // Microsoft Francisca Online (Natural)
  if (full.includes('thalita') && hasHighQuality) score += 25;
  if (isGooglePt && !isMale) score += 20; // Google portugues do Brasil e feminina
  if (isMale) score -= 95;

  // Penaliza vozes legadas/roboticas quando houver alternativa melhor
  if (ROBOTIC_LEGACY_TOKENS.some((t) => full.includes(t))) score -= 75;
  if (full.includes('desktop') && !hasHighQuality) score -= 35;
  if (full.includes('microsoft maria') && !hasHighQuality) score -= 25; // Maria Desktop antiga e mais robotica que Francisca Natural

  return score;
};

export const getVoiceQualityTag = (voice) => {
  if (!voice) return '';
  const full = `${voice.name || ''} ${voice.voiceURI || ''}`.toLowerCase();
  if (HIGH_QUALITY_TOKENS.some((t) => full.includes(t))) return 'Natural / Neural';
  if (full.includes('google')) return 'Google Fluida';
  if (voice.localService === false) return 'Online';
  return 'Local do Aparelho';
};

export const getPortugueseVoices = (voicesInput = null) => {
  bindVoiceListenerOnce();
  const list = Array.isArray(voicesInput) && voicesInput.length > 0 ? voicesInput : refreshVoiceCache();
  return list
    .filter((v) => String(v.lang || '').toLowerCase().replace('_', '-').startsWith('pt'))
    .map((v) => ({
      voice: v,
      score: scorePortugueseVoice(v),
      qualityTag: getVoiceQualityTag(v)
    }))
    .sort((a, b) => b.score - a.score);
};

export const pickBestAutoVoice = (voicesInput = null) => {
  const ranked = getPortugueseVoices(voicesInput);
  if (ranked.length > 0) return ranked[0].voice;
  return null;
};

export const resolveActiveVoice = (prefsInput = null, voicesInput = null) => {
  const prefs = prefsInput || loadVoicePrefs();
  const ranked = getPortugueseVoices(voicesInput);
  const autoBest = ranked.length > 0 ? ranked[0].voice : null;

  if (!prefs.voiceURI || prefs.voiceURI === 'auto') {
    return {
      voice: autoBest,
      autoBest,
      isAuto: true,
      ranked
    };
  }

  const found = ranked.find((item) => item.voice.voiceURI === prefs.voiceURI || item.voice.name === prefs.voiceURI);
  return {
    voice: found ? found.voice : autoBest,
    autoBest,
    isAuto: !found,
    ranked
  };
};

// Extrai o primeiro nome limpo para falas naturais
export const getFriendlyFirstName = (fullName) => {
  if (!fullName || typeof fullName !== 'string') return '';
  const cleaned = fullName
    .replace(/\(.*?\)/g, ' ')
    .replace(/\b(qa|teste|test|aluno|aluna|master|prof\.?|professor|professora)\b/gi, ' ')
    .trim();
  const first = cleaned.split(/\s+/).filter((p) => p.length >= 2)[0] || '';
  if (!first) return '';
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
};

// Limpa abreviacoes, siglas e formatacoes que o sintetizador le mal
export const prepareTextForSpeech = (rawText) => {
  if (!rawText || typeof rawText !== 'string') return '';
  let text = rawText
    // Remove emojis e simbolos decorativos
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}✓✗•►▶]/gu, ' ')
    // Expande "4x10-12" ou "4x12"
    .replace(/(\d+)\s*[xX]\s*(\d+)\s*[-–a]\s*(\d+)/g, '$1 séries de $2 a $3 repetições')
    .replace(/(\d+)\s*[xX]\s*(\d+)/g, '$1 séries de $2 repetições')
    // Expande unidades comuns (usando lookahead seguro para nao quebrar palavras acentuadas como "4 series")
    .replace(/(\d+)\s*kg(?=$|[\s,.;:!?])/gi, '$1 quilos')
    .replace(/(\d+)\s*seg(?:undos?)?(?=$|[\s,.;:!?])/gi, '$1 segundos')
    .replace(/(\d+)\s*s(?=$|[\s,.;:!?])/g, '$1 segundos')
    .replace(/(\d+)\s*min(?:utos?)?(?=$|[\s,.;:!?])/gi, '$1 minutos')
    .replace(/(\d+)\s*°/g, '$1 graus')
    .replace(/\bobs\.?\b/gi, 'observação')
    .replace(/\breps?\b/gi, 'repetições')
    .replace(/\bHIIT\b/g, 'rit')
    .replace(/\bVIP\b/g, 'vip')
    .replace(/\bFAQ\b/g, 'perguntas frequentes')
    .replace(/→/g, ', depois ')
    .replace(/\//g, ' ou ')
    .replace(/\s+/g, ' ')
    .trim();

  // Evita blocos inteiros em MAIUSCULAS (que o TTS soletra)
  text = text.replace(/\b([A-ZÁÉÍÓÚÂÊÔÃÕÇ]{4,})\b/g, (word) => {
    return word.charAt(0) + word.slice(1).toLowerCase();
  });

  return text;
};

// Banco rico de frases em pt-BR por contexto (curtas, naturais, com pontuacao para pausas fluidas)
export const COACH_PHRASES = {
  boas_vindas: [
    ({ nome }) => `${nome ? `Olá, ${nome}! ` : 'Olá! '}Que bom te ver treinando. Vamos começar com foco e no seu ritmo.`,
    ({ nome }) => `${nome ? `Bora treinar, ${nome}! ` : 'Bora treinar! '}Respire fundo, postura firme e aproveite cada série de hoje.`,
    ({ nome }) => `${nome ? `Tudo pronto, ${nome}! ` : 'Tudo pronto! '}Hoje é mais um passo na sua evolução. Estou com você.`,
    ({ nome }) => `${nome ? `Bem-vindo de volta, ${nome}! ` : 'Bem-vindo de volta! '}Vamos fazer um treino leve na mente e forte no corpo.`
  ],
  aquecimento: [
    ({ nome, etapa }) => `${nome ? `${nome}, ` : ''}vamos começar pelo aquecimento: ${etapa || 'mobilidade articular leve'}. Movimentos suaves para preparar o corpo.`,
    ({ etapa }) => `Hora de aquecer. ${etapa || 'Solte bem as articulações'}, respirando com calma e sem pressa.`,
    ({ nome, etapa }) => `Aquecimento iniciado${nome ? `, ${nome}` : ''}. ${etapa || 'Ative o corpo aos poucos'} para treinar com segurança.`,
    ({ etapa }) => `Antes das cargas, vamos preparar o corpo com ${etapa || 'mobilidade e ativação leve'}. Capricha na amplitude.`
  ],
  inicio_exercicio: [
    ({ nome, exercicio, reps, carga }) => `${nome ? `${nome}, ` : ''}próximo exercício: ${exercicio || 'série principal'}.${reps ? ` Meta de ${reps}.` : ''}${carga ? ` Carga de referência: ${carga}.` : ''} Postura alinhada e vamos lá!`,
    ({ exercicio, reps }) => `Agora é hora de ${exercicio || 'focar na próxima série'}.${reps ? ` Vamos buscar ${reps}.` : ''} Movimento controlado, você consegue!`,
    ({ nome, exercicio, carga }) => `Prepara para ${exercicio || 'o próximo exercício'}${nome ? `, ${nome}` : ''}.${carga ? ` Ajuste a carga para ${carga}.` : ''} Três, dois, um, começou!`,
    ({ exercicio, reps }) => `Foco total em ${exercicio || 'executar com qualidade'}.${reps ? ` Hoje são ${reps}.` : ''} Respire bem e mantenha o controle.`
  ],
  meio_serie: [
    ({ nome }) => `Muito bem${nome ? `, ${nome}` : ''}! Mantenha o ritmo constante e a respiração fluida.`,
    () => `Ótima cadência! Concentre a força no músculo trabalhado, sem acelerar o movimento.`,
    ({ nome }) => `Postura firme${nome ? `, ${nome}` : ''}. Controle a descida e suba com firmeza.`,
    () => `Você está indo muito bem! Continue firme, foco na qualidade de cada repetição.`,
    () => `Respire no ritmo do movimento. Ombros encaixados e abdômen firme.`
  ],
  ultima_serie: [
    ({ nome }) => `Reta final${nome ? `, ${nome}` : ''}!`,
    () => `Últimos segundos, força!`,
    ({ nome }) => `Capricha no final${nome ? `, ${nome}` : ''}!`,
    () => `Mantém firme até o fim!`
  ],
  descanso: [
    ({ nome, segundos }) => `Série concluída${nome ? `, ${nome}` : ''}! Aproveite ${segundos ? `${segundos} segundos` : 'esse intervalo'} para respirar e recuperar o fôlego.`,
    ({ segundos }) => `Excelente! Agora descanse${segundos ? ` por ${segundos} segundos` : ''}, solte os braços e hidrate-se se precisar.`,
    ({ nome, segundos }) => `Mandou muito bem${nome ? `, ${nome}` : ''}. Pausa merecida${segundos ? ` de ${segundos} segundos` : ''} para voltar forte na próxima.`,
    ({ segundos }) => `Tempo de recuperação iniciado${segundos ? `: ${segundos} segundos` : ''}. Respire devagar pelo nariz e solte pela boca.`
  ],
  fim_descanso: [
    ({ nome }) => `Descanso finalizado${nome ? `, ${nome}` : ''}! Hora de voltar para a próxima série com energia.`,
    ({ nome }) => `O tempo de pausa acabou${nome ? `, ${nome}` : ''}. Posicione-se e vamos para mais uma série firme!`,
    () => `Fôlego recuperado! Vamos retomar o ritmo agora, postura alinhada.`,
    ({ nome }) => `Pronto para a próxima${nome ? `, ${nome}` : ''}? Três, dois, um, força!`
  ],
  metade_treino: [
    ({ nome }) => `Metade do treino concluída${nome ? `, ${nome}` : ''}! Você já passou do meio, agora é manter a constância.`,
    ({ nome }) => `Olha só, ${nome ? `${nome}, ` : ''}você já completou cinquenta por cento do treino de hoje! Excelente ritmo.`,
    () => `Já estamos na metade da ficha! Beba um gole de água e siga com essa mesma garra.`,
    ({ nome }) => `Meio caminho vencido${nome ? `, ${nome}` : ''}! A segunda metade vai passar voando.`
  ],
  feedback_dificil: [
    ({ nome, exercicio }) => `Entendido${nome ? `, ${nome}` : ''}! Marquei ${exercicio || 'esse exercício'} como difícil. Valorize o esforço, capriche no descanso e priorize sempre a boa técnica.`,
    ({ nome }) => `Ótimo registro${nome ? `, ${nome}` : ''}. Quando ficar pesado, respeite seu ritmo e avise seu professor para ajustar a carga se precisar.`,
    ({ exercicio }) => `Registrado como difícil em ${exercicio || 'este exercício'}. Fazer com consciência vale mais do que correr. Respire bem antes do próximo.`,
    ({ nome }) => `Você encarou um desafio forte${nome ? `, ${nome}` : ''}! Seu professor vai ver esse feedback para calibrar seu treino.`
  ],
  feedback_facil: [
    ({ nome, exercicio }) => `Que evolução${nome ? `, ${nome}` : ''}! Como ${exercicio || 'esse exercício'} ficou fácil, na próxima semana vale testar uma pequena progressão de carga ou controle mais lento.`,
    ({ nome }) => `Sinal de que você está ficando mais forte${nome ? `, ${nome}` : ''}! Marquei como fácil para você e seu professor considerarem evoluir o peso.`,
    ({ exercicio }) => `Ficou leve em ${exercicio || 'este exercício'}! Excelente progresso. Você pode caprichar ainda mais na cadência ou subir um pouco a carga no próximo treino.`,
    ({ nome }) => `Muito bom${nome ? `, ${nome}` : ''}! Exercício fácil mostra adaptação positiva. Hora de pensar em progredir com segurança.`
  ],
  conclusao_treino: [
    ({ nome }) => `Parabéns${nome ? `, ${nome}` : ''}! Treino concluído com sucesso. Orgulhe-se da sua disciplina hoje!`,
    ({ nome }) => `Missão cumprida${nome ? `, ${nome}` : ''}! Cada treino finalizado te aproxima dos seus objetivos. Agora hidrate-se e descanse bem.`,
    ({ nome }) => `Espetacular${nome ? `, ${nome}` : ''}! Você encerrou o treino de hoje. Constância é o segredo dos grandes resultados.`,
    ({ nome }) => `Treino entregue${nome ? `, ${nome}` : ''}! Muito bem feito. Aproveite a sensação de dever cumprido.`
  ],
  alongamento: [
    ({ nome, etapa }) => `Hora de desacelerar${nome ? `, ${nome}` : ''}. Vamos para o alongamento: ${etapa || 'alongue suavemente os músculos trabalhados'}.`,
    ({ etapa }) => `Chegamos à volta à calma. ${etapa || 'Respire fundo e solte a tensão muscular'} sem forçar além do confortável.`,
    ({ nome }) => `Muito bem até aqui${nome ? `, ${nome}` : ''}! Agora alongue com tranquilidade para ajudar na recuperação do corpo.`,
    ({ etapa }) => `Momento de alongar e relaxar. ${etapa || 'Mantenha a respiração lenta e profunda'} em cada posição.`
  ],
  incentivo_geral: [
    ({ nome }) => `Excelente execução${nome ? `, ${nome}` : ''}! Continue assim, você está mandando muito bem.`,
    ({ nome }) => `Muito bem${nome ? `, ${nome}` : ''}! Mais um exercício concluído com qualidade.`,
    () => `Ótimo trabalho! Um passo de cada vez e os resultados aparecem.`,
    ({ nome }) => `Sensacional${nome ? `, ${nome}` : ''}! Foco e constância fazem toda a diferença.`,
    () => `Perfeito! Respire fundo e prepare-se para continuar nesse ritmo.`
  ]
};

export const pickCoachPhrase = (contextKey, vars = {}) => {
  const pool = COACH_PHRASES[contextKey] || COACH_PHRASES.incentivo_geral;
  if (!pool || pool.length === 0) return '';

  const lastIdx = lastPhraseIndexByContext.get(contextKey);
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === lastIdx) {
    idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
  }
  lastPhraseIndexByContext.set(contextKey, idx);

  const safeVars = {
    ...vars,
    nome: getFriendlyFirstName(vars.nome || vars.userName || ''),
    exercicio: vars.exercicio ? String(vars.exercicio).trim() : '',
    reps: vars.reps ? String(vars.reps).trim() : '',
    carga: vars.carga && !['carga livre', 'conforme orientação', 'conforme orientação do treino'].includes(String(vars.carga).trim().toLowerCase())
      ? String(vars.carga).trim()
      : '',
    etapa: vars.etapa ? String(vars.etapa).trim() : '',
    segundos: vars.segundos ? Number(vars.segundos) : undefined
  };

  const raw = typeof pool[idx] === 'function' ? pool[idx](safeVars) : String(pool[idx]);
  return raw;
};

export const getSampleTestPhrase = (userName = '') => {
  const nome = getFriendlyFirstName(userName);
  return `${nome ? `Olá, ${nome}! ` : 'Olá! '}Eu sou a assistente de treino do Fit Seven. Respire fundo, postura firme, e vamos fazer um treino incrível hoje!`;
};

export const stopSpeaking = () => {
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  activePriority = null;
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
};

export const speakSmart = (text, options = {}) => {
  const {
    priority = 'normal', // 'normal' | 'high' | 'critical' | 'countdown'
    onEnd = null,
    overridePrefs = null,
    force = false,
    isCountdownDigit = false
  } = typeof options === 'function' ? { onEnd: options } : options;

  const prefs = overridePrefs ? { ...loadVoicePrefs(), ...overridePrefs } : loadVoicePrefs();
  if (!force && prefs.enabled === false) {
    if (onEnd) onEnd();
    return '';
  }

  const spokenText = prepareTextForSpeech(text);
  if (!spokenText || !isSpeechSupported()) {
    if (onEnd) onEnd();
    return spokenText;
  }

  bindVoiceListenerOnce();

  const incomingRank = PRIORITY_RANK[priority] || PRIORITY_RANK.normal;
  const currentRank = activePriority ? (PRIORITY_RANK[activePriority] || 0) : 0;
  const isCurrentlySpeaking = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);

  // Regra de prioridade absoluta para contagens:
  // 1. Nenhuma fala de prioridade menor pode interromper ou enfileirar atras de uma fala mais importante (especialmente 'countdown').
  // 2. Falas motivacionais ('normal') nunca cortam outra fala em andamento nem acumulam fila.
  if (isCurrentlySpeaking) {
    if (priority === 'normal') {
      if (onEnd) onEnd();
      return '';
    }
    if (incomingRank < currentRank) {
      if (onEnd) onEnd();
      return '';
    }
  }

  // Cancela fala anterior para garantir pontualidade e zero fila acumulada
  // ('countdown' sempre cancela qualquer fala motivacional/anterior imediatamente)
  if (safetyTimer) {
    clearTimeout(safetyTimer);
    safetyTimer = null;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {}

  const utterance = new SpeechSynthesisUtterance(spokenText);
  utterance.lang = 'pt-BR';

  const { voice } = resolveActiveVoice(prefs);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang || 'pt-BR';
  }

  // Para digitos isolados da contagem (5, 4, 3, 2, 1), garante ritmo minimo de 1.0x para caber dentro de 1s sem atraso
  utterance.rate = isCountdownDigit ? Math.max(prefs.rate, 1.0) : prefs.rate;
  utterance.pitch = prefs.pitch;
  utterance.volume = 1;

  activePriority = priority;
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    if (safetyTimer) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
    if (activePriority === priority) {
      activePriority = null;
    }
    if (onEnd) onEnd();
  };

  utterance.onend = done;
  utterance.onerror = done;

  // Fallback de seguranca caso o navegador nao dispare onend (evita travar cronometros)
  if (onEnd) {
    const estimatedMs = Math.min(12000, Math.max(2200, spokenText.length * 95));
    safetyTimer = setTimeout(done, estimatedMs);
  }

  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    done();
  }

  return spokenText;
};
