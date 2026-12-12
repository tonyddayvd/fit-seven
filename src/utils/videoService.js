// Utilitarios de video, validacao de exercicios e Catalogo Completo Fit Seven

// IDs de YouTube legados que retornam 404/indisponivel -> redirecionados automaticamente para videos validos (oEmbed 200)
const BROKEN_LEGACY_VIDEO_MAP = {
  sqOw2Y6u9Xs: 'rT7DgCr-3pg', // Supino Reto com Barra
  Z1K3JaoK9dM: '8iPEnn-ltC8', // Supino Inclinado / Desenvolvimento
  l5MhN6l3s88: 'taI4XduLpTk', // Crossover / Elevacao Lateral
  G6g1gG95wA0: 'vB5OHsJ3EME', // Triceps Corda / Polia
  HlJ_nKpxJg8: 'vB5OHsJ3EME', // Triceps / Biceps Halteres
  H6x4yY9_u2w: 'CAwf7n6Luuc', // Puxada Alta / Costas
  H5_p5r8K9H8: 'GZbfZ033f74', // Remada
  ly7TepL4pco: 'kwG2ipFRgfo', // Rosca Direta
  'Vn83S-A-9yU': 'ultWZbUMPL8', // Agachamento Livre
  'vO-FwS1YhNA': 'IZxyjW7MPJQ', // Leg Press 45
  U3l0rV3D70w: 'YyvSfVjQeL0', // Extensora / Flexora / Panturrilha
  '6Tz_kO08_iM': 'D7KaRcUTQeE'  // Passada / Afundo
};

const INVALID_EXERCISE_NAMES = new Set([
  'outro',
  'outros',
  'outra',
  'outras',
  'exercicio',
  'exercício',
  'novo exercicio',
  'novo exercício',
  'sem nome',
  'n/a',
  'na',
  '-',
  '...'
]);

export const isValidExerciseName = (name) => {
  if (!name || typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (trimmed.length < 2) return false;
  const normalized = trimmed.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return !INVALID_EXERCISE_NAMES.has(normalized);
};

export const isEmptyPlaceholderExercise = (ex) => {
  if (!ex || typeof ex !== 'object') return true;
  const hasValidName = isValidExerciseName(ex.name);
  const hasReps = Boolean(ex.reps && String(ex.reps).trim().length > 0);
  const hasLoad = Boolean(ex.load && String(ex.load).trim().length > 0 && !['carga livre', 'conforme orientação', 'conforme orientação do treino'].includes(String(ex.load).trim().toLowerCase()));
  // Oculta na exibicao apenas registros claramente vazios ou "Outro" sem prescricao preenchida
  if (!hasValidName && !hasReps) return true;
  if (!hasValidName && !hasLoad) return true;
  return false;
};

export const isVideoTikTok = (url) => {
  if (!url || typeof url !== 'string') return false;
  return url.includes('tiktok.com');
};

export const isVideoYouTube = (url) => {
  if (!url || typeof url !== 'string') return false;
  return url.includes('youtube.com') || url.includes('youtu.be') || url.includes('youtube-nocookie.com');
};

export const extractYouTubeId = (url) => {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  const embedMatch = trimmed.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{6,15})/);
  if (embedMatch && embedMatch[1]) return embedMatch[1];
  const watchMatch = trimmed.match(/[?&]v=([a-zA-Z0-9_-]{6,15})/);
  if (watchMatch && watchMatch[1]) return watchMatch[1];
  const shortMatch = trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{6,15})/);
  if (shortMatch && shortMatch[1]) return shortMatch[1];
  const shortsMatch = trimmed.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,15})/);
  if (shortsMatch && shortsMatch[1]) return shortsMatch[1];
  return null;
};

export const isDirectMediaVideo = (url) => {
  if (!url || typeof url !== 'string') return false;
  const low = url.trim().toLowerCase();
  return low.endsWith('.mp4') || low.endsWith('.webm') || low.endsWith('.ogg') || low.startsWith('data:video') || low.startsWith('blob:');
};

export const canEmbedVideoUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  if (isDirectMediaVideo(url)) return true;
  if (extractYouTubeId(url)) return true;
  if (url.includes('tiktok.com/embed/') || /tiktok\.com\/.*\/(video|v)\/\d+/.test(url)) return true;
  if (url.includes('player.vimeo.com/video/')) return true;
  return false;
};

export const getExternalWatchUrl = (url, exerciseName = '') => {
  const ytId = extractYouTubeId(url);
  if (ytId) {
    const safeId = BROKEN_LEGACY_VIDEO_MAP[ytId] || ytId;
    return `https://www.youtube.com/watch?v=${safeId}`;
  }
  if (url && typeof url === 'string' && /^https?:\/\//i.test(url.trim())) {
    return url.trim();
  }
  const query = encodeURIComponent(`execução correta ${exerciseName || 'exercício musculação'}`);
  return `https://www.youtube.com/results?search_query=${query}`;
};

export const formatVideoEmbedUrl = (url, exerciseName = '') => {
  if (!url) return '';
  const trimmed = url.trim();

  // 1. YouTube (inclui redirecionamento automatico de IDs legados 404 para videos validos)
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    if (BROKEN_LEGACY_VIDEO_MAP[ytId]) {
      if (exerciseName) {
        return getDefaultOfficialVideo(exerciseName);
      }
      return `https://www.youtube.com/embed/${BROKEN_LEGACY_VIDEO_MAP[ytId]}?rel=0&modestbranding=1`;
    }
    return `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`;
  }

  // 2. TikTok Parser
  if (trimmed.includes('tiktok.com')) {
    if (trimmed.includes('tiktok.com/embed/')) return trimmed;
    const ttVideoMatch = trimmed.match(/\/video\/(\d+)/);
    if (ttVideoMatch && ttVideoMatch[1]) {
      return `https://www.tiktok.com/embed/v2/${ttVideoMatch[1]}`;
    }
    const ttMobileMatch = trimmed.match(/\/v\/(\d+)/);
    if (ttMobileMatch && ttMobileMatch[1]) {
      return `https://www.tiktok.com/embed/v2/${ttMobileMatch[1]}`;
    }
    return trimmed;
  }

  // 3. Vimeo Parser
  const vimeoMatch = trimmed.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  return trimmed;
};

export const EXERCISE_CATEGORIES = [
  'Todos',
  'Peito',
  'Costas',
  'Pernas',
  'Quadríceps',
  'Posterior de Coxa',
  'Glúteos',
  'Panturrilhas',
  'Ombros',
  'Bíceps',
  'Tríceps',
  'Antebraço',
  'Abdômen / Core',
  'Cardio / Funcional',
  'Alongamento / Mobilidade',
  'Geral'
];

export const EXERCISE_CATALOG = [
  // --- PEITO ---
  {
    id: 'cat_supino_reto',
    name: 'Supino Reto com Barra',
    category: 'Peito',
    reps: '4x10-12',
    load: '20kg cada lado',
    video_oficial_url: 'https://www.youtube.com/embed/rT7DgCr-3pg'
  },
  {
    id: 'cat_supino_inclinado_halteres',
    name: 'Supino Inclinado com Halteres',
    category: 'Peito',
    reps: '4x10-12',
    load: '18kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/8iPEnn-ltC8'
  },
  {
    id: 'cat_crossover_polia',
    name: 'Crossover na Polia Média',
    category: 'Peito',
    reps: '3x12-15',
    load: '15kg cada lado',
    video_oficial_url: 'https://www.youtube.com/embed/taI4XduLpTk'
  },
  {
    id: 'cat_crucifixo_reto',
    name: 'Crucifixo Reto com Halteres',
    category: 'Peito',
    reps: '3x12',
    load: '12kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/rT7DgCr-3pg'
  },
  {
    id: 'cat_peck_deck',
    name: 'Peck Deck (Voador Frontal)',
    category: 'Peito',
    reps: '4x12',
    load: '45kg',
    video_oficial_url: 'https://www.youtube.com/embed/taI4XduLpTk'
  },
  {
    id: 'cat_flexao_solo',
    name: 'Flexão de Braços no Solo',
    category: 'Peito',
    reps: '3x até a falha',
    load: 'Peso Corporal',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },

  // --- COSTAS ---
  {
    id: 'cat_puxada_alta',
    name: 'Puxada Alta na Polia (Pronada)',
    category: 'Costas',
    reps: '4x10-12',
    load: '45kg',
    video_oficial_url: 'https://www.youtube.com/embed/CAwf7n6Luuc'
  },
  {
    id: 'cat_remada_curvada',
    name: 'Remada Curvada com Barra',
    category: 'Costas',
    reps: '4x8-10',
    load: '20kg cada lado',
    video_oficial_url: 'https://www.youtube.com/embed/GZbfZ033f74'
  },
  {
    id: 'cat_remada_baixa_triangulo',
    name: 'Remada Baixa com Triângulo',
    category: 'Costas',
    reps: '4x12',
    load: '40kg',
    video_oficial_url: 'https://www.youtube.com/embed/GZbfZ033f74'
  },
  {
    id: 'cat_remada_unilateral_serrote',
    name: 'Remada Unilateral (Serrote com Halter)',
    category: 'Costas',
    reps: '3x12 cada lado',
    load: '20kg halter',
    video_oficial_url: 'https://www.youtube.com/embed/GZbfZ033f74'
  },
  {
    id: 'cat_pulldown_corda',
    name: 'Pull-down na Polia Alta com Corda',
    category: 'Costas',
    reps: '3x15',
    load: '25kg',
    video_oficial_url: 'https://www.youtube.com/embed/CAwf7n6Luuc'
  },
  {
    id: 'cat_barra_fixa',
    name: 'Barra Fixa (Pull-up)',
    category: 'Costas',
    reps: '4x falha / 8 reps',
    load: 'Peso Corporal',
    video_oficial_url: 'https://www.youtube.com/embed/CAwf7n6Luuc'
  },

  // --- PERNAS ---
  {
    id: 'cat_agachamento_livre',
    name: 'Agachamento Livre com Barra',
    category: 'Pernas',
    reps: '4x10-12',
    load: '25kg cada lado',
    video_oficial_url: 'https://www.youtube.com/embed/ultWZbUMPL8'
  },
  {
    id: 'cat_leg_press_45',
    name: 'Leg Press 45 Graus',
    category: 'Pernas',
    reps: '4x10-12',
    load: '160kg',
    video_oficial_url: 'https://www.youtube.com/embed/IZxyjW7MPJQ'
  },
  {
    id: 'cat_cadeira_extensora',
    name: 'Cadeira Extensora',
    category: 'Pernas',
    reps: '3x15',
    load: '40kg',
    video_oficial_url: 'https://www.youtube.com/embed/YyvSfVjQeL0'
  },
  {
    id: 'cat_mesa_flexora',
    name: 'Mesa Flexora (Posterior de Coxa)',
    category: 'Pernas',
    reps: '4x12',
    load: '35kg',
    video_oficial_url: 'https://www.youtube.com/embed/1Tq3QdYUuHs'
  },
  {
    id: 'cat_stiff_halteres',
    name: 'Stiff com Halteres',
    category: 'Pernas',
    reps: '4x10-12',
    load: '16kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/JCXUYuzwNrM'
  },
  {
    id: 'cat_elevacao_pelvica',
    name: 'Elevação Pélvica com Barra',
    category: 'Pernas',
    reps: '4x12',
    load: '30kg cada lado',
    video_oficial_url: 'https://www.youtube.com/embed/xDmFkJxPzeM'
  },
  {
    id: 'cat_afundo_passada',
    name: 'Passada / Afundo Caminhando',
    category: 'Pernas',
    reps: '3x20 passos',
    load: '10kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/D7KaRcUTQeE'
  },
  {
    id: 'cat_panturrilha_em_pe',
    name: 'Gêmeos / Panturrilha em Pé',
    category: 'Pernas',
    reps: '4x15-20',
    load: '50kg',
    video_oficial_url: 'https://www.youtube.com/embed/gwLzBJYoWlI'
  },

  // --- OMBROS ---
  {
    id: 'cat_desenvolvimento_halteres',
    name: 'Desenvolvimento com Halteres',
    category: 'Ombros',
    reps: '4x10-12',
    load: '14kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/qEwKCR5JCog'
  },
  {
    id: 'cat_elevacao_lateral',
    name: 'Elevação Lateral com Halteres',
    category: 'Ombros',
    reps: '4x12-15',
    load: '8kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/3VcKaXpzqRo'
  },
  {
    id: 'cat_elevacao_frontal_polia',
    name: 'Elevação Frontal na Polia Baixa',
    category: 'Ombros',
    reps: '3x12',
    load: '10kg',
    video_oficial_url: 'https://www.youtube.com/embed/3VcKaXpzqRo'
  },
  {
    id: 'cat_crucifixo_inverso',
    name: 'Crucifixo Invertido com Halteres',
    category: 'Ombros',
    reps: '4x15',
    load: '7kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/3VcKaXpzqRo'
  },

  // --- BÍCEPS ---
  {
    id: 'cat_rosca_direta_w',
    name: 'Rosca Direta com Barra W',
    category: 'Bíceps',
    reps: '3x10-12',
    load: '10kg cada lado',
    video_oficial_url: 'https://www.youtube.com/embed/kwG2ipFRgfo'
  },
  {
    id: 'cat_rosca_martelo',
    name: 'Rosca Martelo Alternada',
    category: 'Bíceps',
    reps: '3x12',
    load: '12kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/kwG2ipFRgfo'
  },
  {
    id: 'cat_rosca_scott',
    name: 'Rosca Scott na Máquina / Barra W',
    category: 'Bíceps',
    reps: '3x10-12',
    load: '20kg total',
    video_oficial_url: 'https://www.youtube.com/embed/kwG2ipFRgfo'
  },
  {
    id: 'cat_rosca_inclinada',
    name: 'Rosca Inclinada no Banco 45°',
    category: 'Bíceps',
    reps: '3x12',
    load: '10kg cada halter',
    video_oficial_url: 'https://www.youtube.com/embed/kwG2ipFRgfo'
  },

  // --- TRÍCEPS ---
  {
    id: 'cat_triceps_corda',
    name: 'Tríceps na Polia com Corda',
    category: 'Tríceps',
    reps: '4x12-15',
    load: '20kg',
    video_oficial_url: 'https://www.youtube.com/embed/vB5OHsJ3EME'
  },
  {
    id: 'cat_triceps_testa',
    name: 'Tríceps Testa com Halteres / Barra W',
    category: 'Tríceps',
    reps: '3x12',
    load: '10kg cada',
    video_oficial_url: 'https://www.youtube.com/embed/vB5OHsJ3EME'
  },
  {
    id: 'cat_triceps_frances',
    name: 'Tríceps Francês Unilateral',
    category: 'Tríceps',
    reps: '3x12 cada braço',
    load: '8kg halter',
    video_oficial_url: 'https://www.youtube.com/embed/vB5OHsJ3EME'
  },
  {
    id: 'cat_triceps_mergulho',
    name: 'Mergulho no Banco / Paralelas',
    category: 'Tríceps',
    reps: '3x15',
    load: 'Peso Corporal',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },

  // --- ABDÔMEN / CORE ---
  {
    id: 'cat_abdominal_supra_solo',
    name: 'Abdominal Supra no Solo',
    category: 'Abdômen / Core',
    reps: '4x20',
    load: 'Peso Corporal',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },
  {
    id: 'cat_prancha_isometrica',
    name: 'Prancha Frontal Isométrica',
    category: 'Abdômen / Core',
    reps: '4x45-60s',
    load: 'Peso Corporal',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },
  {
    id: 'cat_infra_paralelas',
    name: 'Abdominal Infra nas Paralelas (Elevação de Pernas)',
    category: 'Abdômen / Core',
    reps: '3x15',
    load: 'Peso Corporal',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },
  {
    id: 'cat_abdominal_polia',
    name: 'Abdominal Crunch na Polia Alta',
    category: 'Abdômen / Core',
    reps: '4x15',
    load: '30kg',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },

  // --- CARDIO / FUNCIONAL ---
  {
    id: 'cat_corrida_esteira',
    name: 'Corrida Intervalada na Esteira',
    category: 'Cardio / Funcional',
    reps: '15-20 minutos',
    load: 'Velocidade 7 a 11 km/h',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },
  {
    id: 'cat_burpee_completo',
    name: 'Burpee Completo com Salto',
    category: 'Cardio / Funcional',
    reps: '4x45s',
    load: 'Alta Intensidade',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },
  {
    id: 'cat_bike_ergometrica',
    name: 'Bicicleta Ergométrica (HIIT)',
    category: 'Cardio / Funcional',
    reps: '15 minutos',
    load: 'Resistência Média/Alta',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  },
  {
    id: 'cat_corda_naval',
    name: 'Corda Naval (Ondulações)',
    category: 'Cardio / Funcional',
    reps: '4x30s',
    load: 'Máxima Intensidade',
    video_oficial_url: 'https://www.youtube.com/embed/0pkjOk0EiAk'
  }
];

/**
 * Retorna o video oficial padrao com base no nome do exercicio
 */
export const getDefaultOfficialVideo = (exerciseName) => {
  if (!exerciseName) return 'https://www.youtube.com/embed/rT7DgCr-3pg';
  const clean = exerciseName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  
  const found = EXERCISE_CATALOG.find(item => {
    const itemClean = item.name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
    return itemClean.includes(clean) || clean.includes(itemClean);
  });
  
  if (found && found.video_oficial_url) {
    return found.video_oficial_url;
  }
  
  if (clean.includes('supino inclinado')) return 'https://www.youtube.com/embed/8iPEnn-ltC8';
  if (clean.includes('crossover') || clean.includes('voador') || clean.includes('peck')) return 'https://www.youtube.com/embed/taI4XduLpTk';
  if (clean.includes('supino') || clean.includes('peito') || clean.includes('crucifixo')) return 'https://www.youtube.com/embed/rT7DgCr-3pg';
  if (clean.includes('puxada') || clean.includes('barra fixa') || clean.includes('pull')) return 'https://www.youtube.com/embed/CAwf7n6Luuc';
  if (clean.includes('remada') || clean.includes('costas')) return 'https://www.youtube.com/embed/GZbfZ033f74';
  if (clean.includes('pelvica') || clean.includes('gluteo') || clean.includes('hip thrust')) return 'https://www.youtube.com/embed/xDmFkJxPzeM';
  if (clean.includes('stiff') || clean.includes('terra') || clean.includes('romanian')) return 'https://www.youtube.com/embed/JCXUYuzwNrM';
  if (clean.includes('leg press')) return 'https://www.youtube.com/embed/IZxyjW7MPJQ';
  if (clean.includes('extensora')) return 'https://www.youtube.com/embed/YyvSfVjQeL0';
  if (clean.includes('flexora')) return 'https://www.youtube.com/embed/1Tq3QdYUuHs';
  if (clean.includes('passada') || clean.includes('afundo') || clean.includes('bulgaro')) return 'https://www.youtube.com/embed/D7KaRcUTQeE';
  if (clean.includes('panturrilha') || clean.includes('gemeos')) return 'https://www.youtube.com/embed/gwLzBJYoWlI';
  if (clean.includes('agachamento') || clean.includes('perna')) return 'https://www.youtube.com/embed/ultWZbUMPL8';
  if (clean.includes('desenvolvimento')) return 'https://www.youtube.com/embed/qEwKCR5JCog';
  if (clean.includes('elevacao lateral') || clean.includes('ombro')) return 'https://www.youtube.com/embed/3VcKaXpzqRo';
  if (clean.includes('rosca') || clean.includes('biceps')) return 'https://www.youtube.com/embed/kwG2ipFRgfo';
  if (clean.includes('triceps')) return 'https://www.youtube.com/embed/vB5OHsJ3EME';
  if (clean.includes('abdominal') || clean.includes('prancha') || clean.includes('burpee') || clean.includes('flexao')) return 'https://www.youtube.com/embed/0pkjOk0EiAk';

  return 'https://www.youtube.com/embed/rT7DgCr-3pg';
};

/**
 * Retorna sugestoes rapidas de videos para o exercicio
 */
export const getQuickVideoSuggestions = (exerciseName) => {
  const defaultVideo = getDefaultOfficialVideo(exerciseName);
  const videoId = extractYouTubeId(defaultVideo) || 'rT7DgCr-3pg';
  
  return [
    { 
      id: 'sug_1', 
      title: `Execução Correta: ${exerciseName || 'Exercício'}`, 
      author: 'Treinador Fit Seven', 
      duration: '1:45', 
      embedUrl: defaultVideo, 
      thumbUrl: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg` 
    },
    { 
      id: 'sug_2', 
      title: `Biomecânica e Postura: ${exerciseName || 'Exercício'}`, 
      author: 'Biomecânica Pro', 
      duration: '2:10', 
      embedUrl: 'https://www.youtube.com/embed/CAwf7n6Luuc', 
      thumbUrl: 'https://img.youtube.com/vi/CAwf7n6Luuc/mqdefault.jpg' 
    },
    { 
      id: 'sug_3', 
      title: `Guia Rápido de Execução: ${exerciseName || 'Exercício'}`, 
      author: 'Personal Trainer Oficial', 
      duration: '1:15', 
      embedUrl: 'https://www.youtube.com/embed/ultWZbUMPL8', 
      thumbUrl: 'https://img.youtube.com/vi/ultWZbUMPL8/mqdefault.jpg' 
    }
  ];
};


