import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp, getDefaultWorkouts, getStudentGender, resolveStudentWorkout } from '../context/AppContext';
import { 
  Dumbbell, 
  Ruler, 
  TrendingUp, 
  Target, 
  Timer, 
  QrCode, 
  Droplet, 
  Apple, 
  CreditCard, 
  Bell,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  Award,
  Lock,
  Play,
  Tv,
  Volume2,
  VolumeX,
  Pause,
  FastForward,
  Plus,
  HelpCircle,
  Upload,
  ChevronDown,
  ChevronUp,
  FileText,
  Camera,
  ImageOff,
  BarChart2,
  Scale,
  Download,
  GraduationCap,
  Star,
  Trash2,
  Video,
  User,
  MessageCircle,
  Phone,
  Copy,
  Briefcase,
  ShieldCheck,
  Sparkles,
  ExternalLink
} from 'lucide-react';
import MedalComposer from '../components/MedalComposer';
import FaqSection from '../components/FaqSection';
import GuidedRoutineModal from '../components/GuidedRoutineModal';
import VoiceSettingsPanel from '../components/VoiceSettingsPanel';
import { FEEDBACK_LEVEL_META } from '../utils/studentAnalytics';
import { speakSmart, pickCoachPhrase, stopSpeaking } from '../utils/voiceCoach';
import { 
  formatVideoEmbedUrl, 
  getDefaultOfficialVideo, 
  canEmbedVideoUrl, 
  extractYouTubeId, 
  getExternalWatchUrl, 
  isDirectMediaVideo,
  isEmptyPlaceholderExercise 
} from '../utils/videoService';

const InstagramIcon = ({ size = 16, color = "currentColor" }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const TABS = [
  { id: 'treinos', label: 'Treinos', icon: Dumbbell, desc: 'Ficha de treinos ativa, séries e cronograma de exercícios.' },
  { id: 'medidas', label: 'Medidas', icon: Ruler, desc: 'Histórico de avaliações físicas, dobras cutâneas e circunferências.' },
  { id: 'evolucao', label: 'Evolução', icon: TrendingUp, desc: 'Gráficos de progresso físico, ganho de massa e perda de gordura.' },
  { id: 'metas', label: 'Metas', icon: Target, desc: 'Objetivos pessoais estabelecidos com seu treinador.' },
  { id: 'contador', label: 'Contador', icon: Timer, desc: 'Cronômetro e contador de intervalos para séries de exercícios.' },
  { id: 'checkin', label: 'Check-in', icon: QrCode, desc: 'Código QR para entrada rápida na recepção da academia.' },
  { id: 'hidratacao', label: 'Hidratação', icon: Droplet, desc: 'Registro diário de ingestão de água e metas de consumo.' },
  { id: 'dieta', label: 'Dieta', icon: Apple, desc: 'Plano nutricional, macros diários e receitas recomendadas.' },
  { id: 'financeiro', label: 'Financeiro', icon: CreditCard, desc: 'Histórico de mensalidades, faturas pendentes e métodos de pagamento.' },
  { id: 'feed', label: 'Feed/Avisos', icon: Bell, desc: 'Notícias da academia, comunicados importantes e eventos.' },
  { id: 'faq', label: 'FAQ / Ajuda', icon: HelpCircle, desc: 'Dúvidas frequentes sobre acesso, treinos, contador, vídeos e uso offline.' }
];

const INITIAL_WORKOUT_EXERCISES = [
  { 
    id: 'ex1', 
    name: 'Supino Reto com Barra', 
    category: 'Peito', 
    load: '30kg cada lado', 
    reps: '4 séries de 10', 
    status: 'pendente',
    video_oficial_url: 'https://www.youtube.com/embed/rT7DgCr-3pg',
    video_personalizado_url: '' 
  },
  { 
    id: 'ex2', 
    name: 'Puxada Alta na Polia', 
    category: 'Costas', 
    load: '45kg total', 
    reps: '4 séries de 12', 
    status: 'pendente',
    video_oficial_url: 'https://www.youtube.com/embed/CAwf7n6Luuc',
    video_personalizado_url: ''
  },
  { 
    id: 'ex3', 
    name: 'Agachamento Livre', 
    category: 'Pernas', 
    load: '20kg cada lado', 
    reps: '4 séries de 12', 
    status: 'pendente',
    video_oficial_url: 'https://www.youtube.com/embed/ultWZbUMPL8',
    video_personalizado_url: ''
  },
  { 
    id: 'ex4', 
    name: 'Rosca Direta com Barra W', 
    category: 'Bíceps', 
    load: '10kg cada lado', 
    reps: '3 séries de 12', 
    status: 'pendente',
    video_oficial_url: 'https://www.youtube.com/embed/kwG2ipFRgfo',
    video_personalizado_url: ''
  }
];

const SILHOUETTES = {
  masculino: {
    frente: '/fit-seven/assets/silhouettes/masculino_frente.jpg',
    costas: '/fit-seven/assets/silhouettes/masculino_costas.png',
    perfil: '/fit-seven/assets/silhouettes/masculino_perfil.jpg'
  },
  feminino: {
    frente: '/fit-seven/assets/silhouettes/feminino_frente.jpg',
    costas: '/fit-seven/assets/silhouettes/feminino_costas.png',
    perfil: '/fit-seven/assets/silhouettes/feminino_perfil.jpg'
  }
};

// Abre o HTML VIP em nova aba e dispara impressão automática → usuário salva como PDF
// O HTML já possui @media print configurado pela IA para layout correto de página
const openHtmlAsPdf = (htmlContent, nomeArquivo = 'programa') => {
  // Injeta script de auto-print logo antes do </body>
  const printScript = `
    <script>
      window.addEventListener('load', function() {
        setTimeout(function() {
          document.title = '${nomeArquivo}';
          window.print();
        }, 600);
      });
    <\/script>`;
  const htmlWithPrint = htmlContent.replace(/<\/body>/i, printScript + '</body>');
  const blob = new Blob([htmlWithPrint], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank');
  // Revoga a URL após tempo suficiente para o carregamento
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

const Aluno = () => {
  const { 
    activeTenant, 
    user, 
    currentStudentExercises, 
    updateStudentExercises, 
    submitEvaluation, 
    workoutsByStudent, 
    setVirtualRoute, 
    pendingEvaluations, 
    approvedEvaluations, 
    reportBug,
    usersList,
    updateUserProfile,
    notifications,
    markNotificationAsRead,
    getUnreadNotificationsForUser,
    changePassword,
    tutorialCircunferenciasVideoUrl,
    saveTutorialCircunferenciasVideo,
    originalUser
  } = useApp();
  
  const [showMedalModal, setShowMedalModal] = useState(false);
  const [medalData, setMedalData] = useState({ percentage: 0, isMonthly: false, name: '' });
  const [showProfessorModal, setShowProfessorModal] = useState(false);
  const [copiedPixProfAluno, setCopiedPixProfAluno] = useState(false);
  const [isUpdatingPhoto, setIsUpdatingPhoto] = useState(false);
  const [activePopupNotif, setActivePopupNotif] = useState(null);

  // Primeiro Acesso & Troca Obrigatória de Senha (não dispara em contas de teste dedicadas)
  const [showFirstAccessModal, setShowFirstAccessModal] = useState(
    !user?.isTestAccount && (user?.primeiroAcesso === true || user?.password === '123')
  );
  const [firstAccessPassword, setFirstAccessPassword] = useState('');
  const [firstAccessConfirm, setFirstAccessConfirm] = useState('');
  const [firstAccessError, setFirstAccessError] = useState('');
  const [isSavingFirstPass, setIsSavingFirstPass] = useState(false);

  // Pop-up / Tutorial de Boas-Vindas (Primeira Apresentação do App)
  const isMasterImpersonating = Boolean(originalUser && originalUser.role === 'master');
  const [showWelcomeTourModal, setShowWelcomeTourModal] = useState(() => {
    if (!user?.id) return false;
    // Se for o Master inspecionando/visualizando, não bloqueia e permite ver o tour sem marcar como lido para o aluno real
    const tourKey = `fitseven_welcome_tour_seen_${user.id}`;
    if (localStorage.getItem(tourKey)) return false;
    // Se ainda está pendente o primeiro acesso de senha, espera a senha ser definida
    if (!user?.isTestAccount && (user?.primeiroAcesso === true || user?.password === '123')) return false;
    return true;
  });
  const [dontShowTourAgain, setDontShowTourAgain] = useState(false);

  // Checkbox e controle de 'Não exibir novamente' para Pop-up de Notificação do Professor
  const [dontShowNotifAgain, setDontShowNotifAgain] = useState(false);

  // Localiza o professor do aluno
  const myProfessor = useMemo(() => {
    if (!usersList || usersList.length === 0 || !user) return null;
    if (user.tenantId === 'master' || user.role === 'master' || !user.tenantId) {
      if (!user.nomeProfessorVinculado && !user.professorId) return null;
    }
    return (
      usersList.find(u => u.role === 'professor' && (u.id === user?.tenantId || u.id === user?.professorId)) ||
      (user.tenantId && user.tenantId !== 'master' ? usersList.find(u => u.role === 'professor' && u.tenantId === user?.tenantId) : null)
    );
  }, [usersList, user]);

  // Notificações não lidas para o aluno atual
  const unreadNotifs = useMemo(() => {
    if (!user?.id || !getUnreadNotificationsForUser) return [];
    return getUnreadNotificationsForUser(user.id, user.tenantId);
  }, [user, notifications, getUnreadNotificationsForUser]);

  // Dispara o Pop-up de Notificação quando houver novo vídeo ou mensagem
  // IMPORTANTE: Só abre se o Pop-up de Boas-Vindas / Tour NÃO estiver aberto (evita sobreposição)
  useEffect(() => {
    if (showWelcomeTourModal || showFirstAccessModal) {
      return;
    }
    if (unreadNotifs.length > 0 && !activePopupNotif) {
      // Verifica se o usuário marcou para não exibir essa notificação específica novamente
      const dismissedKey = `fitseven_notif_dismissed_${user?.id}_${unreadNotifs[0].id}`;
      if (!localStorage.getItem(dismissedKey)) {
        setActivePopupNotif(unreadNotifs[0]);
        setDontShowNotifAgain(false);
      }
    }
  }, [unreadNotifs, showWelcomeTourModal, showFirstAccessModal]);

  const handleOpenNotifAction = (notif) => {
    if (!notif) return;
    if (dontShowNotifAgain && user?.id) {
      localStorage.setItem(`fitseven_notif_dismissed_${user.id}_${notif.id}`, 'true');
    }
    if (!isMasterImpersonating && markNotificationAsRead) {
      markNotificationAsRead(notif.id, user.id);
    }
    setActivePopupNotif(null);
    if (notif.actionType === 'open_professor_modal' || notif.type === 'video_incentivo' || notif.type === 'video_apresentacao') {
      setShowProfessorModal(true);
    } else if (notif.actionType === 'open_treinos' || notif.type === 'novo_treino') {
      setActiveTab('treinos');
    }
  };

  const handleDismissNotif = (notif) => {
    if (!notif) return;
    if (dontShowNotifAgain && user?.id) {
      localStorage.setItem(`fitseven_notif_dismissed_${user.id}_${notif.id}`, 'true');
    }
    if (!isMasterImpersonating && markNotificationAsRead) {
      markNotificationAsRead(notif.id, user.id);
    }
    setActivePopupNotif(null);
  };

  const hasNewProfessorVideo = unreadNotifs.some(n => n.type === 'video_incentivo' || n.type === 'video_apresentacao');

  const handleStudentAvatarUpload = async (file) => {
    if (!file || !user?.id) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result;
      setIsUpdatingPhoto(true);
      try {
        await updateUserProfile(user.id, { fotoPerfil: base64 });
      } catch (e) {
        console.error('Erro ao atualizar foto de perfil:', e);
      } finally {
        setIsUpdatingPhoto(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyProfPix = (pixKey) => {
    if (!pixKey) return;
    navigator.clipboard.writeText(pixKey);
    setCopiedPixProfAluno(true);
    setTimeout(() => setCopiedPixProfAluno(false), 2500);
  };

  // Gestão do Vídeo Tutorial de Circunferências (Apenas para o Administrador/Master)
  const isMasterUser = user?.role === 'master' || user?.id === 'u8' || user?.cpf === '069.977.434-98';
  const [showTutorialVideoModal, setShowTutorialVideoModal] = useState(false);
  const [tutorialVideoInputUrl, setTutorialVideoInputUrl] = useState('');
  const [isUploadingTutorialVideo, setIsUploadingTutorialVideo] = useState(false);
  const [isPlayingTutorialVideo, setIsPlayingTutorialVideo] = useState(false);

  const handleTutorialVideoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 35 * 1024 * 1024) {
      alert('O vídeo selecionado é muito grande. Para melhor desempenho, utilize vídeos de até 35MB ou cole um link do YouTube.');
    }
    setIsUploadingTutorialVideo(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Video = reader.result;
      if (saveTutorialCircunferenciasVideo) {
        await saveTutorialCircunferenciasVideo(base64Video);
      }
      setIsUploadingTutorialVideo(false);
      setShowTutorialVideoModal(false);
      alert('Vídeo tutorial de circunferências atualizado com sucesso!');
    };
    reader.onerror = () => {
      alert('Erro ao carregar o arquivo de vídeo.');
      setIsUploadingTutorialVideo(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveTutorialVideoLink = async (e) => {
    e.preventDefault();
    if (!tutorialVideoInputUrl.trim()) return;
    const formattedUrl = formatVideoEmbedUrl(tutorialVideoInputUrl.trim());
    if (saveTutorialCircunferenciasVideo) {
      await saveTutorialCircunferenciasVideo(formattedUrl);
    }
    setShowTutorialVideoModal(false);
    setTutorialVideoInputUrl('');
    alert('Link do vídeo tutorial salvo com sucesso!');
  };

  const handleRemoveTutorialVideo = async () => {
    if (window.confirm('Deseja remover o vídeo tutorial de circunferências?')) {
      if (saveTutorialCircunferenciasVideo) {
        await saveTutorialCircunferenciasVideo('');
      }
      setShowTutorialVideoModal(false);
      setIsPlayingTutorialVideo(false);
    }
  };

  const handleSaveFirstAccessPassword = async (e) => {
    if (e) e.preventDefault();
    setFirstAccessError('');
    if (firstAccessPassword !== firstAccessConfirm) {
      setFirstAccessError('As senhas digitadas não coincidem.');
      return;
    }
    if (firstAccessPassword.length < 3) {
      setFirstAccessError('A nova senha deve ter no mínimo 3 caracteres.');
      return;
    }

    setIsSavingFirstPass(true);
    try {
      await changePassword(user.id, firstAccessPassword);
      setShowFirstAccessModal(false);
      const tourKey = `fitseven_welcome_tour_seen_${user?.id}`;
      if (!localStorage.getItem(tourKey)) {
        setShowWelcomeTourModal(true);
      }
    } catch (err) {
      setFirstAccessError(err.message || 'Erro ao definir nova senha.');
    } finally {
      setIsSavingFirstPass(false);
    }
  };

  const handleCloseWelcomeTour = (goToMedidas = false) => {
    // Se o usuário marcou a caixa "Não exibir novamente" (ou se não for Master visualizando e optou por não ver mais)
    if (user?.id) {
      if (dontShowTourAgain || !isMasterImpersonating) {
        if (dontShowTourAgain) {
          localStorage.setItem(`fitseven_welcome_tour_seen_${user.id}`, 'true');
        }
      }
    }
    setShowWelcomeTourModal(false);
    if (goToMedidas) {
      setActiveTab('medidas');
    }
  };

  const userDbData = workoutsByStudent && workoutsByStudent[user?.id];
  const isVip = user?.isVip || (userDbData && userDbData.isVip);
  const dataCadastro = user?.data_cadastro || "2026-05-10T12:00:00.000Z";
  const dataAtivacaoVip = user?.data_ativacao_vip || (userDbData && userDbData.data_ativacao_vip) || "2026-06-01T12:00:00.000Z";

  const calculateVipDaysLeft = () => {
    if (!isVip) return 0;
    const activationDate = new Date(dataAtivacaoVip);
    const now = new Date();
    const diffTime = now - activationDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, 30 - diffDays);
  };

  const vipDaysLeft = calculateVipDaysLeft();

  const [activeTab, setActiveTab] = useState('treinos');
  const [activeSplit, setActiveSplit] = useState('A');
  const [lightboxPhoto, setLightboxPhoto] = useState(null); // { url, label } ou null
  
  // Estado de exercícios sincronizado com o contexto global (Fluxo Híbrido)
  const [exercises, setExercises] = useState([]);
  const [workoutSessionFinished, setWorkoutSessionFinished] = useState(false);
  const [finishedSplits, setFinishedSplits] = useState(() => {
    try {
      const userKey = user?.id || 'u1784223991987';
      const saved = localStorage.getItem(`fitseven-finished-splits-${userKey}`);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });
  const [auditLog, setAuditLog] = useState([]);

  const [lastEvalDate, setLastEvalDate] = useState(null);

  const isSplitDone = (splitToCheck) => {
    // 1. Verifica se tem histórico de treino concluído hoje de forma robusta e cross-browser
    const today = new Date();
    
    // DESBLOQUEIO DE DOMINGO: Aos domingos, nenhum treino aparece como bloqueado
    if (today.getDay() === 0) {
      return false; 
    }

    const isSameDay = (d1, d2) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
    
    const allEvals = [...(approvedEvaluations || []), ...(pendingEvaluations || [])];
    const historyDone = allEvals.some(ev => {
      if (ev.userId !== user?.id || !ev.formData?.workoutCompleted || ev.formData?.split !== splitToCheck) return false;
      const evDate = new Date(ev._approvedAt || ev.date || ev.created_at || 0);
      return isSameDay(evDate, today);
    });
    
    // 2. Mantém compatibilidade com estado otimista/local
    return historyDone || finishedSplits.includes(splitToCheck);
  };

  useEffect(() => {
    const hasWorkout = workoutsByStudent && workoutsByStudent[user?.id];
    const hasPending = pendingEvaluations && pendingEvaluations.some(ev => ev.userId === user?.id);
    
    // Se não tem treino ativo e não tem avaliação pendente, ignora o cooldown simulado
    if (!hasWorkout && !hasPending) {
      setLastEvalDate(null);
      return;
    }

    const saved = localStorage.getItem(`fitseven-last-eval-${user?.id || 'u3'}`);
    if (saved) {
      setLastEvalDate(new Date(saved));
    } else if (user?.id === 'u3') {
      const d = new Date();
      d.setDate(d.getDate() - 20);
      setLastEvalDate(d);
    } else {
      setLastEvalDate(null);
    }
  }, [workoutsByStudent, pendingEvaluations, user?.id]);

  useEffect(() => {
    const getStartOfWeek = () => {
      const now = new Date();
      const day = now.getDay();
      const diff = now.getDate() - day;
      const startOfWeek = new Date(now.setDate(diff));
      startOfWeek.setHours(0, 0, 0, 0);
      return startOfWeek;
    };

    const loadExercises = (exs) => {
      const mostRecentCompletion = exs.reduce((latest, ex) => {
        if (ex.completedAt && new Date(ex.completedAt) > latest) {
          return new Date(ex.completedAt);
        }
        return latest;
      }, new Date(0));

      const startOfWeek = getStartOfWeek();
      const hasCompletedExercises = exs.some(e => e.status === 'concluido' || e.completedAt);
      
      // If there are completed exercises, but none of them were completed in the current week (Sunday->Saturday)
      // then we are in a new week, so reset them to pendente.
      if (hasCompletedExercises && mostRecentCompletion < startOfWeek) {
        setFinishedSplits([]);
        localStorage.removeItem(`fitseven-finished-splits-${user?.id || 'u3'}`);
        return exs.map(e => ({ ...e, status: 'pendente' }));
      }
      return exs;
    };

    const studentData = workoutsByStudent?.[user?.id];
    const resolvedWorkout = resolveStudentWorkout(user, studentData);
    const hasVipHtml = resolvedWorkout.isVip && resolvedWorkout.hasCustomWorkout && studentData?.vipHtml;

    if (hasVipHtml) {
      try {
        const html = studentData.vipHtml;
        const domParser = new DOMParser();
        const doc = domParser.parseFromString(html, 'text/html');

        // ── ESCOPO: apenas a seção de treino, ignorando nutrição/recuperação ──
        // Tenta achar a div exata com id="treino" para evitar capturar páginas erradas
        const treinoRoot = doc.getElementById('treino') || doc.querySelector('#treino') || doc.body;

        const parsed = [];
        const splitLetters = ['A', 'B', 'C', 'D', 'E'];
        const dayClassMap = { day1: 'A', day2: 'B', day3: 'C', day4: 'D', day5: 'E' };
        const catMap = {
          A: 'Pernas/Quadríceps',
          B: 'Costas/Core',
          C: 'Glúteo/Posterior',
          D: 'Superiores',
          E: 'Inferiores Completos'
        };

        // ── ESTRATÉGIA 1: div.exercise-main dentro do #treino ────────────────
        // Estrutura: <div class="exercise-main"><strong>Nome</strong><span>4x10</span></div>
        const exerciseMains = treinoRoot.querySelectorAll('.exercise-main');

        exerciseMains.forEach((el, idx) => {
          const name = el.querySelector('strong')?.textContent?.trim() || '';
          const reps = el.querySelector('span')?.textContent?.trim() || '';

          if (!name || name.length < 4) return;

          // Detectar split percorrendo ancestors até achar .day1-.day5
          let split = 'A';
          let node = el.parentElement;
          for (let d = 0; d < 15 && node; d++) {
            let found = false;
            for (const [cls, letter] of Object.entries(dayClassMap)) {
              if (node.classList && node.classList.contains(cls)) {
                split = letter;
                found = true;
                break;
              }
            }
            if (found) break;
            node = node.parentElement;
          }

          // Pegar a nota (.note) do li pai como observação de carga
          const liEl = el.closest ? el.closest('li') : null;
          const note = liEl?.querySelector('.note')?.textContent?.trim() || '';

          // Detectar se é seção de Preparação/Aquecimento
          const sectionTitle = el.closest ? 
            (el.closest('.workout-section')?.querySelector('.section-title')?.textContent?.toLowerCase() || '') : '';
          const isPrep = sectionTitle.includes('prepara') || sectionTitle.includes('aquec');

          parsed.push({
            id: `vip-${split}-${idx}`,
            split,
            name: name.substring(0, 80),
            category: catMap[split] || split,
            load: note || 'Conforme orientação do treino',
            reps: reps || '4 séries de 10',
            isPrep,
            status: 'pendente',
            video_oficial_url: '',
            video_personalizado_url: ''
          });
        });

        // ── ESTRATÉGIA 2: li > strong dentro do #treino (outros formatos de IA) ─
        if (parsed.length === 0) {
          let exCounter = 0;
          treinoRoot.querySelectorAll('li').forEach((item) => {
            const name = item.querySelector('strong')?.textContent?.trim() || '';
            const reps = item.querySelector('span:not(.note)')?.textContent?.trim() || '';
            if (!name || name.length < 4) return;
            // Ignorar itens que parecem dias/avisos, não exercícios
            const lowName = name.toLowerCase();
            if (lowName.startsWith('dia ') || lowName.startsWith('treino ') || lowName.startsWith('protocolo')) return;
            exCounter++;
            parsed.push({
              id: `vip-li-${exCounter}`,
              split: splitLetters[Math.min(Math.floor(exCounter / 6), 4)],
              name: name.substring(0, 80),
              category: 'VIP',
              load: item.querySelector('.note')?.textContent?.trim() || 'Conforme orientação',
              reps: reps || '4 séries de 10',
              status: 'pendente',
              video_oficial_url: '',
              video_personalizado_url: ''
            });
          });
        }

        if (parsed.length > 0) {
          // Reclassificação inteligente de categoria
          const finalParsed = parsed.map(ex => {
            const lowName = ex.name.toLowerCase();
            let finalCategory = ex.category;
            if (lowName.includes('esteira') || lowName.includes('caminhada') || lowName.includes('corrida') || lowName.includes('elíptico') || lowName.includes('bike') || lowName.includes('bicicleta') || lowName.includes('cardio') || lowName.includes('mobilidade') || lowName.includes('alongamento') || lowName.includes('aquecimento')) {
              finalCategory = 'Cardio';
            } else if (lowName.includes('manguito') || lowName.includes('desenvolvimento') || lowName.includes('elevação lateral') || lowName.includes('ombro')) {
              finalCategory = 'Ombros';
            } else if (lowName.includes('supino') || lowName.includes('peito') || lowName.includes('crucifixo') || lowName.includes('fly')) {
              finalCategory = 'Peitoral';
            } else if (lowName.includes('puxada') || lowName.includes('remada') || lowName.includes('costas')) {
              finalCategory = 'Costas';
            } else if (lowName.includes('agachamento') || lowName.includes('leg press') || lowName.includes('extensora') || lowName.includes('pernas')) {
              finalCategory = 'Pernas';
            }
            return { ...ex, category: finalCategory };
          });

          // Sincroniza a lista de treinos concluídos apenas se houver dados novos no banco, caso contrário mantém o cache local mais recente
          if (Array.isArray(studentData.finishedSplits) && studentData.finishedSplits.length > 0) {
            setFinishedSplits(studentData.finishedSplits);
            localStorage.setItem(`fitseven-finished-splits-${user.id}`, JSON.stringify(studentData.finishedSplits));
          }

          // Se o banco de dados já possuir exercises com status/realLoad salvos, mescla para não perder o progresso
          if (studentData?.exercises && studentData.exercises.length > 0) {
            const merged = finalParsed.map(pEx => {
              const savedEx = studentData.exercises.find(se => se.name === pEx.name || se.id === pEx.id);
              const customVideo = getSavedCustomVideo(user?.id, pEx) || savedEx?.video_personalizado_url || pEx.video_personalizado_url || '';
              const officialVideo = pEx.video_oficial_url || savedEx?.video_oficial_url || getDefaultOfficialVideo(pEx.name);

              if (savedEx) {
                return {
                  ...pEx,
                  status: savedEx.status || 'pendente',
                  completedAt: savedEx.completedAt,
                  realSets: savedEx.realSets,
                  realLoad: savedEx.realLoad,
                  video_personalizado_url: customVideo,
                  video_oficial_url: officialVideo,
                  metaAtingida100: savedEx.metaAtingida100,
                  feedbackDificuldade: savedEx.feedbackDificuldade,
                  feedbackNivel: savedEx.feedbackNivel || null,
                  feedbackAt: savedEx.feedbackAt || null
                };
              }
              return {
                ...pEx,
                video_personalizado_url: customVideo,
                video_oficial_url: officialVideo
              };
            });
            console.log(`[VIP Parser] Mesclado com status do banco. Total: ${merged.length} exercícios.`);
            setExercises(loadExercises(merged));
            return;
          }

          // Se não há exercícios no banco mas há URLs salvas no local ou biblioteca padrão
          const finalWithLocal = finalParsed.map(ex => {
            const customVideo = getSavedCustomVideo(user?.id, ex) || ex.video_personalizado_url || '';
            const officialVideo = ex.video_oficial_url || getDefaultOfficialVideo(ex.name);
            return {
              ...ex,
              video_personalizado_url: customVideo,
              video_oficial_url: officialVideo
            };
          });

          console.log(`[VIP Parser] OK: ${finalWithLocal.length} exercícios.`);
          setExercises(loadExercises(finalWithLocal));
          return;
        }
        
        // Se falhar o parsing do HTML mas o banco possui exercícios salvos pré-estruturados, usa-os
        if (studentData?.exercises && studentData.exercises.length > 0) {
          if (Array.isArray(studentData.finishedSplits) && studentData.finishedSplits.length > 0) {
            setFinishedSplits(studentData.finishedSplits);
            localStorage.setItem(`fitseven-finished-splits-${user.id}`, JSON.stringify(studentData.finishedSplits));
          }
          const enrichedSaved = studentData.exercises.map(ex => ({
            ...ex,
            video_personalizado_url: getSavedCustomVideo(user?.id, ex) || ex.video_personalizado_url || '',
            video_oficial_url: ex.video_oficial_url || getDefaultOfficialVideo(ex.name)
          }));
          console.log(`[VIP Fallback] Usando ${enrichedSaved.length} exercícios pré-estruturados do banco.`);
          setExercises(loadExercises(enrichedSaved));
          return;
        }
        
        console.warn('[VIP Parser] Nenhum exercício encontrado no escopo do #treino.');
      } catch (err) {
        console.warn('[VIP Parser] Erro:', err);
      }
    }

    // Fallback garantido: entrega plano padrão calibrado por gênero (homem ou mulher)
    // Para alunos BÁSICOS ou alunos VIP que ainda não têm treino montado nem pela IA nem pelo Personal
    const baseExercises = (resolvedWorkout.exercises && resolvedWorkout.exercises.length > 0)
      ? resolvedWorkout.exercises
      : getDefaultWorkouts(user);

    const enrichedFree = (baseExercises || []).map(ex => ({
      ...ex,
      video_personalizado_url: getSavedCustomVideo(user?.id, ex) || ex.video_personalizado_url || '',
      video_oficial_url: ex.video_oficial_url || getDefaultOfficialVideo(ex.name)
    }));
    console.log(`[Aluno Workout] Entregando ${enrichedFree.length} exercícios (${resolvedWorkout.source}) para gênero:`, getStudentGender(user));
    setExercises(loadExercises(enrichedFree));
  }, [currentStudentExercises, workoutsByStudent, user?.id, user?.sexoBiologico, user?.isVip]);

  // Estados dos recursos interativos
  const [activeVideoEx, setActiveVideoEx] = useState(null);
  const [tempCustomUrl, setTempCustomUrl] = useState('');
  const [videoSourceTab, setVideoSourceTab] = useState('professor'); // 'professor' (prioritário por padrão) ou 'aluno'
  const [videoEmbedStatus, setVideoEmbedStatus] = useState('ready'); // 'ready' | 'fallback'

  // Estados do Assistente em Tempo Real (Ativado por Exercício)
  const [activeAssistantExId, setActiveAssistantExId] = useState(null); // armazena o id do exercício ativo
  const [assistantPhase, setAssistantPhase] = useState('preparacao'); // 'execucao' ou 'descanso'
  const [assistantTimer, setAssistantTimer] = useState(0);
  const [assistantRunning, setAssistantRunning] = useState(false);

  // Estados da aba Contador / Temporizador de Treino e Descanso
  const [counterMode, setCounterMode] = useState('descanso'); // 'descanso' (regressivo) | 'cronometro' (progressivo)
  const [counterPresetSec, setCounterPresetSec] = useState(60);
  const [counterSeconds, setCounterSeconds] = useState(60);
  const [counterRunning, setCounterRunning] = useState(false);
  const [counterVoiceAlert, setCounterVoiceAlert] = useState(true);
  const [counterSetsDone, setCounterSetsDone] = useState(0);

  // Validação leve de disponibilidade do vídeo ao abrir o modal (evita tela preta)
  useEffect(() => {
    if (!activeVideoEx) {
      setVideoEmbedStatus('ready');
      return;
    }
    const officialVideo = activeVideoEx.video_oficial_url || getDefaultOfficialVideo(activeVideoEx.name);
    const customVideo = activeVideoEx.video_personalizado_url;
    const rawUrl = videoSourceTab === 'professor' ? (officialVideo || customVideo) : (customVideo || officialVideo);
    if (!rawUrl) {
      setVideoEmbedStatus('ready');
      return;
    }
    if (isDirectMediaVideo(rawUrl)) {
      setVideoEmbedStatus('ready');
      return;
    }
    if (!canEmbedVideoUrl(rawUrl)) {
      setVideoEmbedStatus('fallback');
      return;
    }
    const embedResolved = formatVideoEmbedUrl(rawUrl, activeVideoEx.name);
    const ytId = extractYouTubeId(embedResolved);
    if (!ytId) {
      setVideoEmbedStatus('ready');
      return;
    }
    let cancelled = false;
    setVideoEmbedStatus('ready');
    fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${ytId}&format=json`)
      .then((res) => {
        if (!cancelled && !res.ok) {
          setVideoEmbedStatus('fallback');
        }
      })
      .catch(() => {
        // Se rede/CORS bloquear o oEmbed, mantém player + botão de fallback externo abaixo
      });
    return () => { cancelled = true; };
  }, [activeVideoEx, videoSourceTab]);

  // Motor do Contador / Temporizador da aba Contador (com contagem final pontual 3-2-1 prioritária)
  useEffect(() => {
    if (!counterRunning) return;
    const intervalId = setInterval(() => {
      setCounterSeconds((prev) => {
        if (counterMode === 'descanso') {
          const next = prev - 1;
          // Contagem final (3, 2, 1) com prioridade absoluta para sair limpa e pontual
          if (next >= 1 && next <= 3) {
            playBeep(800, 0.08);
            if (counterVoiceAlert) {
              speakText(`${next}`, { priority: 'countdown', isCountdownDigit: true });
            }
          }
          if (next <= 0) {
            setCounterRunning(false);
            playBeep(1100, 0.2);
            if (counterVoiceAlert) {
              speakText(pickCoachPhrase('fim_descanso', { nome: user?.name }), { priority: 'critical' });
            }
            return 0;
          }
          return next;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(intervalId);
  }, [counterRunning, counterMode, counterVoiceAlert, user?.name]);

  const formatTimerMMSS = (totalSec) => {
    const safe = Math.max(0, Number(totalSec) || 0);
    const mins = Math.floor(safe / 60);
    const secs = safe % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSelectCounterPreset = (sec) => {
    setCounterRunning(false);
    setCounterMode('descanso');
    setCounterPresetSec(sec);
    setCounterSeconds(sec);
  };

  const handleSwitchCounterMode = (mode) => {
    setCounterRunning(false);
    setCounterMode(mode);
    setCounterSeconds(mode === 'descanso' ? counterPresetSec : 0);
  };

  const handleResetCounter = () => {
    setCounterRunning(false);
    setCounterSeconds(counterMode === 'descanso' ? counterPresetSec : 0);
  };

  const handleToggleCounterRun = () => {
    const willRun = !counterRunning;
    const startVal = (willRun && counterMode === 'descanso' && counterSeconds <= 0) ? counterPresetSec : counterSeconds;
    if (willRun && counterMode === 'descanso' && counterSeconds <= 0) {
      setCounterSeconds(counterPresetSec);
    }
    setCounterRunning(willRun);
    if (willRun && counterMode === 'descanso' && counterVoiceAlert && startVal > 6) {
      speakText(pickCoachPhrase('descanso', { nome: user?.name, segundos: startVal }), { priority: 'high' });
    }
  };

  // Estados da aba Medidas/Avaliação
  const [activeAccordion, setActiveAccordion] = useState('identificacao');
  const [medidasSubmitted, setMedidasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Estados do Formulário de Medidas
  const [formData, setFormData] = useState({
    // Seção 1: Identificação/Objetivos
    nome: user?.name || '',
    sexoBiologico: 'masculino', // Novo campo
    idade: '', // Novo campo
    objetivo: 'hipertrofia',
    historicoAtividade: 'moderado',
    descricaoRotina: '', // Campo de texto livre para rotina
    // Seção 2: Composição Básica
    peso: '',
    altura: '',
    // Seção 3: Circunferências
    pescoco: '',
    peitoral: '', // Novo
    cintura: '',
    abdomen: '',
    quadril: '', // Novo
    braçoEsq: '',
    braçoDir: '',
    coxaEsqSuperior: '',
    coxaEsqInferior: '',
    coxaDirSuperior: '',
    coxaDirInferior: '',
    panturrilhaEsq: '', // Novo
    panturrilhaDir: '', // Novo
    // Seção 4: Logística e Hábitos
    frequenciaSemanal: '3',
    nivelExperiencia: 'intermediario',
    horasSono: '7',
    refeicoesDiarias: '4',
    // Novos campos da seção 4
    tempoSessao: '',
    equipamentos: 'completa',
    lesoes: '',
    preferencias: '',
    restricoesAlimentares: '',
    preferenciasAlimentares: '',
    qualidadeSono: '5',
    hidratacaoAtual: '',
    suplementos: '',
    nivelAtividade: 'sentado',
    // Seção 5: Triagem de Saúde (PAR-Q) - Mandatórios
    parqCardiaco: null,
    parqDorPeito: null,
    parqMedicamento: null,
    parqTermo: false,
    // Seção 6: Composição Avançada (Opcionais)
    percentualGordura: '',
    massaMagra: '',
    gorduraVisceral: '',
    fcRepouso: '',
    // Arquivos e Fotos (Novos campos)
    laudoFile: null,
    fotoFrente: '',
    fotoCostas: '',
    fotoPerfil: ''
  });

  const [activeTooltip, setActiveTooltip] = useState(null);
  const timerRef = useRef(null);

  // Estados para modais de Reporte de Bug, Confirmação de Repetições e Rotina Guiada
  const [reportModalEx, setReportModalEx] = useState(null); // ex ou null
  const [reportText, setReportText] = useState('');
  const [confirmModalEx, setConfirmModalEx] = useState(null); // { id, currentSetsVal, currentLoadVal } ou null
  const [confirmReached100, setConfirmReached100] = useState(null); // 'yes' | 'no' | null
  const [confirmObs, setConfirmObs] = useState('');
  const [confirmFeedbackNivel, setConfirmFeedbackNivel] = useState('ok');
  const [showGuidedRoutine, setShowGuidedRoutine] = useState(false);
  const [showVoiceSettingsModal, setShowVoiceSettingsModal] = useState(false);

  // Salvar feedback rápido por exercício (Fácil / OK / Difícil)
  const handleSetExerciseFeedback = (exId, nivel, opts = {}) => {
    const nowIso = new Date().toISOString();
    const targetEx = exercises.find((e) => e.id === exId);
    const updated = exercises.map((ex) =>
      ex.id === exId
        ? {
            ...ex,
            feedbackNivel: nivel,
            feedbackAt: nowIso
          }
        : ex
    );
    setExercises(updated);
    updateStudentExercises(updated, finishedSplits).catch((err) => {
      console.warn('Feedback mantido localmente para sincronização:', err);
    });
    // Fala contextual (apenas se não houver contagem ativa do Assistente de Série)
    const isNearCountdown = Boolean(activeAssistantExId && assistantRunning && assistantTimer <= 6);
    if (!opts.silent && !isNearCountdown) {
      const ctx = nivel === 'dificil' ? 'feedback_dificil' : nivel === 'facil' ? 'feedback_facil' : 'incentivo_geral';
      speakText(pickCoachPhrase(ctx, { nome: user?.name, exercicio: targetEx?.name }), { priority: 'high' });
    }
  };

  // Conclusão rápida de exercício diretamente pela Rotina Guiada
  const handleQuickCompleteFromRoutine = (ex) => {
    if (!ex) return;
    const nowIso = new Date().toISOString();
    const defaults = getExRepsAndSets(ex);
    const updated = exercises.map((item) =>
      item.id === ex.id
        ? {
            ...item,
            status: 'concluido',
            completedAt: nowIso,
            realSets: item.realSets !== undefined ? item.realSets : defaults.sets,
            realLoad: item.realLoad || item.load || 'Peso do Corpo',
            metaAtingida100: true,
            feedbackNivel: item.feedbackNivel || 'ok',
            feedbackAt: item.feedbackAt || nowIso
          }
        : item
    );
    setExercises(updated);
    updateStudentExercises(updated, finishedSplits).catch((err) => {
      console.warn('Conclusão mantida localmente para sincronização:', err);
    });
    playBeep(900, 0.1);
  };

  const currentTabInfo = TABS.find(t => t.id === activeTab) || TABS[0];
  const IconComponent = currentTabInfo.icon;

  // Carrega rascunho temporário digitado ou histórico anterior para autocompletar e evitar redigitar tudo
  useEffect(() => {
    if (!user?.id) return;
    
    // 1. Tentar ler do rascunho temporário (rascunho de digitação atual)
    const draft = localStorage.getItem(`fitseven-draft-eval-${user.id}`);
    if (draft) {
      try {
        const parsed = JSON.parse(draft);
        setFormData(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.error('Erro ao ler rascunho de avaliação:', e);
      }
    } else {
      // 2. Se não houver rascunho ativo, autocompleta com a última avaliação que já está aprovada/cadastrada ou do histórico de evolução
      const savedLastEvalData = localStorage.getItem(`fitseven-last-eval-data-${user.id}`);
      if (savedLastEvalData) {
        try {
          const parsed = JSON.parse(savedLastEvalData);
          // Remove apenas fotos, termos e campos de arquivo para que ele faça upload das fotos novas, mas mantendo todas as medidas e questionários preenchidos
          const autocompleteData = { ...parsed };
          delete autocompleteData.fotoFrente;
          delete autocompleteData.fotoFrenteBase64;
          delete autocompleteData.fotoCostas;
          delete autocompleteData.fotoCostasBase64;
          delete autocompleteData.fotoPerfil;
          delete autocompleteData.fotoPerfilBase64;
          delete autocompleteData.laudoFile;
          delete autocompleteData.laudoFileBase64;
          autocompleteData.parqTermo = false; // Exige novo aceite por segurança jurídica
          
          setFormData(prev => ({ ...prev, ...autocompleteData }));
        } catch (e) {
          console.error('Erro ao carregar autocompletar anterior:', e);
        }
      }
    }
    // 3. Inicializar splits concluídos de forma redundante e síncrona usando uma chave universal estável
    const userKey = user?.id || 'u3';
    const savedSplits = localStorage.getItem(`fitseven-finished-splits-${userKey}`);
    if (savedSplits) {
      try {
        setFinishedSplits(JSON.parse(savedSplits));
      } catch (e) {
        console.error('Erro ao ler splits concluídos:', e);
      }
    }
  }, [user, user?.id]);

  // Handlers para o Form de Medidas com Auto-Save de Rascunho
  const handleInputChange = (field, value) => {
    setFormData(prev => {
      const next = { ...prev, [field]: value };
      // Salva em tempo real no localStorage para não perder a digitação
      localStorage.setItem(`fitseven-draft-eval-${user?.id || 'u3'}`, JSON.stringify(next));
      return next;
    });
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData(prev => ({ 
          ...prev, 
          laudoFile: file.name,
          laudoFileBase64: reader.result 
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Função para comprimir imagens em Base64 no navegador via Canvas para evitar estouro de rede
  const compressImageBase64 = (base64Str, maxWidth = 800, quality = 0.7) => {
    return new Promise((resolve) => {
      // Se não for imagem ou não for base64 completo, retorna direto
      if (!base64Str || !base64Str.startsWith('data:image/')) {
        resolve(base64Str);
        return;
      }
      const img = new Image();
      img.src = base64Str;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const compressed = canvas.toDataURL('image/jpeg', quality);
        resolve(compressed);
      };
      img.onerror = () => {
        resolve(base64Str); // Fallback caso falhe na leitura
      };
    });
  };

  const handleMedidasSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    // Validação da triagem obrigatória PAR-Q
    if (formData.parqCardiaco === null || formData.parqDorPeito === null || formData.parqMedicamento === null) {
      alert('Por favor, responda todas as perguntas de Triagem de Saúde (PAR-Q). Ela é obrigatória por motivos de segurança jurídica.');
      setActiveAccordion('parq');
      return;
    }

    if (!formData.parqTermo) {
      alert('Você deve aceitar o Termo de Responsabilidade para enviar os dados.');
      setActiveAccordion('parq');
      return;
    }

    setIsSubmitting(true);

    try {
      // Compactar as imagens Base64 antes do envio para evitar estouro de limite do Supabase e timeouts
      const compressedFrente = await compressImageBase64(formData.fotoFrenteBase64);
      const compressedCostas = await compressImageBase64(formData.fotoCostasBase64);
      const compressedPerfil = await compressImageBase64(formData.fotoPerfilBase64);
      
      // Laudo clínico: Se for imagem, comprime. Se for PDF, mantém original (Base64 do PDF não inicia com data:image/)
      const compressedLaudo = await compressImageBase64(formData.laudoFileBase64);

      const finalData = {
        ...formData,
        fotoFrenteBase64: compressedFrente,
        fotoCostasBase64: compressedCostas,
        fotoPerfilBase64: compressedPerfil,
        laudoFileBase64: compressedLaudo
      };

      await submitEvaluation(finalData);
      setLastEvalDate(new Date());
      setMedidasSubmitted(true);
      
      // Salva em localStorage os dados enviados para autocompletar avaliações futuras (mantendo apenas dados leves)
      const lightData = { ...finalData };
      delete lightData.fotoFrenteBase64;
      delete lightData.fotoCostasBase64;
      delete lightData.fotoPerfilBase64;
      delete lightData.laudoFileBase64;
      localStorage.setItem(`fitseven-last-eval-data-${user?.id || 'u3'}`, JSON.stringify(lightData));
      
      // Limpa o rascunho temporário ativo pois o formulário já foi enviado
      localStorage.removeItem(`fitseven-draft-eval-${user?.id || 'u3'}`);
      
      alert('Avaliação física submetida com sucesso! Aguarde a aprovação do seu treinador.');
    } catch (err) {
      console.error(err);
      alert('Erro ao enviar avaliação: ' + (err.message || 'Erro de conexão com o banco de dados.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const speakText = (text, optionsOrCallback) => {
    if (typeof optionsOrCallback === 'function') {
      return speakSmart(text, { priority: 'high', onEnd: optionsOrCallback });
    }
    return speakSmart(text, optionsOrCallback || { priority: 'normal' });
  };

  const playBeep = (frequency = 600, duration = 0.15) => {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch (err) {
      console.warn(err);
    }
  };

  useEffect(() => {
    if (activeAssistantExId && assistantRunning && assistantTimer > 0) {
      timerRef.current = setInterval(() => {
        setAssistantTimer(prev => {
          const next = prev - 1;

          // Executa a inteligência apenas se a fase for 'execucao'
          if (assistantPhase === 'execucao') {
            // 1. Contagem regressiva final (5, 4, 3, 2, 1) — PRIORIDADE ABSOLUTA: cancela qualquer frase motivacional
            if (next >= 1 && next <= 5) {
              speakText(`${next}`, { priority: 'countdown', isCountdownDigit: true });
            }

            // 2. Estímulo curto de Reta Final aos 8 segundos (janela curta para encerrar antes do 5-4-3-2-1)
            if (next === 8) {
              speakText(pickCoachPhrase('ultima_serie', { nome: user?.name }), { priority: 'normal' });
            }

            // 3. Incentivo de meio de série apenas em janelas livres (next === 30 ou 15, longe da contagem final)
            if (next === 30 || next === 15) {
              speakText(pickCoachPhrase('meio_serie', { nome: user?.name }), { priority: 'normal' });
            }
          }

          // Bipes de aviso finais (3s, 2s, 1s) continuam ocorrendo
          if (next === 3 || next === 2 || next === 1) {
            playBeep(800, 0.08);
          }

          if (next === 0) {
            playBeep(1200, 0.3);
            handlePhaseTransition();
          }
          return next;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [activeAssistantExId, assistantRunning, assistantTimer, assistantPhase]);

  // Função auxiliar para obter as repetições e séries padrão de um exercício
  const getExRepsAndSets = (ex) => {
    // Prescrição de reps ex: '4 séries de 10', 'Rosca: 3 séries de 12', '4x10', '4x 10-12', '10-12 reps'
    const repsStr = ex.reps || '';
    let repsNum = 10;
    let setsNum = 4;
    
    // Tenta casar padrões como '4 séries de 12' ou '4x12', suportando também intervalos '10-12'
    const matchSériesDe = repsStr.match(/(\d+)\s*s\u00e9ries?\s*de\s*(\d+(?:\s*-\s*\d+)?)/i);
    const matchX = repsStr.match(/(\d+)\s*x\s*(\d+(?:\s*-\s*\d+)?)/i);
    
    const parseReps = (str) => {
      if (str.includes('-')) {
        const parts = str.split('-');
        return parseInt(parts[1].trim()) || 10;
      }
      return parseInt(str) || 10;
    };

    if (matchSériesDe) {
      setsNum = parseInt(matchSériesDe[1]) || 4;
      repsNum = parseReps(matchSériesDe[2]);
    } else if (matchX) {
      setsNum = parseInt(matchX[1]) || 4;
      repsNum = parseReps(matchX[2]);
    } else {
      // Tenta casar um range isolado (ex: '10-12 reps')
      const matchRange = repsStr.match(/(\d+)\s*-\s*(\d+)/);
      if (matchRange) {
        repsNum = parseInt(matchRange[2]) || 10;
      } else {
        // Caso não consiga parsear (ex: '15 minutos' ou 'falha')
        const matchOnlyNum = repsStr.match(/(\d+)/);
        if (matchOnlyNum) {
          repsNum = parseInt(matchOnlyNum[1]) || 10;
        }
      }
    }
    return { reps: repsNum, sets: setsNum };
  };

  // Identifica se o exercício é de Isometria (Pranchas estáticas), Peso Corporal (Abdominais, Calistenia) ou Cardio
  const getExerciseTypeInfo = (ex) => {
    if (!ex) return { type: 'weight', isTimeBased: false, isBodyweight: false, targetSeconds: 30, labelSets: 'Séries Reais Realizadas', labelLoad: 'Carga Utilizada (kg)', placeholderLoad: 'Ex: 25' };

    const name = (ex.name || '').toLowerCase();
    const category = (ex.category || '').toLowerCase();
    const repsRaw = (ex.reps || '').toLowerCase();

    // 1. Cardio
    if (category === 'cardio' || name.includes('esteira') || name.includes('bicicleta') || name.includes('elíptico') || name.includes('bike') || name.includes('cardio') || name.includes('caminhada') || name.includes('corrida') || name.includes('pular corda')) {
      const defaultRepsSets = getExRepsAndSets(ex);
      return {
        type: 'cardio',
        isTimeBased: true,
        isBodyweight: false,
        targetSeconds: defaultRepsSets.reps * 60,
        labelSets: 'Tempo Real (min)',
        labelLoad: 'Velocidade/Ritmo',
        placeholderLoad: 'Ex: 6.5 km/h'
      };
    }

    // 2. Isometria Estática Pura (Prancha, Plank, Ponte Isométrica, Wall Sit, Vácuo / Stomach Vacuum)
    // OBS: Exercícios normais com repetições (ex: 4 séries de 10-12) NUNCA devem ser isometria
    const isometricNameKeywords = ['prancha', 'plank', 'wall sit', 'vácuo', 'vacuum', 'isometria'];
    const hasIsometricName = isometricNameKeywords.some(k => name.includes(k));

    // Remove prefixo de séries (ex: '4 séries de ', '4x ') para não confundir '4 séries' com '4 segundos'
    const repsWithoutSets = repsRaw.replace(/^\s*\d+\s*s[eé]ries?\s*(?:de\s*)?/i, '').replace(/^\s*\d+\s*x\s*/i, '');
    const secMatch = repsWithoutSets.match(/(\d+)(?:\s*-\s*(\d+))?\s*(?:seg|segundos|s\b|s\s*reten)/i);
    const minMatch = repsWithoutSets.match(/(\d+)\s*(?:min|minutos)\b/i);

    if (hasIsometricName || (secMatch && !repsRaw.includes('rep') && (name.includes('ponte') || name.includes('hollow')))) {
      let seconds = 30;
      if (secMatch) {
        // Se houver faixa ex: 45-60s, pega o limite superior
        seconds = parseInt(secMatch[2] || secMatch[1], 10) || 30;
      } else if (minMatch) {
        seconds = (parseInt(minMatch[1], 10) || 1) * 60;
      }

      return {
        type: 'isometria',
        isTimeBased: true,
        isBodyweight: true,
        targetSeconds: seconds,
        labelSets: 'Séries Realizadas',
        labelLoad: 'Carga / Peso (Opcional)',
        placeholderLoad: 'Peso Corporal (0 kg)'
      };
    }

    // 3. Peso Corporal / Calistenia / Sem Carga Obrigatória (baseado em repetições, cadência de 3s/rep)
    const isBodyweightKeywords = [
      'peso corporal', 'peso do corpo', 'corpo livre', 'calistenia', 'próprio peso', 'sem carga',
      'abdominal', 'crunch', 'infra', 'supra', 'elevação de pernas', 'perdigueiro', 'superman', 
      'flexão de braço', 'flexão solo', 'flexões', 'burpee', 'polichinelo', 'mountain climber', 'escalador', 'barra fixa', 'paralelas'
    ];
    const isBodyweight = isBodyweightKeywords.some(k => name.includes(k) || (ex.load || '').toLowerCase().includes(k));

    const defaultRepsSets = getExRepsAndSets(ex);
    const repsCount = defaultRepsSets.reps || 10;
    const calculatedCadenceSeconds = repsCount * 3;

    if (isBodyweight) {
      return {
        type: 'peso_corporal',
        isTimeBased: false,
        isBodyweight: true,
        targetSeconds: calculatedCadenceSeconds,
        labelSets: 'Séries Realizadas',
        labelLoad: 'Carga Adicional (Opcional)',
        placeholderLoad: 'Peso Corporal (0 kg)'
      };
    }

    // 4. Convencional com pesos (Musculação padrão: agachamento, leg press, supino, puxada, etc.)
    return {
      type: 'weight',
      isTimeBased: false,
      isBodyweight: false,
      targetSeconds: calculatedCadenceSeconds,
      labelSets: 'Séries Reais Realizadas',
      labelLoad: 'Carga Utilizada (kg)',
      placeholderLoad: 'Ex: 25'
    };
  };

  // Normaliza o nome do exercício para chaves de busca seguras (sem acentos, pontuação, etc.)
  const sanitizeExName = (name) => {
    if (!name) return '';
    return name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '_')
      .replace(/_+/g, '_')
      .trim();
  };

  // Formata links do YouTube para a versão correta de embed do player
  const formatYouTubeEmbedUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    const trimmed = rawUrl.trim();
    if (!trimmed) return '';

    if (trimmed.includes('youtube.com/embed/')) {
      const parts = trimmed.split('youtube.com/embed/')[1];
      const vid = parts?.split('?')[0]?.split('&')[0];
      return vid ? `https://www.youtube.com/embed/${vid}` : trimmed;
    }

    const watchMatch = trimmed.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i);
    if (watchMatch && watchMatch[1]) {
      return `https://www.youtube.com/embed/${watchMatch[1]}`;
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return `https://www.youtube.com/embed/${trimmed}`;
    }

    return trimmed;
  };

  // Biblioteca oficial de demonstrações de exercícios padrão
  const OFFICIAL_EXERCISE_VIDEOS = {
    'puxada alta na polia': 'https://www.youtube.com/embed/H6x4yY9_u2w',
    'puxada frontal alta (polia)': 'https://www.youtube.com/embed/H6x4yY9_u2w',
    'puxada frontal alta': 'https://www.youtube.com/embed/H6x4yY9_u2w',
    'puxada frontal': 'https://www.youtube.com/embed/H6x4yY9_u2w',
    'puxada alta': 'https://www.youtube.com/embed/H6x4yY9_u2w',
    'puxada articulada': 'https://www.youtube.com/embed/H6x4yY9_u2w',
    'remada curvada pronada': 'https://www.youtube.com/embed/H5_p5r8K9H8',
    'remada curvada': 'https://www.youtube.com/embed/H5_p5r8K9H8',
    'remada baixa': 'https://www.youtube.com/embed/H5_p5r8K9H8',
    'remada cavalinho': 'https://www.youtube.com/embed/H5_p5r8K9H8',
    'supino reto com barra': 'https://www.youtube.com/embed/sqOw2Y6u9Xs',
    'supino reto': 'https://www.youtube.com/embed/sqOw2Y6u9Xs',
    'supino inclinado': 'https://www.youtube.com/embed/sqOw2Y6u9Xs',
    'crossover na polia media': 'https://www.youtube.com/embed/l5MhN6l3s88',
    'crossover': 'https://www.youtube.com/embed/l5MhN6l3s88',
    'agachamento livre': 'https://www.youtube.com/embed/Vn83S-A-9yU',
    'agachamento': 'https://www.youtube.com/embed/Vn83S-A-9yU',
    'leg press 45 graus': 'https://www.youtube.com/embed/vO-FwS1YhNA',
    'leg press': 'https://www.youtube.com/embed/vO-FwS1YhNA',
    'cadeira extensora': 'https://www.youtube.com/embed/vO-FwS1YhNA',
    'mesa flexora': 'https://www.youtube.com/embed/vO-FwS1YhNA',
    'rosca direta com barra w': 'https://www.youtube.com/embed/ly7TepL4pco',
    'rosca direta': 'https://www.youtube.com/embed/ly7TepL4pco',
    'triceps testa com halter': 'https://www.youtube.com/embed/HlJ_nKpxJg8',
    'triceps testa': 'https://www.youtube.com/embed/HlJ_nKpxJg8',
    'triceps corda': 'https://www.youtube.com/embed/HlJ_nKpxJg8',
    'elevacao lateral': 'https://www.youtube.com/embed/HlJ_nKpxJg8',
    'desenvolvimento com halteres': 'https://www.youtube.com/embed/sqOw2Y6u9Xs',
    'prancha frontal': 'https://www.youtube.com/embed/0pkjOk0EiAk',
    'prancha frontal (isometria)': 'https://www.youtube.com/embed/0pkjOk0EiAk',
    'prancha isometrica': 'https://www.youtube.com/embed/0pkjOk0EiAk',
    'burpee completo': 'https://www.youtube.com/embed/0pkjOk0EiAk',
    'burpee': 'https://www.youtube.com/embed/0pkjOk0EiAk',
    'corrida na esteira': 'https://www.youtube.com/embed/sqOw2Y6u9Xs',
    'esteira': 'https://www.youtube.com/embed/sqOw2Y6u9Xs'
  };

  const getDefaultOfficialVideo = (name) => {
    if (!name) return '';
    const clean = sanitizeExName(name).replace(/_/g, ' ');
    if (OFFICIAL_EXERCISE_VIDEOS[clean]) return OFFICIAL_EXERCISE_VIDEOS[clean];
    for (const [key, url] of Object.entries(OFFICIAL_EXERCISE_VIDEOS)) {
      if (clean.includes(key) || key.includes(clean)) return url;
    }
    return '';
  };

  // Recupera vídeo customizado do aluno de forma resiliente (por ID, Nome ou Mapa)
  const getSavedCustomVideo = (userId, ex) => {
    if (!ex) return '';
    const uid = userId || 'u3';
    const nameKey = sanitizeExName(ex.name);

    if (ex.id) {
      const byId = localStorage.getItem(`fitseven-custom-video-${uid}-${ex.id}`);
      if (byId) return byId;
    }

    if (nameKey) {
      const byName = localStorage.getItem(`fitseven-custom-video-by-name-${uid}-${nameKey}`);
      if (byName) return byName;
    }

    try {
      const globalVideos = JSON.parse(localStorage.getItem(`fitseven-user-videos-${uid}`) || '{}');
      if (nameKey && globalVideos[nameKey]) return globalVideos[nameKey];
      if (ex.id && globalVideos[ex.id]) return globalVideos[ex.id];
    } catch (e) {
      // ignore
    }

    return ex.video_personalizado_url || '';
  };

  // Salva vídeo customizado em múltiplas chaves para nunca perder
  const saveCustomVideoStorage = (userId, ex, formattedUrl) => {
    if (!ex) return;
    const uid = userId || 'u3';
    const nameKey = sanitizeExName(ex.name);

    if (ex.id) {
      localStorage.setItem(`fitseven-custom-video-${uid}-${ex.id}`, formattedUrl);
    }
    if (nameKey) {
      localStorage.setItem(`fitseven-custom-video-by-name-${uid}-${nameKey}`, formattedUrl);
    }
    try {
      const globalVideos = JSON.parse(localStorage.getItem(`fitseven-user-videos-${uid}`) || '{}');
      if (nameKey) globalVideos[nameKey] = formattedUrl;
      if (ex.id) globalVideos[ex.id] = formattedUrl;
      localStorage.setItem(`fitseven-user-videos-${uid}`, JSON.stringify(globalVideos));
    } catch (e) {
      // ignore
    }
  };

  // Parser de HTML VIP gerado pela IA externa → exercícios estruturados para a ferramenta interativa
  const parseVipHtmlToExercises = (html) => {
    if (!html) return [];
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(html, 'text/html');
      const exercises = [];
      let exCounter = 0;
      const splitLetters = ['A', 'B', 'C', 'D', 'E'];
      let currentSplit = 'A';
      let splitIdx = 0;
      const dayRegex = /\b(dia\s*\d|treino\s*[a-e1-5]|superior|inferior|core|cardio)\b/i;

      // Estratégia 1: buscar linhas de tabela com células (padrão mais comum em HTML gerado por IA)
      const allRows = doc.querySelectorAll('tr');
      allRows.forEach((row, rowIdx) => {
        const cells = row.querySelectorAll('td, th');
        const rowText = row.textContent.trim();
        if (!rowText || rowText.length < 3) return;

        // Detectar cabeçalho de dia/split para avançar o split
        if (dayRegex.test(rowText) && rowText.length < 100 && cells.length <= 2) {
          if (exCounter > 0 || rowIdx > 0) {
            splitIdx = Math.min(splitIdx + 1, 4);
            currentSplit = splitLetters[splitIdx];
          }
          return;
        }

        if (cells.length >= 2) {
          const nameCell = cells[0]?.textContent?.trim() || '';
          const repsCell = cells[1]?.textContent?.trim() || '';
          const loadCell = cells[2]?.textContent?.trim() || '';

          // Ignorar cabeçalhos de tabela
          const skipWords = ['exercício', 'exercise', 'série', 'repetição', 'carga', 'método', 'obs'];
          if (skipWords.some(w => nameCell.toLowerCase() === w)) return;
          if (!nameCell || nameCell.length < 4 || /^\d+$/.test(nameCell)) return;
          if (nameCell.toLowerCase().startsWith('protocolo') || nameCell.toLowerCase().startsWith('programa')
              || nameCell.toLowerCase().startsWith('cliente') || nameCell.toLowerCase().startsWith('objetivo')
              || nameCell.toLowerCase().startsWith('dia ') || nameCell.toLowerCase().startsWith('treino ')) return;

          exCounter++;
          exercises.push({
            id: `vip-ex-${splitIdx}-${exCounter}`,
            split: currentSplit,
            name: nameCell.replace(/\n/g, ' ').substring(0, 80),
            category: currentSplit,
            load: loadCell || 'Conforme orientação',
            reps: repsCell || '4 séries de 10',
            status: 'pendente',
            video_oficial_url: '',
            video_personalizado_url: ''
          });
        }
      });

      // Estratégia 2: se não encontrou via tabela, tentar listas <li>
      if (exercises.length === 0) {
        doc.querySelectorAll('li').forEach((item, idx) => {
          const text = item.textContent.trim();
          if (text.length < 6 || text.length > 150) return;
          const m = text.match(/^(?:\d+[\.\)]\s*)?(.{5,70})(?:\s*[-:–]\s*(\d+[xX]\d+|\d+\s*séries?))?/);
          if (m && m[1] && !dayRegex.test(m[1])) {
            exCounter++;
            exercises.push({
              id: `vip-li-${exCounter}`,
              split: splitLetters[Math.min(Math.floor(exCounter / 5), 4)],
              name: m[1].trim().substring(0, 80),
              category: 'VIP',
              load: 'Conforme orientação',
              reps: m[2] || '4 séries de 10',
              status: 'pendente',
              video_oficial_url: '',
              video_personalizado_url: ''
            });
          }
        });
      }

      return exercises;
    } catch (err) {
      console.warn('Parser VIP HTML falhou, usando exercises[] base:', err);
      return [];
    }
  };

  const handlePhaseTransition = () => {
    setAssistantRunning(false); // Pausa temporariamente para a fala rodar
    if (assistantPhase === 'execucao') {
      setAssistantPhase('descanso');
      setAssistantTimer(30);
      speakText(pickCoachPhrase('descanso', { nome: user?.name, segundos: 30 }), {
        priority: 'critical',
        onEnd: () => {
          setAssistantRunning(true);
        }
      });
    } else if (assistantPhase === 'descanso') {
      setAssistantPhase('execucao');
      // Calcula cadência dinâmica baseada no exercício em foco
      const currentEx = exercises.find(ex => ex.id === activeAssistantExId);
      const exType = getExerciseTypeInfo(currentEx);
      const dynamicExecutionTime = exType.targetSeconds;
      
      setAssistantTimer(dynamicExecutionTime);
      // Fim do descanso + retomada com prioridade de contagem
      speakText(pickCoachPhrase('fim_descanso', { nome: user?.name }), {
        priority: 'countdown',
        onEnd: () => {
          setAssistantRunning(true);
        }
      });
    }
  };

  const startAssistant = (exId) => {
    const currentEx = exercises.find(ex => ex.id === exId);
    const exType = getExerciseTypeInfo(currentEx);
    const dynamicExecutionTime = exType.targetSeconds;

    setActiveAssistantExId(exId);
    setAssistantPhase('execucao');
    setAssistantTimer(dynamicExecutionTime);
    setAssistantRunning(false); // Mantém pausado até a contagem inicial concluir pontualmente
    const exIntro = currentEx?.name ? `${currentEx.name}. ` : '';
    speakText(`${exIntro}Prepare-se para começar. Três, dois, um, força!`, {
      priority: 'countdown',
      onEnd: () => {
        setAssistantRunning(true);
      }
    });
  };

  const togglePauseAssistant = () => {
    const nextRunning = !assistantRunning;
    setAssistantRunning(nextRunning);
    if (!nextRunning) {
      stopSpeaking();
    }
    speakText(nextRunning ? 'Assistente retomado.' : 'Assistente pausado.', { priority: 'high' });
  };

  const openVideoModal = (ex) => {
    const customUrl = getSavedCustomVideo(user?.id, ex) || ex.video_personalizado_url || '';
    const officialUrl = ex.video_oficial_url || ex.videoUrl || getDefaultOfficialVideo(ex.name) || '';
    const resolvedEx = {
      ...ex,
      video_personalizado_url: customUrl,
      video_oficial_url: officialUrl
    };
    setActiveVideoEx(resolvedEx);
    setTempCustomUrl(customUrl);
    // Prioridade SEMPRE para o vídeo do professor caso exista
    if (officialUrl) {
      setVideoSourceTab('professor');
    } else if (customUrl) {
      setVideoSourceTab('aluno');
    } else {
      setVideoSourceTab('professor');
    }
  };

  const saveCustomVideoUrl = (e) => {
    e.preventDefault();
    if (!activeVideoEx) return;

    const formattedUrl = formatVideoEmbedUrl(tempCustomUrl);
    if (!formattedUrl && tempCustomUrl.trim() !== '') {
      alert('Por favor, insira um link válido do YouTube ou de vídeo.');
      return;
    }

    const updated = exercises.map(ex => 
      (ex.id === activeVideoEx.id || ex.name === activeVideoEx.name) ? { ...ex, video_personalizado_url: formattedUrl } : ex
    );
    setExercises(updated);
    updateStudentExercises(updated, finishedSplits);
    setActiveVideoEx(prev => ({ ...prev, video_personalizado_url: formattedUrl }));
    
    // Salva com redundância total no localStorage
    saveCustomVideoStorage(user?.id, activeVideoEx, formattedUrl);
    setVideoSourceTab('aluno');
    alert('Vídeo personalizado do YouTube salvo com sucesso!');
  };

  const removeCustomVideoUrl = () => {
    if (!activeVideoEx) return;
    const updated = exercises.map(ex => 
      (ex.id === activeVideoEx.id || ex.name === activeVideoEx.name) ? { ...ex, video_personalizado_url: '' } : ex
    );
    setExercises(updated);
    updateStudentExercises(updated, finishedSplits);
    setActiveVideoEx(prev => ({ ...prev, video_personalizado_url: '' }));
    saveCustomVideoStorage(user?.id, activeVideoEx, '');
    setTempCustomUrl('');
    setVideoSourceTab('professor');
    alert('Vídeo personalizado removido. Exibindo orientação do professor!');
  };

  const handleDirectStudentVideoUpload = (ex, file) => {
    if (!file || !ex) return;
    if (file.size > 25 * 1024 * 1024) {
      alert('Aviso: O vídeo gravado é grande (>25MB). Para economizar armazenamento no celular, grave vídeos curtos de 5 a 15 segundos.');
    }
    const reader = new FileReader();
    reader.onload = () => {
      const base64Url = reader.result;
      const updated = exercises.map(item => 
        (item.id === ex.id || item.name === ex.name) ? { ...item, video_personalizado_url: base64Url } : item
      );
      setExercises(updated);
      updateStudentExercises(updated, finishedSplits);
      saveCustomVideoStorage(user?.id, ex, base64Url);
      if (activeVideoEx && (activeVideoEx.id === ex.id || activeVideoEx.name === ex.name)) {
        setActiveVideoEx(prev => ({ ...prev, video_personalizado_url: base64Url }));
        setVideoSourceTab('aluno');
      } else {
        openVideoModal({ ...ex, video_personalizado_url: base64Url });
        setVideoSourceTab('aluno');
      }
      alert('Vídeo gravado e salvo no armazenamento do seu aparelho com sucesso!');
    };
    reader.onerror = () => {
      alert('Erro ao processar o vídeo. Tente novamente.');
    };
    reader.readAsDataURL(file);
  };

  const handleCompleteExercise = (id, realSets, realLoad) => {
    const updated = exercises.map(ex => 
      ex.id === id ? { 
        ...ex, 
        status: 'concluido', 
        completedAt: new Date().toISOString(),
        realSets: realSets, 
        realLoad: realLoad 
      } : ex
    );
    setExercises(updated);
    updateStudentExercises(updated, finishedSplits);
    playBeep(900, 0.1);
    speakText(pickCoachPhrase('incentivo_geral', { nome: user?.name }), { priority: 'high' });
  };

  const handleSkipExercise = (id) => {
    const updated = exercises.map(ex => ex.id === id ? { ...ex, status: 'pulado' } : ex);
    setExercises(updated);
    updateStudentExercises(updated, finishedSplits);
    playBeep(400, 0.25);
    speakText('Tudo bem, esse exercício foi pulado. Vamos seguir para o próximo.', { priority: 'high' });
  };

  const handleFinishWorkout = () => {
    const pending = exercisesForActiveSplit.filter(ex => ex.status === 'pendente');
    if (pending.length > 0) {
      alert('Marque todos os exercícios como Concluídos ou Pulados antes de finalizar.');
      return;
    }

    const skipped = exercisesForActiveSplit.filter(ex => ex.status === 'pulado').map(ex => ex.name);
    const completed = exercisesForActiveSplit.filter(ex => ex.status === 'concluido').map(ex => ex.name);
    const is100Percent = skipped.length === 0;

    setAuditLog({
      timestamp: new Date().toLocaleTimeString('pt-BR'),
      skipped,
      completed,
      is100Percent,
      tenantId: activeTenant.id
    });

    setWorkoutSessionFinished(true);
    setAssistantRunning(false);
    
    if (is100Percent) {
      speakText(pickCoachPhrase('conclusao_treino', { nome: user?.name }), { priority: 'critical' });
    } else {
      speakText(`Treino encerrado${user?.name ? `, ${user.name.split(' ')[0]}` : ''}. Algumas etapas foram puladas, mas o importante é manter a constância!`, { priority: 'critical' });
    }
  };

  const handleResetWorkout = () => {
    const reseted = currentStudentExercises.map(ex => ({ ...ex, status: 'pendente' }));
    setExercises(reseted);
    updateStudentExercises(reseted, []);
    setWorkoutSessionFinished(false);
    setAuditLog([]);
    setActiveAssistantExId(null);
    setAssistantRunning(false);
  };

  const handleOpenMedal = (percentage, isMonthly) => {
    setMedalData({
      percentage: percentage > 100 ? 100 : Math.round(percentage),
      isMonthly,
      name: user?.name || 'Aluno'
    });
    setShowMedalModal(true);
  };

  // Filtra na exibição apenas registros claramente vazios/placeholder (ex: "Outro" sem prescrição), sem apagar dado real do banco
  const validDisplayExercises = exercises.filter(ex => !isEmptyPlaceholderExercise(ex));
  const exercisesForActiveSplit = validDisplayExercises.filter(ex => (ex.split || 'A') === activeSplit);
  const totalExercises = exercisesForActiveSplit.length;
  const processedExercises = exercisesForActiveSplit.filter(ex => ex.status !== 'pendente').length;
  const percentDone = totalExercises > 0 ? Math.round((processedExercises / totalExercises) * 100) : 0;

  const toggleAccordion = (name) => {
    setActiveAccordion(prev => prev === name ? '' : name);
  };

  // Tooltips descritivas dos campos avançados
  const TOOLTIP_TEXTS = {
    percentualGordura: 'Indica a proporção de gordura corporal em relação ao peso total. Ideal para monitorar composição magra.',
    massaMagra: 'Peso correspondente a músculos, ossos e órgãos vitais. Crucial para mensurar o ganho de massa muscular.',
    gorduraVisceral: 'Gordura que envolve os órgãos internos no abdômen. Um marcador de saúde cardiovascular importante.',
    fcRepouso: 'Quantidade de batimentos cardíacos por minuto em descanso completo. Um marcador de condicionamento cardiovascular.'
  };

  return (
    <div style={styles.container} className="animate-fade-in">

      {/* ── LIGHTBOX DE FOTOS ────────────────────────────────────────── */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            backgroundColor: 'rgba(0,0,0,0.92)',
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            padding: '20px', cursor: 'zoom-out'
          }}
        >
          <div style={{
            position: 'absolute', top: '16px', right: '20px',
            color: '#fff', fontSize: '1.5rem', cursor: 'pointer',
            fontWeight: '700', lineHeight: 1, opacity: 0.8
          }} onClick={() => setLightboxPhoto(null)}>✕</div>
          <span style={{
            color: 'rgba(255,255,255,0.6)', fontSize: '0.8rem',
            marginBottom: '12px', letterSpacing: '0.05em', textTransform: 'uppercase'
          }}>{lightboxPhoto.label}</span>
          <img
            src={lightboxPhoto.url}
            alt={lightboxPhoto.label}
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '90vw', maxHeight: '82vh',
              objectFit: 'contain', borderRadius: '8px',
              boxShadow: '0 8px 40px rgba(0,0,0,0.6)'
            }}
          />
          <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.72rem', marginTop: '12px' }}>Clique fora da foto para fechar</span>
        </div>
      )}


      {/* ── POP-UP FLUTUANTE DE NOTIFICAÇÃO INTELIGENTE (NOVO VÍDEO / RECADO) ── */}
      {activePopupNotif && (
        <div style={styles.notifPopupOverlay} className="animate-fade-in" onClick={() => handleDismissNotif(activePopupNotif)}>
          <div style={styles.notifPopupCard} className="glass" onClick={(e) => e.stopPropagation()}>
            <div style={styles.notifPopupAvatarRing}>
              {activePopupNotif.senderAvatar ? (
                <img src={activePopupNotif.senderAvatar} alt={activePopupNotif.senderName || 'Treinador'} style={styles.notifPopupAvatarImg} />
              ) : (
                <Sparkles size={24} color="#f59e0b" />
              )}
            </div>
            <div style={{ flex: 1, minWidth: '180px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <span style={styles.notifPopupBadge}>
                  {activePopupNotif.type === 'video_incentivo' ? '🔥 NOVO VÍDEO MOTIVACIONAL' : activePopupNotif.type === 'novo_treino' ? '🏋️ NOVO TREINO' : '📢 AVISO DO TREINADOR'}
                </span>
                <button onClick={() => handleDismissNotif(activePopupNotif)} style={styles.notifPopupCloseBtn} title="Fechar aviso">
                  <X size={16} />
                </button>
              </div>
              <h4 style={styles.notifPopupTitle}>
                {activePopupNotif.title}
              </h4>
              <p style={styles.notifPopupMessage}>
                {activePopupNotif.message}
              </p>
              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <button 
                  type="button" 
                  onClick={() => handleOpenNotifAction(activePopupNotif)}
                  style={styles.notifPopupActionBtn}
                  className="btn-primary"
                >
                  <Play size={14} /> Assistir / Ver Agora
                </button>
                <button 
                  type="button" 
                  onClick={() => handleDismissNotif(activePopupNotif)}
                  style={styles.notifPopupDismissBtn}
                >
                  Ver depois
                </button>
              </div>

              {/* Caixa de seleção: Não exibir novamente */}
              <label style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                marginTop: '10px',
                cursor: 'pointer',
                userSelect: 'none',
                fontSize: '0.76rem',
                color: 'var(--text-muted)'
              }}>
                <input
                  type="checkbox"
                  checked={dontShowNotifAgain}
                  onChange={(e) => setDontShowNotifAgain(e.target.checked)}
                  style={{ accentColor: '#f59e0b', cursor: 'pointer', width: '15px', height: '15px' }}
                />
                <span>Não exibir este aviso novamente</span>
              </label>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL OBRIGATÓRIO DE PRIMEIRO ACESSO (DEFINIR SENHA PESSOAL) ── */}
      {showFirstAccessModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 99999,
          padding: '20px'
        }} className="animate-fade-in">
          <div style={{
            width: '100%',
            maxWidth: '440px',
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: '20px',
            border: '1px solid var(--border-color)',
            padding: '28px 24px',
            boxShadow: '0 25px 50px rgba(0, 0, 0, 0.7)'
          }} className="glass">
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <div style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: 'rgba(168, 85, 247, 0.15)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px auto'
              }}>
                <Lock size={26} color="var(--accent-primary)" />
              </div>
              <h3 style={{ fontSize: '1.3rem', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                Primeiro Acesso ao Fit Seven 🔐
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                Por segurança da sua conta, defina sua senha pessoal para continuar.
              </p>
            </div>

            {firstAccessError && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#f87171',
                padding: '10px 14px',
                borderRadius: '10px',
                fontSize: '0.85rem',
                marginBottom: '16px'
              }}>
                <AlertTriangle size={16} />
                <span>{firstAccessError}</span>
              </div>
            )}

            <form onSubmit={handleSaveFirstAccessPassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Nova Senha Pessoal:
                </label>
                <input
                  type="password"
                  required
                  value={firstAccessPassword}
                  onChange={(e) => setFirstAccessPassword(e.target.value)}
                  placeholder="Mínimo 3 caracteres"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: '600', color: 'var(--text-secondary)' }}>
                  Confirmar Nova Senha:
                </label>
                <input
                  type="password"
                  required
                  value={firstAccessConfirm}
                  onChange={(e) => setFirstAccessConfirm(e.target.value)}
                  placeholder="Repita sua nova senha"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-color)',
                    borderRadius: '12px',
                    color: 'var(--text-primary)',
                    fontSize: '0.9rem',
                    outline: 'none'
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={isSavingFirstPass}
                style={{
                  marginTop: '8px',
                  padding: '14px',
                  borderRadius: '12px',
                  fontWeight: '700',
                  fontSize: '0.95rem',
                  cursor: 'pointer',
                  border: 'none'
                }}
                className="btn-primary"
              >
                {isSavingFirstPass ? 'Salvando...' : 'Salvar Minha Nova Senha & Continuar'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL / POP-UP DE BOAS-VINDAS E APRESENTAÇÃO DO SISTEMA (TOUR GUIADO) ── */}
      {showWelcomeTourModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.9)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000001,
          padding: '16px 16px 90px 16px'
        }} className="animate-fade-in">
          <div style={{
            width: '100%',
            maxWidth: '520px',
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: '24px',
            border: '2px solid rgba(139, 92, 246, 0.45)',
            padding: '24px 22px',
            boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8), 0 0 35px rgba(139, 92, 246, 0.25)',
            position: 'relative',
            maxHeight: '85vh',
            overflowY: 'auto'
          }} className="glass">
            
            {/* Botão de Fechar no Topo */}
            <button
              type="button"
              onClick={() => handleCloseWelcomeTour(false)}
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid var(--border-color)',
                borderRadius: '50%',
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
              title="Fechar apresentação"
            >
              <X size={18} />
            </button>

            {/* Cabeçalho */}
            <div style={{ textAlign: 'center', marginBottom: '20px', marginTop: '4px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '60px',
                height: '60px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(59, 130, 246, 0.2) 100%)',
                border: '2px solid var(--primary)',
                marginBottom: '12px',
                boxShadow: '0 0 20px rgba(139, 92, 246, 0.4)'
              }}>
                <Sparkles size={30} color="var(--primary)" />
              </div>
              <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: 'var(--text-primary)', margin: '0 0 6px 0' }}>
                Bem-vindo ao Fit Seven! 🚀
              </h2>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', margin: 0, lineHeight: '1.4' }}>
                Olá, <strong>{user?.name || 'Atleta'}</strong>! Preparamos uma experiência incrível para sua evolução física. Veja como dar seus primeiros passos:
              </p>
            </div>

            {/* Passo 1: Tela de Treinos */}
            <div style={{
              backgroundColor: 'var(--bg-tertiary)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '14px',
              marginBottom: '12px',
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Dumbbell size={20} color="#10b981" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: '800', backgroundColor: 'rgba(16, 185, 129, 0.2)', color: '#10b981', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                    1. Tela Atual
                  </span>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>Seus Treinos Diários</strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  Você já está na sua tela principal de treinos! Os seus exercícios do dia estão logo abaixo. Basta seguir a lista, assistir aos vídeos de execução e ir marcando cada exercício como <strong>concluído</strong>.
                </p>
              </div>
            </div>

            {/* Passo 2: Área de Medidas e Treino da IA / Personal */}
            <div style={{
              backgroundColor: 'rgba(139, 92, 246, 0.08)',
              border: '1px solid rgba(139, 92, 246, 0.35)',
              borderRadius: '16px',
              padding: '14px',
              marginBottom: '16px',
              display: 'flex',
              gap: '12px',
              alignItems: 'flex-start'
            }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: 'rgba(139, 92, 246, 0.2)',
                border: '1px solid rgba(139, 92, 246, 0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Ruler size={20} color="var(--primary)" />
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  <span style={{ fontSize: '0.68rem', fontWeight: '800', backgroundColor: 'rgba(139, 92, 246, 0.25)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                    2. Treino 100% Personalizado
                  </span>
                  <strong style={{ fontSize: '0.92rem', color: 'var(--text-primary)' }}>Área de Medidas & Avaliação</strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  Para ter um treino exclusivo montado sob medida pelo seu <strong>Personal Trainer</strong> ou pela nossa <strong>Inteligência Artificial</strong>, acesse a aba <strong style={{ color: 'var(--primary)' }}>"Medidas"</strong> no menu inferior e preencha sua avaliação corporal com fotos e objetivos!
                </p>
              </div>
            </div>

            {/* Caixa de Seleção: Não exibir novamente */}
            <label style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '16px',
              cursor: 'pointer',
              userSelect: 'none',
              fontSize: '0.82rem',
              color: 'var(--text-secondary)'
            }}>
              <input
                type="checkbox"
                checked={dontShowTourAgain}
                onChange={(e) => setDontShowTourAgain(e.target.checked)}
                style={{ accentColor: 'var(--primary)', cursor: 'pointer', width: '16px', height: '16px' }}
              />
              <span>Não exibir esta apresentação novamente</span>
            </label>

            {/* Botões de Ação */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={() => handleCloseWelcomeTour(true)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '13px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--primary)',
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '0.9rem',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 4px 15px rgba(139, 92, 246, 0.4)'
                }}
              >
                <Ruler size={18} /> Ir para a Área de Medidas Agora
              </button>

              <button
                type="button"
                onClick={() => handleCloseWelcomeTour(false)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                  padding: '11px',
                  borderRadius: '12px',
                  backgroundColor: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                <Dumbbell size={16} /> Entendi! Quero ver meus treinos agora
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── BANNER DE SOLICITAÇÃO DE VÍNCULO PENDENTE (SE HOUVER) ── */}
      {user?.statusVinculo === 'pendente_aprovacao' && (
        <div style={{
          backgroundColor: 'rgba(234, 179, 8, 0.12)',
          border: '1px solid rgba(234, 179, 8, 0.4)',
          borderRadius: '14px',
          padding: '14px 18px',
          marginBottom: '16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }} className="animate-fade-in">
          <AlertTriangle size={22} color="#eab308" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: '0.88rem', color: 'var(--text-primary)', lineHeight: '1.4' }}>
            <strong>Solicitação de Vínculo em Análise:</strong> Seu pedido de conexão com <strong>{user?.nomeProfessorVinculado || 'seu Professor'}</strong> está aguardando aprovação. Enquanto isso, você já tem acesso a treinos completos gerados por Inteligência Artificial!
          </div>
        </div>
      )}

      <div style={styles.contentArea}>
        <div style={styles.card} className="glass">
          
          {/* Card de Identificação do Aluno & Acesso Rápido ao Professor */}
          <div style={styles.studentTopBar}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={styles.studentAvatarBox}>
                {user?.fotoPerfil ? (
                  <img src={user.fotoPerfil} alt={user.name} style={styles.studentAvatarImg} />
                ) : (
                  <div style={styles.studentAvatarPlaceholder}>
                    {(user?.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <label style={styles.studentPhotoBadge} title="Trocar Minha Foto de Perfil">
                  <Camera size={11} />
                  <input 
                    type="file" 
                    accept="image/*" 
                    style={{ display: 'none' }}
                    onChange={(e) => handleStudentAvatarUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Olá, atleta</span>
                  <button
                    type="button"
                    onClick={() => setShowWelcomeTourModal(true)}
                    title="Ver apresentação e tutorial do app"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      color: 'var(--primary)',
                      opacity: 0.8
                    }}
                  >
                    <HelpCircle size={14} />
                  </button>
                </div>
                <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>{user?.name || 'Aluno'}</strong>
              </div>
            </div>

            {/* Destaque do Treinador / Professor com Efeito Pulsante se houver novo vídeo */}
            {myProfessor && (
              <div 
                onClick={() => {
                  if (hasNewProfessorVideo) {
                    unreadNotifs.forEach(n => {
                      if (n.type === 'video_incentivo' || n.type === 'video_apresentacao') {
                        markNotificationAsRead(n.id, user.id);
                      }
                    });
                  }
                  setShowProfessorModal(true);
                }} 
                style={{
                  ...styles.profQuickCard,
                  ...(hasNewProfessorVideo ? styles.profQuickCardPulsing : {})
                }}
                role="button"
                tabIndex={0}
                title={hasNewProfessorVideo ? "Novo vídeo disponível do seu treinador! Clique para assistir." : "Ver Cartão e Vídeos do seu Professor"}
              >
                <div style={{
                  ...styles.profQuickAvatar,
                  ...(hasNewProfessorVideo ? styles.profAvatarPulsing : {})
                }}>
                  {myProfessor.fotoPerfil ? (
                    <img src={myProfessor.fotoPerfil} alt={myProfessor.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <User size={18} color="var(--primary)" />
                  )}
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 'bold', color: hasNewProfessorVideo ? '#f59e0b' : 'var(--primary)', textTransform: 'uppercase' }}>
                      {hasNewProfessorVideo ? '🔥 NOVO VÍDEO' : 'Meu Treinador'}
                    </span>
                    <Sparkles size={11} color={hasNewProfessorVideo ? '#f59e0b' : 'var(--primary)'} />
                  </div>
                  <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)', display: 'block' }}>{myProfessor.name}</strong>
                </div>
                <button type="button" style={hasNewProfessorVideo ? styles.profQuickBtnPulsing : styles.profQuickBtn}>
                  {hasNewProfessorVideo ? 'Assistir' : 'Ver Perfil'}
                </button>
              </div>
            )}
          </div>

          {/* Header da Aba */}
          <div style={styles.header}>
            <div style={styles.iconWrapper}>
              <IconComponent size={24} className="text-gradient" />
            </div>
            <div style={{ flex: 1 }}>
              <h2 style={styles.title}>{currentTabInfo.label}</h2>
              <span style={styles.tenantText}>{activeTenant.name}</span>
            </div>
            {isVip && (
              <div style={{
                backgroundColor: 'rgba(234, 179, 8, 0.15)',
                border: '1px solid #eab308',
                color: '#eab308',
                padding: '6px 12px',
                borderRadius: '20px',
                fontSize: '0.8rem',
                fontWeight: 'bold',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}>
                👑 Plano VIP (Restam {vipDaysLeft} dias)
              </div>
            )}
          </div>

          <div style={styles.body}>
            {/* 1. ABA DE TREINOS */}
            {activeTab === 'treinos' && (
              <div style={{ width: '100%' }}>
                {/* Banner de Status do Treino: VIP homologado, VIP aguardando IA/Personal, ou Básico */}
                {(() => {
                  const studentData = workoutsByStudent?.[user?.id];
                  const resolved = resolveStudentWorkout(user, studentData);

                  if (resolved.isVip && resolved.hasCustomWorkout && studentData?.vipHtml) {
                    return (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px',
                        padding: '10px 14px',
                        marginBottom: '16px',
                        borderRadius: 'var(--radius-md)',
                        background: 'linear-gradient(135deg, rgba(234,179,8,0.12), rgba(234,179,8,0.04))',
                        border: '1px solid rgba(234,179,8,0.35)'
                      }} className="animate-fade-in">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '1.2rem' }}>👑</span>
                          <div>
                            <div style={{ fontSize: '0.8rem', fontWeight: '700', color: '#eab308' }}>Programa VIP Homologado & Ativo</div>
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Este treino foi montado sob medida por nossa IA e revisado/autorizado de forma personalizada pela nossa equipe técnica de profissionais de educação física.</div>
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            const vipHtmlContent = studentData.vipHtml;
                            const nome = `Programa VIP - ${user.name || 'Aluno'}`;
                            openHtmlAsPdf(vipHtmlContent, nome);
                          }}
                          style={{
                            padding: '8px 14px',
                            fontSize: '0.8rem',
                            fontWeight: '700',
                            backgroundColor: 'rgba(234,179,8,0.15)',
                            color: '#eab308',
                            border: '1px solid rgba(234,179,8,0.4)',
                            borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          <Download size={14} /> Salvar como PDF
                        </button>
                      </div>
                    );
                  }

                  if (resolved.isVip && !resolved.hasCustomWorkout) {
                    return (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '10px',
                        padding: '10px 14px',
                        marginBottom: '16px',
                        borderRadius: 'var(--radius-md)',
                        background: 'linear-gradient(135deg, rgba(59,130,246,0.12), rgba(234,179,8,0.06))',
                        border: '1px solid rgba(59,130,246,0.35)'
                      }} className="animate-fade-in">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '1.2rem' }}>⭐</span>
                          <div>
                            <div style={{ fontSize: '0.82rem', fontWeight: '700', color: '#60a5fa' }}>Plano VIP Ativo • Grade Padrão Disponível</div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Você já pode treinar normalmente com a grade padrão completa (5 exercícios diários). Sua ficha personalizada exclusiva está sendo montada pela IA e pelo seu Personal Trainer.</div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  // Plano Básico
                  return (
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px 12px',
                      marginBottom: '16px',
                      borderRadius: 'var(--radius-md)',
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid var(--border-color)'
                    }}>
                      <span style={{ fontSize: '1.1rem' }}>⚡</span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Plano Básico Ativo:</strong> Grade padrão completa com 5 exercícios diários gratuitos adaptados para o seu perfil.
                      </div>
                    </div>
                  );
                })()}
                {workoutSessionFinished ? (
                  /* Tela Conclusão */
                  <div style={styles.resultCard} className="animate-fade-in">
                    {auditLog.is100Percent ? (
                      <div style={styles.successHeader}>
                        <div style={styles.awardCircle}>
                          <Award size={48} style={{ color: '#eab308' }} />
                        </div>
                        <span style={styles.badge100}>🏆 100% Finalizado</span>
                        <h3 style={styles.resultTitle}>Treino Concluído!</h3>
                        <p style={styles.resultDesc}>Você completou todos os exercícios. Sensacional!</p>
                      </div>
                    ) : (
                      <div style={styles.warningHeader}>
                        <div style={styles.warningCircle}>
                          <AlertTriangle size={48} style={{ color: 'var(--status-warning)' }} />
                        </div>
                        <span style={styles.badgePartial}>⚠️ Executado com Ressalvas</span>
                        <h3 style={styles.resultTitle}>Treino Finalizado</h3>
                        <p style={styles.resultDesc}>Sessão encerrada com exercícios pulados.</p>
                      </div>
                    )}

                    <div style={styles.auditLogBox}>
                      <h4 style={styles.auditTitle}>LOG DE AUDITORIA (Enviado ao Banco de Dados)</h4>
                      <div style={styles.auditContent}>
                        <p><strong>tenant_id:</strong> <code style={styles.code}>{activeTenant.id}</code></p>
                        <p><strong>Horário:</strong> {auditLog.timestamp}</p>
                        {auditLog.skipped.length > 0 && (
                          <div style={{ marginTop: '8px' }}>
                            <span style={{ color: 'var(--status-danger)', fontWeight: '700' }}>Exercícios Pulados (Auditados):</span>
                            <ul style={styles.auditList}>
                              {auditLog.skipped.map((n, i) => <li key={i} style={{ color: 'var(--status-danger)' }}>• {n}</li>)}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '12px', marginTop: '16px', width: '100%' }}>
                      <button 
                        onClick={() => {
                          setWorkoutSessionFinished(false);
                        }} 
                        className="btn btn-secondary" 
                        style={{ ...styles.resetBtn, flex: 1, margin: 0, padding: '12px', fontSize: '0.82rem', fontWeight: 'bold' }}
                      >
                        ✏️ Editar / Corrigir Informações
                      </button>
                      <button 
                        onClick={async () => {
                          const updatedSplits = [...finishedSplits];
                          if (!updatedSplits.includes(activeSplit)) {
                            updatedSplits.push(activeSplit);
                          }
                          setFinishedSplits(updatedSplits);
                          localStorage.setItem(`fitseven-finished-splits-${user?.id || 'u3'}`, JSON.stringify(updatedSplits));
                          
                          // Persiste em definitivo na nuvem do Supabase
                          try {
                            await updateStudentExercises(exercises, updatedSplits);
                            
                            // Cria um registro no Histórico (Evolução) com snapshot completo de cargas e data/hora
                            const currentSplitExs = exercises.filter(ex => (ex.split || 'A') === activeSplit);
                            await submitEvaluation({
                              workoutCompleted: true,
                              split: activeSplit,
                              completedAt: new Date().toISOString(),
                              observations: `Treino do split ${activeSplit} concluído com sucesso.`,
                              exercisesSnapshot: currentSplitExs,
                              totalExercises: currentSplitExs.length,
                              peso: null // Para não quebrar o gráfico de evolução
                            });
                          } catch (err) {
                            console.error('Erro ao persistir encerramento na nuvem:', err);
                            alert('ERRO AO SALVAR NO BANCO: ' + (err.message || JSON.stringify(err)));
                          }

                          setWorkoutSessionFinished(false);
                          
                          // Sugere o próximo split se houver
                          const studentSplits = Array.from(new Set(exercises.map(ex => ex.split || 'A'))).filter(Boolean).sort();
                          const splitsToDisplay = studentSplits.length > 0 ? studentSplits : ['A'];
                          const remainingSplits = splitsToDisplay.filter(s => {
                            const count = exercises.filter(ex => (ex.split || 'A') === s).length;
                            return count > 0 && !updatedSplits.includes(s);
                          });
                          if (remainingSplits.length > 0) {
                            setActiveSplit(remainingSplits[0]);
                          }
                          alert('Treino concluído em definitivo! O split foi bloqueado e seu progresso computado.');
                        }} 
                        className="btn btn-primary" 
                        style={{ ...styles.resetBtn, flex: 1, margin: 0, padding: '12px', fontSize: '0.82rem', fontWeight: 'bold', backgroundColor: 'var(--status-success)' }}
                      >
                        ✓ Concluir em Definitivo
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Tela de Execução */
                  <div style={styles.workoutContainer}>
                    <div style={styles.progressBox}>
                      <div style={styles.progressTextRow}>
                        <span style={styles.progressLabel}>Progresso da Ficha de Hoje</span>
                        <span style={styles.progressPercent}>{percentDone}%</span>
                      </div>
                      <div style={styles.progressBarBg}>
                        <div style={{ ...styles.progressBarFill, width: `${percentDone}%` }} />
                      </div>
                    </div>

                    {/* Seletor Horizontal de Splits Dinâmico (Livre de A a Z) */}
                    <div style={styles.splitSelector}>
                      {(() => {
                        const studentSplits = Array.from(new Set(exercises.map(ex => ex.split || 'A'))).filter(Boolean).sort();
                        const splitsToDisplay = studentSplits.length > 0 ? studentSplits : ['A'];
                        return splitsToDisplay.map(letter => {
                          const count = exercises.filter(ex => (ex.split || 'A') === letter).length;
                          if (count === 0 && splitsToDisplay.length > 1) return null; // Só oculta se houver outros splits com exercícios
                          const isFinished = isSplitDone(letter);
                          return (
                            <button
                              key={letter}
                              type="button"
                              disabled={isFinished}
                              onClick={(e) => { if(isFinished) { e.preventDefault(); return; }
                                setActiveSplit(letter);
                                setWorkoutSessionFinished(false);
                              }}
                              style={{
                                ...styles.splitBtn,
                                ...(activeSplit === letter ? styles.splitBtnActive : {}),
                                ...(isFinished ? { opacity: 0.4, cursor: 'not-allowed', pointerEvents: 'none', textDecoration: 'line-through', border: '1px dashed var(--border-color)' } : {})
                              }}
                            >
                              {isFinished ? '🔒 Concluído' : `Treino ${letter}`}
                              <span style={{
                                ...styles.splitCountBadge,
                                ...(activeSplit === letter ? styles.splitCountBadgeActive : {}),
                                ...(isFinished ? { backgroundColor: 'var(--text-muted)' } : {})
                              }}>{count}</span>
                            </button>
                          );
                        });
                      })()}
                    </div>

                    {/* Atalho para Rotina Guiada Completa + Configurações de Voz */}
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
                      {exercisesForActiveSplit.length > 0 && !isSplitDone(activeSplit) && (
                        <button
                          type="button"
                          onClick={() => setShowGuidedRoutine(true)}
                          style={{
                            flex: '1 1 260px',
                            padding: '12px 16px',
                            borderRadius: '12px',
                            border: '1px solid rgba(139, 92, 246, 0.45)',
                            background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(6, 182, 212, 0.14))',
                            color: 'var(--text-primary)',
                            fontWeight: '800',
                            fontSize: '0.86rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px'
                          }}
                        >
                          <Play size={16} color="var(--primary)" />
                          <span>Iniciar Rotina Guiada Completa (Aquecimento → Treino {activeSplit} → Alongamento)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowVoiceSettingsModal(true)}
                        style={{
                          padding: '10px 14px',
                          borderRadius: '12px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-secondary)',
                          color: 'var(--text-primary)',
                          fontWeight: '700',
                          fontSize: '0.82rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                        title="Escolher voz feminina natural, velocidade, tom e ouvir teste"
                      >
                        <Volume2 size={15} color="var(--primary)" />
                        <span>Voz da Assistente</span>
                      </button>
                    </div>

                    <div style={styles.exercisesGrid}>
                      {exercisesForActiveSplit.map((ex) => {
                        const defaultRepsSets = getExRepsAndSets(ex);
                        const exTypeInfo = getExerciseTypeInfo(ex);
                        
                        // Estados locais ou derivados para carga e séries editáveis por card de exercício
                        const realSetsKey = `sets-${ex.id}`;
                        const realLoadKey = `load-${ex.id}`;
                        const historicalLoad = ex.realLoad ? String(ex.realLoad).replace(' kg', '').trim() : '';
                        const historicalSets = ex.realSets !== undefined ? ex.realSets : defaultRepsSets.sets;
                        
                        const currentSetsVal = formData[realSetsKey] !== undefined ? formData[realSetsKey] : historicalSets;
                        const currentLoadVal = formData[realLoadKey] !== undefined ? formData[realLoadKey] : historicalLoad;
                        const repsCount = defaultRepsSets.reps;
                        const dynamicTimeText = exTypeInfo.type === 'cardio' ? `${repsCount}min` : exTypeInfo.type === 'isometria' ? `${exTypeInfo.targetSeconds}s` : `${repsCount * 3}s`;

                        const isSplitFinished = isSplitDone(activeSplit);

                        return (
                          <div key={ex.id} style={{ ...styles.exerciseCard, ...(ex.status === 'concluido' ? styles.exConcluido : {}), ...(ex.status === 'pulado' ? styles.exPulado : {}), ...(isSplitFinished ? { opacity: 0.75, pointerEvents: 'none' } : {}) }} className="glass">
                            <div style={styles.exInfo}>
                              <div style={styles.nameVideoRow}>
                                <span style={styles.exCat}>{(ex.category || 'Geral').toUpperCase()}</span>
                                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                  <button 
                                    onClick={() => {
                                      setReportModalEx(ex);
                                      setReportText(`[Exercício: ${ex.name || 'Sem nome'}]\n- Split: ${activeSplit}\n- Categoria: ${ex.category || 'Geral'}\n- Meta: ${ex.reps || 'Não informada'}\n\nDescreva o problema aqui:\n`);
                                    }} 
                                    style={{ ...styles.videoLinkBtn, color: 'var(--status-danger)', borderColor: 'rgba(239, 68, 68, 0.2)', padding: '4px 6px', fontSize: '0.7rem' }}
                                    title="Reportar problema técnico"
                                  >
                                    🚨 Bug
                                  </button>
                                  <label style={{ ...styles.videoLinkBtn, cursor: 'pointer', borderColor: 'rgba(139, 92, 246, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '3px' }} title="Gravar execução agora com a câmera do celular">
                                    <Camera size={12} color="var(--primary)" />
                                    <span>Gravar</span>
                                    <input 
                                      type="file" 
                                      accept="video/*" 
                                      capture="environment" 
                                      style={{ display: 'none' }}
                                      onChange={(e) => handleDirectStudentVideoUpload(ex, e.target.files?.[0])}
                                    />
                                  </label>
                                  <button onClick={() => openVideoModal(ex)} style={styles.videoLinkBtn}>
                                    <Tv size={12} /> Vídeo
                                  </button>
                                </div>
                              </div>
                              <h4 style={styles.exName}>{ex.name || 'Exercício sem nome'}</h4>
                              <div style={styles.exMetaRow}>
                                <span style={styles.exMetaItem}>Meta Prescrita: <strong>{ex.reps || 'Conforme orientação'}</strong></span>
                                <span style={styles.exMetaItem}>{exTypeInfo.type === 'cardio' ? 'Duração Alvo' : exTypeInfo.type === 'isometria' ? 'Tempo Alvo' : 'Cadência (3s/rep)'}: <strong>{dynamicTimeText}</strong></span>
                              </div>

                               {/* Inputs interativos de Carga e Séries (Se pendente) */}
                              {ex.status === 'pendente' && (
                                <div style={styles.metricsFormRow}>
                                  <div style={styles.metricField}>
                                    <label style={styles.metricLabel}>
                                      {exTypeInfo.labelSets}
                                    </label>
                                    {exTypeInfo.type === 'cardio' ? (
                                      <input 
                                        type="number"
                                        placeholder="Ex: 10"
                                        value={currentSetsVal}
                                        onChange={(e) => handleInputChange(realSetsKey, e.target.value)}
                                        style={styles.loadInput}
                                      />
                                    ) : (
                                      <div style={styles.setsCounter}>
                                        <button 
                                          type="button" 
                                          onClick={() => handleInputChange(realSetsKey, Math.max(1, currentSetsVal - 1))}
                                          style={styles.setsBtn}
                                        >-</button>
                                        <span style={styles.setsValue}>{currentSetsVal}</span>
                                        <button 
                                          type="button" 
                                          onClick={() => handleInputChange(realSetsKey, Math.min(defaultRepsSets.sets + 2, currentSetsVal + 1))}
                                          style={styles.setsBtn}
                                        >+</button>
                                      </div>
                                    )}
                                  </div>
                                  <div style={styles.metricField}>
                                    <label style={styles.metricLabel}>
                                      {exTypeInfo.labelLoad}
                                    </label>
                                    <input 
                                      type={exTypeInfo.type === 'cardio' || exTypeInfo.isBodyweight ? 'text' : 'number'}
                                      placeholder={exTypeInfo.placeholderLoad}
                                      value={currentLoadVal}
                                      onChange={(e) => handleInputChange(realLoadKey, e.target.value)}
                                      style={styles.loadInput}
                                    />
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Assistente em Tempo Real Integrado no Card */}
                            {ex.status === 'pendente' && (
                              <div style={styles.cardAssistantBox}>
                                {activeAssistantExId === ex.id ? (
                                  <div style={styles.miniAssistantPanel}>
                                    <div style={styles.miniPanelLeft}>
                                      <Volume2 size={16} className="text-gradient" />
                                      <div>
                                        <span style={styles.miniPhaseLabel}>
                                          {assistantPhase === 'execucao' ? `EXECUÇÃO (${dynamicTimeText})` : 'DESCANSO (30s)'}
                                        </span>
                                        <div style={styles.miniTimerDisplay}>
                                          {assistantTimer}s
                                        </div>
                                      </div>
                                    </div>
                                    <div style={styles.miniPanelRight}>
                                      <button onClick={togglePauseAssistant} style={styles.miniAssistBtn} title="Play/Pause">
                                        {assistantRunning ? <Pause size={12} /> : <Play size={12} />}
                                      </button>
                                      <button onClick={handlePhaseTransition} style={styles.miniAssistBtn} title="Pular Fase">
                                        <FastForward size={12} />
                                      </button>
                                      <button onClick={() => setActiveAssistantExId(null)} style={{ ...styles.miniAssistBtn, color: 'var(--status-danger)' }} title="Desativar">
                                        <X size={12} />
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <button 
                                    onClick={() => startAssistant(ex.id)} 
                                    style={styles.activateAssistBtn}
                                  >
                                    <Timer size={14} /> Ativar Assistente de Série (Voz + Timer)
                                  </button>
                                )}
                              </div>
                            )}

                            {/* Feedback Rápido por Exercício (Fácil / OK / Difícil) */}
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              flexWrap: 'wrap',
                              padding: '8px 10px',
                              marginBottom: '10px',
                              borderRadius: '10px',
                              backgroundColor: 'var(--bg-tertiary)',
                              border: '1px solid var(--border-color)'
                            }}>
                              <span style={{ fontSize: '0.73rem', fontWeight: '700', color: 'var(--text-secondary)' }}>
                                Esforço sentido:
                              </span>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                {Object.values(FEEDBACK_LEVEL_META).map((meta) => {
                                  const isSelected = ex.feedbackNivel === meta.key;
                                  return (
                                    <button
                                      key={meta.key}
                                      type="button"
                                      onClick={() => handleSetExerciseFeedback(ex.id, meta.key)}
                                      style={{
                                        padding: '4px 10px',
                                        borderRadius: '8px',
                                        border: `1px solid ${isSelected ? meta.color : 'var(--border-color)'}`,
                                        backgroundColor: isSelected ? meta.bg : 'var(--bg-secondary)',
                                        color: isSelected ? meta.color : 'var(--text-secondary)',
                                        fontWeight: isSelected ? '800' : '600',
                                        fontSize: '0.74rem',
                                        cursor: 'pointer',
                                        transition: 'all 0.15s'
                                      }}
                                      title={`Marcar exercício como ${meta.label}`}
                                    >
                                      {meta.emoji} {meta.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div style={styles.exActions}>
                              {ex.status === 'pendente' ? (
                                <>
                                  <button onClick={() => {
                                    if (activeAssistantExId === ex.id) setActiveAssistantExId(null);
                                    
                                    let finalLoadFormatted = currentLoadVal;

                                    if (exTypeInfo.type === 'cardio') {
                                      if (!currentSetsVal || !currentLoadVal) {
                                        alert('Por favor, preencha o tempo e velocidade antes de concluir.');
                                        return;
                                      }
                                      finalLoadFormatted = currentLoadVal;
                                    } else if (exTypeInfo.isBodyweight) {
                                      // Para isometria e peso corporal, carga NÃO é obrigatória
                                      if (!currentLoadVal || String(currentLoadVal).trim() === '' || String(currentLoadVal).trim() === '0') {
                                        finalLoadFormatted = 'Peso do Corpo';
                                      } else {
                                        finalLoadFormatted = isNaN(parseFloat(currentLoadVal)) ? currentLoadVal : `${currentLoadVal} kg`;
                                      }
                                    } else {
                                      // Valida se preencheu a carga antes de completar (exercícios convencionais com pesos)
                                      if (!currentLoadVal || isNaN(parseFloat(currentLoadVal))) {
                                        alert('Por favor, informe a Carga Utilizada (kg) antes de concluir o exercício.');
                                        return;
                                      }
                                      finalLoadFormatted = `${currentLoadVal} kg`;
                                    }
                                    
                                    // Abre o modal de validação passando o exercício e os valores reais preenchidos
                                    setConfirmModalEx({
                                      ...ex,
                                      currentSetsVal,
                                      currentLoadVal: finalLoadFormatted
                                    });
                                    setConfirmReached100(null);
                                    setConfirmObs(ex.feedbackDificuldade || '');
                                    setConfirmFeedbackNivel(ex.feedbackNivel || 'ok');
                                  }} style={styles.btnDone}>
                                    <Check size={16} /> Concluído
                                  </button>
                                  <button onClick={() => {
                                    if (activeAssistantExId === ex.id) setActiveAssistantExId(null);
                                    handleSkipExercise(ex.id);
                                  }} style={styles.btnSkip}>
                                    <X size={16} /> Pular
                                  </button>
                                </>
                              ) : (
                                <div style={styles.statusCompletedRow}>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                    <span style={ex.status === 'concluido' ? styles.statusTextDone : styles.statusTextSkipped}>
                                      {ex.status === 'concluido' ? '✓ Concluído' : '✗ Pulado'}
                                    </span>
                                    {ex.status === 'concluido' && (
                                      <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                        Realizado: {ex.realSets} séries x {ex.realLoad}
                                      </span>
                                    )}
                                  </div>
                                  <button onClick={() => setExercises(prev => prev.map(e => e.id === ex.id ? { ...e, status: 'pendente' } : e))} style={styles.btnUndo}>
                                    Desfazer
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Se o split já estiver concluído, exibe um banner explicativo e bloqueia a finalização */}
                    {isSplitDone(activeSplit) ? (
                      <div style={{ ...styles.resultCard, padding: '24px', border: '1px dashed var(--border-color)', margin: '16px 0', textAlign: 'center' }} className="glass">
                        <Lock size={32} style={{ color: '#eab308', marginBottom: '8px' }} />
                        <h4 style={{ margin: 0, fontWeight: '700', fontSize: '0.95rem', color: '#eab308' }}>Treino do Dia Já Realizado!</h4>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>Você já concluiu este treino em definitivo. Ele só será liberado para nova execução na próxima semana.</p>
                      </div>
                    ) : (
                      <div style={styles.finishContainer}>
                        <button onClick={handleFinishWorkout} disabled={processedExercises < totalExercises} style={{ ...styles.finishWorkoutBtn, ...(processedExercises === totalExercises ? styles.finishWorkoutBtnActive : {}) }}>
                          Finalizar e Enviar Treino
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* 2. ABA DE MEDIDAS/AVALIAÇÃO */}
            {activeTab === 'medidas' && (
              <div style={{ width: '100%' }}>
                {medidasSubmitted ? (
                  /* Sucesso no Envio das Medidas */
                  <div style={styles.resultCard} className="animate-fade-in">
                    <div style={styles.awardCircle}>
                      <Check size={48} style={{ color: 'var(--status-success)' }} />
                    </div>
                    <span style={styles.badge100}>📋 Medidas Salvas</span>
                    <h3 style={styles.resultTitle}>Avaliação Enviada!</h3>
                    <p style={styles.resultDesc}>Seus dados foram catalogados e servirão de base para a inteligência de treinos.</p>

                    <div style={styles.auditLogBox}>
                      <h4 style={styles.auditTitle}>MOCK DO PAYLOAD ENVIADO (API MULTI-TENANT)</h4>
                      <div style={styles.auditContent}>
                        <p><strong>tenant_id:</strong> <code style={styles.code}>{activeTenant.id}</code></p>
                        <p><strong>user_id:</strong> <code style={styles.code}>{user?.id || 'u3'}</code></p>
                        <p><strong>Sexo / Idade:</strong> {formData.sexoBiologico === 'masculino' ? 'Masculino' : 'Feminino'} / {formData.idade} anos</p>
                        <p><strong>Peso / Altura:</strong> {formData.peso} kg / {formData.altura} cm</p>
                        <p><strong>Circunferências (Mandatórias):</strong> Pescoço: {formData.pescoco}cm | Peitoral: {formData.peitoral}cm | Cintura: {formData.cintura}cm | Abdômen: {formData.abdomen}cm | Quadril: {formData.quadril}cm | Coxas Dir. (Sup/Inf): {formData.coxaDirSuperior}cm / {formData.coxaDirInferior}cm | Coxas Esq. (Sup/Inf): {formData.coxaEsqSuperior}cm / {formData.coxaEsqInferior}cm | Braços (D/E): {formData.braçoDir}cm / {formData.braçoEsq}cm | Panturrilhas (D/E): {formData.panturrilhaDir}cm / {formData.panturrilhaEsq}cm</p>
                        <p><strong>Objetivo:</strong> {formData.objetivo.toUpperCase()}</p>
                        <p><strong>Rotina Relatada:</strong> {formData.descricaoRotina || 'Não informada'}</p>
                        <p><strong>Logística e Nutrição:</strong> Tempo: {formData.tempoSessao}min | Sono: {formData.horasSono}h (Nota: {formData.qualidadeSono}/10) | Equipamentos: {formData.equipamentos} | Atividade: {formData.nivelAtividade} | Hidratação: {formData.hidratacaoAtual}L | Suplementos: {formData.suplementos} | Restrições Alim.: {formData.restriçõesAlimentares} | Lesões: {formData.lesoes}</p>
                        <p><strong>Triagem PAR-Q:</strong> {formData.parqCardiaco === 'sim' ? '⚠️ HISTÓRICO CARDÍACO' : '✅ APTO'}</p>
                        <p><strong>Fotos de Evolução:</strong> Frente: {formData.fotoFrente} | Costas: {formData.fotoCostas} | Perfil: {formData.fotoPerfil}</p>
                        {formData.laudoFile && <p><strong>Laudo Anexado:</strong> {formData.laudoFile}</p>}
                      </div>
                    </div>

                    <button onClick={() => setMedidasSubmitted(false)} className="btn btn-secondary">
                      Editar Respostas
                    </button>
                  </div>
                ) : (
                  /* Formulário de Medidas em Acordeão */
                  <form onSubmit={handleMedidasSubmit} style={styles.medidasForm}>
                    
                    {/* Acordeão 1: Identificação & Objetivos */}
                    <div style={styles.accordionItem} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('identificacao')}>
                        <h4 style={styles.accordionTitle}>1. Identificação & Objetivos</h4>
                        {activeAccordion === 'identificacao' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      
                      {activeAccordion === 'identificacao' && (
                        <div style={styles.accordionContent}>
                          <div style={styles.formRow}>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Nome Completo</label>
                              <input 
                                type="text" 
                                value={formData.nome} 
                                onChange={(e) => handleInputChange('nome', e.target.value)} 
                                style={styles.inputField} 
                                required
                              />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Objetivo Principal</label>
                              <select 
                                value={formData.objetivo} 
                                onChange={(e) => handleInputChange('objetivo', e.target.value)} 
                                style={styles.selectField}
                              >
                                <option value="hipertrofia">Hipertrofia (Ganho de Massa)</option>
                                <option value="emagrecimento">Emagrecimento / Queima</option>
                                <option value="condicionamento">Condicionamento Físico</option>
                                <option value="saude">Melhoria de Saúde / Postura</option>
                              </select>
                            </div>
                          </div>
                          <div style={{ ...styles.formRow, marginTop: '16px' }}>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Sexo Biológico *</label>
                              <select 
                                value={formData.sexoBiologico} 
                                onChange={(e) => handleInputChange('sexoBiologico', e.target.value)} 
                                style={styles.selectField}
                                required
                              >
                                <option value="masculino">Masculino</option>
                                <option value="feminino">Feminino</option>
                              </select>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Idade *</label>
                              <input 
                                type="number" 
                                placeholder="Ex: 24" 
                                value={formData.idade} 
                                onChange={(e) => handleInputChange('idade', e.target.value)} 
                                style={styles.inputField} 
                                required
                              />
                            </div>
                          </div>
                          <div style={{ marginTop: '16px' }}>
                            <div style={{
                              padding: '12px',
                              backgroundColor: 'rgba(139, 92, 246, 0.08)',
                              borderLeft: '4px solid var(--primary)',
                              borderRadius: '4px',
                              fontSize: '0.85rem',
                              lineHeight: '1.4',
                              marginBottom: '8px',
                              color: 'var(--text-primary)'
                            }}>
                              Quanto maiores forem os detalhes sobre a sua rotina (horários de sono, se trabalha sentado ou em pé, nível de atividade diária, restrições de tempo), melhor! É fundamental também descrever com suas palavras e detalhadamente o seu objetivo principal, suas dificuldades e focos específicos (ex: foco no aumento de glúteos/bumbum, pernas, braços, definição abdominal, etc.), pois quanto mais detalhes, mais preciso e personalizado será o treino montado pelo professor e pela IA.
                            </div>
                            <label style={styles.formLabel}>Descreva a sua Rotina Diária, Objetivos & Focos</label>
                            <textarea
                              placeholder="Ex: Trabalho das 8h às 18h sentado, durmo 7h por noite, tenho 1h livre. Meu maior objetivo e foco é aumento de glúteos e pernas, tenho dificuldade para desenvolver braços..."
                              value={formData.descricaoRotina}
                              onChange={(e) => handleInputChange('descricaoRotina', e.target.value)}
                              style={{
                                ...styles.inputField,
                                minHeight: '90px',
                                resize: 'vertical',
                                width: '100%',
                                padding: '10px',
                                boxSizing: 'border-box',
                                fontFamily: 'inherit'
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 2: Composição Básica */}
                    <div style={styles.accordionItem} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('composicao')}>
                        <h4 style={styles.accordionTitle}>2. Composição Básica (Peso & Altura)</h4>
                        {activeAccordion === 'composicao' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      
                      {activeAccordion === 'composicao' && (
                        <div style={styles.accordionContent}>
                          <div style={styles.formRow}>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Peso (kg)</label>
                              <input 
                                type="number" 
                                step="0.1" 
                                placeholder="Ex: 75.5" 
                                value={formData.peso} 
                                onChange={(e) => handleInputChange('peso', e.target.value)} 
                                style={styles.inputField} 
                                required
                              />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Altura (cm)</label>
                              <input 
                                type="number" 
                                placeholder="Ex: 178" 
                                value={formData.altura} 
                                onChange={(e) => handleInputChange('altura', e.target.value)} 
                                style={styles.inputField} 
                                required
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 3: Circunferências */}
                    <div style={styles.accordionItem} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('circunferencias')}>
                        <h4 style={styles.accordionTitle}>3. Circunferências (Medidas em cm)</h4>
                        {activeAccordion === 'circunferencias' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      
                      {activeAccordion === 'circunferencias' && (
                        <div style={styles.accordionContent}>

                          {/* ── CARD TUTORIAL DE COMO TIRAR MEDIDAS ── */}
                          <div style={{
                            padding: '14px',
                            backgroundColor: 'rgba(139, 92, 246, 0.08)',
                            border: '1px solid rgba(139, 92, 246, 0.25)',
                            borderLeft: '4px solid var(--primary)',
                            borderRadius: '10px',
                            marginBottom: '16px'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Video size={18} color="var(--primary)" />
                                <span style={{ fontWeight: '700', fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                  Vídeo Tutorial: Como tirar suas medidas
                                </span>
                              </div>

                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                {tutorialCircunferenciasVideoUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setIsPlayingTutorialVideo(!isPlayingTutorialVideo)}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      padding: '6px 12px',
                                      borderRadius: '6px',
                                      backgroundColor: isPlayingTutorialVideo ? 'rgba(239, 68, 68, 0.15)' : 'var(--primary)',
                                      color: isPlayingTutorialVideo ? '#ef4444' : '#fff',
                                      border: isPlayingTutorialVideo ? '1px solid #ef4444' : 'none',
                                      fontSize: '0.78rem',
                                      fontWeight: '700',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <Play size={13} /> {isPlayingTutorialVideo ? 'Fechar Vídeo' : 'Assistir Tutorial'}
                                  </button>
                                )}

                                {/* Opção exclusiva do Administrador Master para configurar / alterar vídeo */}
                                {isMasterUser && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTutorialVideoInputUrl(tutorialCircunferenciasVideoUrl || '');
                                      setShowTutorialVideoModal(true);
                                    }}
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '6px 10px',
                                      borderRadius: '6px',
                                      backgroundColor: 'rgba(255, 255, 255, 0.08)',
                                      border: '1px dashed var(--primary)',
                                      color: 'var(--text-primary)',
                                      fontSize: '0.75rem',
                                      cursor: 'pointer',
                                      fontWeight: '600'
                                    }}
                                    title="Configuração exclusiva do Administrador Master"
                                  >
                                    <Upload size={13} /> {tutorialCircunferenciasVideoUrl ? 'Alterar Vídeo' : 'Upar Vídeo Tutorial'}
                                  </button>
                                )}
                              </div>
                            </div>

                            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                              Caso você não tenha um personal trainer presencial ou fita métrica profissional em casa, este vídeo ensina técnicas práticas e precisas para você medir cada parte do seu corpo com segurança.
                            </p>

                            {/* Player de Vídeo embutido */}
                            {isPlayingTutorialVideo && tutorialCircunferenciasVideoUrl && (
                              <div style={{ marginTop: '12px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)', backgroundColor: '#000' }}>
                                {tutorialCircunferenciasVideoUrl.startsWith('data:video') || tutorialCircunferenciasVideoUrl.startsWith('blob:') ? (
                                  <video 
                                    src={tutorialCircunferenciasVideoUrl} 
                                    controls 
                                    autoPlay 
                                    playsInline
                                    style={{ width: '100%', maxHeight: '280px', display: 'block' }}
                                  />
                                ) : (
                                  <iframe
                                    src={tutorialCircunferenciasVideoUrl}
                                    title="Tutorial de Circunferências"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    style={{ width: '100%', height: '240px', border: 'none', display: 'block' }}
                                  />
                                )}
                              </div>
                            )}

                            {!tutorialCircunferenciasVideoUrl && isMasterUser && (
                              <div style={{ marginTop: '8px', fontSize: '0.74rem', color: 'var(--accent-primary)' }}>
                                💡 <em>Como Administrador Master, clique em <strong>"Upar Vídeo Tutorial"</strong> acima para publicar o vídeo para todos os alunos.</em>
                              </div>
                            )}
                          </div>

                          {/* ── ALERTA OBRIGATÓRIO: MEDIR OS DOIS LADOS (ASSIMETRIA) ── */}
                          <div style={{
                            padding: '12px 14px',
                            backgroundColor: 'rgba(234, 179, 8, 0.09)',
                            borderLeft: '4px solid #eab308',
                            borderRadius: '8px',
                            marginBottom: '16px',
                            fontSize: '0.83rem',
                            lineHeight: '1.45',
                            color: 'var(--text-primary)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: '700', color: '#eab308', marginBottom: '4px' }}>
                              <AlertTriangle size={16} /> Importante: Meça sempre os dois lados separadamente!
                            </div>
                            Nosso corpo naturalmente possui <strong>assimetrias musculares</strong>. A circunferência do seu lado direito (braço, coxa, panturrilha) <strong>dificilmente será igual à do lado esquerdo</strong>. Nunca repita o mesmo valor nos dois lados sem medir de fato ambos: registrar a medida real de cada lado é essencial para que o professor e a IA detectem desequilíbrios de força e corrijam a sua simetria nos treinos.
                          </div>

                          <div style={styles.gridMedidas}>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Pescoço (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.pescoco} onChange={(e) => handleInputChange('pescoco', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Peitoral (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.peitoral} onChange={(e) => handleInputChange('peitoral', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Cintura (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.cintura} onChange={(e) => handleInputChange('cintura', e.target.value)} style={styles.inputField} required />
                              <span style={styles.fieldSupportText}>Meça a parte mais estreita do tronco, geralmente 2 a 3 dedos acima do umbigo.</span>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Abdômen (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.abdomen} onChange={(e) => handleInputChange('abdomen', e.target.value)} style={styles.inputField} required />
                              <span style={styles.fieldSupportText}>Meça na região de maior volume, exatamente sobre a linha do umbigo.</span>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Quadril (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.quadril} onChange={(e) => handleInputChange('quadril', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Braço Esq. (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.braçoEsq} onChange={(e) => handleInputChange('braçoEsq', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Braço Dir. (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.braçoDir} onChange={(e) => handleInputChange('braçoDir', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Coxa Esq. Superior (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.coxaEsqSuperior} onChange={(e) => handleInputChange('coxaEsqSuperior', e.target.value)} style={styles.inputField} required />
                              <span style={styles.fieldSupportText}>Meça a região 4 dedos abaixo da virilha.</span>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Coxa Esq. Inferior (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.coxaEsqInferior} onChange={(e) => handleInputChange('coxaEsqInferior', e.target.value)} style={styles.inputField} required />
                              <span style={styles.fieldSupportText}>Meça a região 4 dedos acima do joelho.</span>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Coxa Dir. Superior (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.coxaDirSuperior} onChange={(e) => handleInputChange('coxaDirSuperior', e.target.value)} style={styles.inputField} required />
                              <span style={styles.fieldSupportText}>Meça a região 4 dedos abaixo da virilha.</span>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Coxa Dir. Inferior (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.coxaDirInferior} onChange={(e) => handleInputChange('coxaDirInferior', e.target.value)} style={styles.inputField} required />
                              <span style={styles.fieldSupportText}>Meça a região 4 dedos acima do joelho.</span>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Panturrilha Esq. (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.panturrilhaEsq} onChange={(e) => handleInputChange('panturrilhaEsq', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Panturrilha Dir. (cm) *</label>
                              <input type="number" placeholder="cm" value={formData.panturrilhaDir} onChange={(e) => handleInputChange('panturrilhaDir', e.target.value)} style={styles.inputField} required />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 4: Logística & Hábitos */}
                    <div style={styles.accordionItem} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('logistica')}>
                        <h4 style={styles.accordionTitle}>4. Logística de Treino & Nutrição</h4>
                        {activeAccordion === 'logistica' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      
                      {activeAccordion === 'logistica' && (
                        <div style={styles.accordionContent}>
                          <div style={styles.gridMedidas}>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Frequência Semanal (Dias)</label>
                              <select value={formData.frequenciaSemanal} onChange={(e) => handleInputChange('frequenciaSemanal', e.target.value)} style={styles.selectField}>
                                <option value="2">2 dias/semana</option>
                                <option value="3">3 dias/semana</option>
                                <option value="4">4 dias/semana</option>
                                <option value="5">5+ dias/semana</option>
                              </select>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Nível de Experiência</label>
                              <select value={formData.nivelExperiencia} onChange={(e) => handleInputChange('nivelExperiencia', e.target.value)} style={styles.selectField}>
                                <option value="iniciante">Iniciante (Nunca treinei)</option>
                                <option value="intermediario">Intermediário (Já treino)</option>
                                <option value="avancado">Avançado (Mais de 2 anos)</option>
                              </select>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Horas de Sono / Noite</label>
                              <input type="number" placeholder="Horas" value={formData.horasSono} onChange={(e) => handleInputChange('horasSono', e.target.value)} style={styles.inputField} />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Qualidade do Sono (0 a 10) *</label>
                              <input type="number" min="0" max="10" placeholder="0-10" value={formData.qualidadeSono} onChange={(e) => handleInputChange('qualidadeSono', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Refeições ao Dia</label>
                              <input type="number" placeholder="Refeições" value={formData.refeicoesDiarias} onChange={(e) => handleInputChange('refeicoesDiarias', e.target.value)} style={styles.inputField} />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Tempo por Sessão (min) *</label>
                              <input type="number" placeholder="Ex: 60" value={formData.tempoSessao} onChange={(e) => handleInputChange('tempoSessao', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Equipamentos Disponíveis *</label>
                              <select value={formData.equipamentos} onChange={(e) => handleInputChange('equipamentos', e.target.value)} style={styles.selectField} required>
                                <option value="completa">Academia Completa</option>
                                <option value="basica">Academia Básica / Condomínio</option>
                                <option value="calistenia">Halteres / Peso Corporal</option>
                              </select>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Nível de Atividade (Trabalho) *</label>
                              <select value={formData.nivelAtividade} onChange={(e) => handleInputChange('nivelAtividade', e.target.value)} style={styles.selectField} required>
                                <option value="sentado">Sentado a maior parte do tempo</option>
                                <option value="em_pe">Em pé a maior parte do tempo</option>
                                <option value="pesado">Trabalho braçal / Ativo</option>
                              </select>
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Hidratação Atual (Liters/dia) *</label>
                              <input type="number" step="0.1" placeholder="Ex: 2.5" value={formData.hidratacaoAtual} onChange={(e) => handleInputChange('hidratacaoAtual', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Uso de Suplementos *</label>
                              <input type="text" placeholder="Ex: Creatina, Whey..." value={formData.suplementos} onChange={(e) => handleInputChange('suplementos', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Restrições Alimentares *</label>
                              <input type="text" placeholder="Ex: Glúten, Lactose ou Nenhuma" value={formData.restriçõesAlimentares} onChange={(e) => handleInputChange('restriçõesAlimentares', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Preferências Alimentares *</label>
                              <input type="text" placeholder="Ex: Frango, Ovos, Vegetais..." value={formData.preferenciasAlimentares} onChange={(e) => handleInputChange('preferenciasAlimentares', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Lesões ou Limitações *</label>
                              <input type="text" placeholder="Ex: Joelho esquerdo, coluna ou Nenhuma" value={formData.lesoes} onChange={(e) => handleInputChange('lesoes', e.target.value)} style={styles.inputField} required />
                            </div>
                            <div style={styles.inputGroup}>
                              <label style={styles.formLabel}>Preferências de Exercício *</label>
                              <input type="text" placeholder="Ex: Halteres, máquinas ou Nenhuma" value={formData.preferencias} onChange={(e) => handleInputChange('preferencias', e.target.value)} style={styles.inputField} required />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 5: Triagem de Saúde (PAR-Q) - Obrigatório */}
                    <div style={{ ...styles.accordionItem, border: '1px solid var(--status-danger)' }} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('parq')}>
                        <h4 style={{ ...styles.accordionTitle, color: 'var(--status-danger)' }}>
                          5. Triagem de Saúde Obrigatória (PAR-Q)
                        </h4>
                        {activeAccordion === 'parq' ? <ChevronUp size={18} style={{ color: 'var(--status-danger)' }} /> : <ChevronDown size={18} style={{ color: 'var(--status-danger)' }} />}
                      </div>
                      
                      {activeAccordion === 'parq' && (
                        <div style={styles.accordionContent}>
                          <p style={styles.parqDisclaimer}>
                            Para sua segurança jurídica e física, responda às seguintes perguntas sobre o seu histórico médico:
                          </p>

                          {/* Pergunta 1 */}
                          <div style={styles.parqQuestionRow}>
                            <span style={styles.parqText}>1. Algum médico já disse que você possui algum problema de coração e recomendou apenas atividades sob supervisão?</span>
                            <div style={styles.radioGroup}>
                              <label><input type="radio" name="parqCardiaco" checked={formData.parqCardiaco === 'sim'} onChange={() => handleInputChange('parqCardiaco', 'sim')} /> Sim</label>
                              <label><input type="radio" name="parqCardiaco" checked={formData.parqCardiaco === 'nao'} onChange={() => handleInputChange('parqCardiaco', 'nao')} /> Não</label>
                            </div>
                          </div>

                          {/* Pergunta 2 */}
                          <div style={styles.parqQuestionRow}>
                            <span style={styles.parqText}>2. Você sente dores no peito com frequência quando realiza atividades físicas ou em repouso?</span>
                            <div style={styles.radioGroup}>
                              <label><input type="radio" name="parqDorPeito" checked={formData.parqDorPeito === 'sim'} onChange={() => handleInputChange('parqDorPeito', 'sim')} /> Sim</label>
                              <label><input type="radio" name="parqDorPeito" checked={formData.parqDorPeito === 'nao'} onChange={() => handleInputChange('parqDorPeito', 'nao')} /> Não</label>
                            </div>
                          </div>

                          {/* Pergunta 3 */}
                          <div style={styles.parqQuestionRow}>
                            <span style={styles.parqText}>3. Você usa medicamentos de controle para pressão arterial ou problemas cardíacos?</span>
                            <div style={styles.radioGroup}>
                              <label><input type="radio" name="parqMedicamento" checked={formData.parqMedicamento === 'sim'} onChange={() => handleInputChange('parqMedicamento', 'sim')} /> Sim</label>
                              <label><input type="radio" name="parqMedicamento" checked={formData.parqMedicamento === 'nao'} onChange={() => handleInputChange('parqMedicamento', 'nao')} /> Não</label>
                            </div>
                          </div>

                          {/* Aceite de Termos */}
                          <div style={styles.termRow}>
                            <input 
                              type="checkbox" 
                              id="termCheckbox" 
                              checked={formData.parqTermo} 
                              onChange={(e) => handleInputChange('parqTermo', e.target.checked)} 
                              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                            />
                            <label htmlFor="termCheckbox" style={styles.termLabel}>
                              Declaro que as respostas acima são verdadeiras e estou ciente de que a falsidade das declarações pode acarretar riscos à minha saúde física.
                            </label>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 6: Composição Avançada & Sinais Vitais (Opcionais) */}
                    <div style={styles.accordionItem} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('avancado')}>
                        <h4 style={styles.accordionTitle}>6. Composição Avançada (Opcionais)</h4>
                        {activeAccordion === 'avancado' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      
                      {activeAccordion === 'avancado' && (
                        <div style={styles.accordionContent}>
                          <div style={styles.gridMedidas}>
                            
                            <div style={styles.inputGroup}>
                              <div style={styles.labelWithTooltip}>
                                <label style={styles.formLabel}>Gordura Corporal (%)</label>
                                <button type="button" onClick={() => setActiveTooltip(activeTooltip === 'percentualGordura' ? null : 'percentualGordura')} style={styles.tooltipBtn}>
                                  <HelpCircle size={14} />
                                </button>
                              </div>
                              <input type="number" placeholder="Opcional" value={formData.percentualGordura} onChange={(e) => handleInputChange('percentualGordura', e.target.value)} style={styles.inputField} />
                              {activeTooltip === 'percentualGordura' && <span style={styles.tooltipText}>{TOOLTIP_TEXTS.percentualGordura}</span>}
                            </div>

                            <div style={styles.inputGroup}>
                              <div style={styles.labelWithTooltip}>
                                <label style={styles.formLabel}>Massa Magra (kg)</label>
                                <button type="button" onClick={() => setActiveTooltip(activeTooltip === 'massaMagra' ? null : 'massaMagra')} style={styles.tooltipBtn}>
                                  <HelpCircle size={14} />
                                </button>
                              </div>
                              <input type="number" placeholder="Opcional" value={formData.massaMagra} onChange={(e) => handleInputChange('massaMagra', e.target.value)} style={styles.inputField} />
                              {activeTooltip === 'massaMagra' && <span style={styles.tooltipText}>{TOOLTIP_TEXTS.massaMagra}</span>}
                            </div>

                            <div style={styles.inputGroup}>
                              <div style={styles.labelWithTooltip}>
                                <label style={styles.formLabel}>Gordura Visceral</label>
                                <button type="button" onClick={() => setActiveTooltip(activeTooltip === 'gorduraVisceral' ? null : 'gorduraVisceral')} style={styles.tooltipBtn}>
                                  <HelpCircle size={14} />
                                </button>
                              </div>
                              <input type="number" placeholder="Opcional" value={formData.gorduraVisceral} onChange={(e) => handleInputChange('gorduraVisceral', e.target.value)} style={styles.inputField} />
                              {activeTooltip === 'gorduraVisceral' && <span style={styles.tooltipText}>{TOOLTIP_TEXTS.gorduraVisceral}</span>}
                            </div>

                            <div style={styles.inputGroup}>
                              <div style={styles.labelWithTooltip}>
                                <label style={styles.formLabel}>FC Repouso (bpm)</label>
                                <button type="button" onClick={() => setActiveTooltip(activeTooltip === 'fcRepouso' ? null : 'fcRepouso')} style={styles.tooltipBtn}>
                                  <HelpCircle size={14} />
                                </button>
                              </div>
                              <input type="number" placeholder="Opcional" value={formData.fcRepouso} onChange={(e) => handleInputChange('fcRepouso', e.target.value)} style={styles.inputField} />
                              {activeTooltip === 'fcRepouso' && <span style={styles.tooltipText}>{TOOLTIP_TEXTS.fcRepouso}</span>}
                            </div>

                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 7: Upload de Laudos Externos */}
                    <div style={styles.accordionItem} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('laudos')}>
                        <h4 style={styles.accordionTitle}>7. Laudos Externos (Exames / Bioimpedância)</h4>
                        {activeAccordion === 'laudos' ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </div>
                      
                      {activeAccordion === 'laudos' && (
                        <div style={styles.accordionContent}>
                          <p style={styles.parqDisclaimer}>
                            Anexe exames médicos, avaliações físicas externas ou laudos de bioimpedância clínica (Formatos aceitos: PDF ou Imagem):
                          </p>

                          <div style={styles.uploadBox}>
                            <Upload size={32} style={{ color: 'var(--primary)', marginBottom: '12px' }} />
                            <label style={styles.uploadLabel} className="btn-secondary btn">
                              Escolher Arquivo...
                              <input 
                                type="file" 
                                accept=".pdf,image/*" 
                                onChange={handleFileUpload} 
                                style={{ display: 'none' }}
                              />
                            </label>
                            
                            {formData.laudoFile ? (
                              <div style={styles.fileDisplay}>
                                <FileText size={16} />
                                <span>{formData.laudoFile}</span>
                              </div>
                            ) : (
                              <span style={styles.uploadHint}>Nenhum arquivo anexado</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Acordeão 8: Registro Fotográfico de Evolução */}
                    <div style={{ ...styles.accordionItem, border: '1px solid var(--primary)' }} className="glass">
                      <div style={styles.accordionHeader} onClick={() => toggleAccordion('fotos')}>
                        <h4 style={{ ...styles.accordionTitle, color: 'var(--primary)' }}>8. Registro Fotográfico (Fotos de Evolução) *</h4>
                        {activeAccordion === 'fotos' ? <ChevronUp size={18} style={{ color: 'var(--primary)' }} /> : <ChevronDown size={18} style={{ color: 'var(--primary)' }} />}
                      </div>

                      {activeAccordion === 'fotos' && (
                        <div style={styles.accordionContent}>
                          <p style={{ ...styles.parqDisclaimer, color: 'var(--text-primary)', fontWeight: 'bold', marginBottom: '12px' }}>
                            📸 INSTRUÇÕES DE UX: Para garantir o melhor acompanhamento da sua progressão física, tire as fotos de corpo inteiro sob boa iluminação e, preferencialmente, utilizando trajes de banho (sunga/biquíni).
                          </p>

                          <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: '16px',
                            marginTop: '16px'
                          }}>
                            {/* Foto Frente */}
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              padding: '16px',
                              border: '1px dashed var(--border-color)',
                              borderRadius: '8px',
                              backgroundColor: 'var(--bg-tertiary)'
                            }}>
                              <img 
                                src={formData.sexoBiologico === 'feminino' ? SILHOUETTES.feminino.frente : SILHOUETTES.masculino.frente} 
                                alt="Silhueta Frente" 
                                style={{ width: '80px', height: '140px', objectFit: 'contain', marginBottom: '8px', borderRadius: '4px' }} 
                              />
                              <span style={{ fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '8px' }}>Frente (Posição ereta) *</span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => {
                                  const file = e.target.files[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setFormData(prev => ({ 
                                        ...prev, 
                                        fotoFrente: file.name,
                                        fotoFrenteBase64: reader.result 
                                      }));
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                                required
                              />
                              {formData.fotoFrente && <span style={{ fontSize: '0.75rem', color: 'var(--status-success)', marginTop: '6px' }}>✓ {formData.fotoFrente}</span>}
                            </div>

                            {/* Foto Costas */}
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              padding: '16px',
                              border: '1px dashed var(--border-color)',
                              borderRadius: '8px',
                              backgroundColor: 'var(--bg-tertiary)'
                            }}>
                              <img 
                                src={formData.sexoBiologico === 'feminino' ? SILHOUETTES.feminino.costas : SILHOUETTES.masculino.costas} 
                                alt="Silhueta Costas" 
                                style={{ width: '80px', height: '140px', objectFit: 'contain', marginBottom: '8px', borderRadius: '4px' }} 
                              />
                              <span style={{ fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '8px' }}>Costas (De costas) *</span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => {
                                  const file = e.target.files[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setFormData(prev => ({ 
                                        ...prev, 
                                        fotoCostas: file.name,
                                        fotoCostasBase64: reader.result 
                                      }));
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                                required
                              />
                              {formData.fotoCostas && <span style={{ fontSize: '0.75rem', color: 'var(--status-success)', marginTop: '6px' }}>✓ {formData.fotoCostas}</span>}
                            </div>

                            {/* Foto Perfil */}
                            <div style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              padding: '16px',
                              border: '1px dashed var(--border-color)',
                              borderRadius: '8px',
                              backgroundColor: 'var(--bg-tertiary)'
                            }}>
                              <img 
                                src={formData.sexoBiologico === 'feminino' ? SILHOUETTES.feminino.perfil : SILHOUETTES.masculino.perfil} 
                                alt="Silhueta Perfil" 
                                style={{ width: '80px', height: '140px', objectFit: 'contain', marginBottom: '8px', borderRadius: '4px' }} 
                              />
                              <span style={{ fontSize: '0.8rem', fontWeight: 'bold', marginBottom: '8px' }}>Perfil (Braços na altura do peito) *</span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                onChange={(e) => {
                                  const file = e.target.files[0];
                                  if (file) {
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setFormData(prev => ({ 
                                        ...prev, 
                                        fotoPerfil: file.name,
                                        fotoPerfilBase64: reader.result 
                                      }));
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                                required
                              />
                              {formData.fotoPerfil && <span style={{ fontSize: '0.75rem', color: 'var(--status-success)', marginTop: '6px' }}>✓ {formData.fotoPerfil}</span>}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Botão de Gravação de Medidas com Bloqueio de Cooldown */}
                    <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {(() => {
                        const isVip = workoutsByStudent && workoutsByStudent[user?.id]?.isVip;
                        const cooldownDays = isVip ? 30 : 90;
                        
                        let isCoolingDown = false;
                        let daysLeft = 0;
                        
                        const hasWorkout = workoutsByStudent && workoutsByStudent[user?.id];
                        const hasPending = pendingEvaluations && pendingEvaluations.some(ev => ev.userId === user?.id);

                        if (lastEvalDate && (hasWorkout || hasPending)) {
                          const timeDiff = new Date().getTime() - lastEvalDate.getTime();
                          const diffDays = Math.floor(timeDiff / (1000 * 3600 * 24));
                          daysLeft = cooldownDays - diffDays;
                          isCoolingDown = daysLeft > 0;
                        }

                        return (
                          <>
                            <button 
                              type="submit" 
                              disabled={isCoolingDown || isSubmitting}
                              style={{
                                ...styles.submitMedidasBtn,
                                ...((isCoolingDown || isSubmitting) ? { backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-muted)', cursor: 'not-allowed', borderColor: 'var(--border-color)' } : {})
                              }}
                              className={(isCoolingDown || isSubmitting) ? "btn-disabled" : "btn-primary"}
                            >
                              {isSubmitting 
                                ? "Comprimindo Fotos & Enviando..." 
                                : isCoolingDown 
                                  ? `Sua próxima avaliação estará liberada em ${daysLeft} dias` 
                                  : "Enviar Medidas com tenant_id"
                              }
                            </button>
                            {isCoolingDown && (
                              <div style={{ display: 'flex', justifyContent: 'center', gap: '4px', fontSize: '0.8rem', marginTop: '4px' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Quer atualizar mais rápido?</span>
                                <button 
                                  type="button" 
                                  onClick={() => {
                                    setVirtualRoute('/planos');
                                  }}
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: 'var(--primary)',
                                    fontWeight: 'bold',
                                    cursor: 'pointer',
                                    textDecoration: 'underline',
                                    padding: 0
                                  }}
                                >
                                  Seja VIP
                                </button>
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>

                  </form>
                )}
              </div>
            )}

            {/* 3. ABA DE EVOLUÇÃO (HISTÓRICO DO ALUNO) */}
            {activeTab === 'evolucao' && (() => {
              // Filtra avaliações (aprovadas e pendentes) deste aluno, ordenadas por data
              const allMyEvals = [...(approvedEvaluations || []), ...(pendingEvaluations || [])]
                .filter(ev => ev.userId === user?.id)
                .sort((a, b) => new Date(a._approvedAt || a.date || 0) - new Date(b._approvedAt || b.date || 0));

              // Separa Histórico de Treino de Avaliações Físicas
              const myEvals = allMyEvals.filter(ev => !ev.formData?.workoutCompleted);
              const workoutHistory = allMyEvals.filter(ev => ev.formData?.workoutCompleted);

              const fmtDate = (iso) => iso
                ? new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
                : '—';

              // Dados de peso para gráfico
              const weightData = myEvals.map(ev => ({
                label: fmtDate(ev._approvedAt || ev.date),
                value: parseFloat((ev.formData?.peso || ev.peso || '').toString().replace(',', '.')) || null
              })).filter(d => d.value !== null);

              // Medidas para tabela comparativa
              const measureKeys = [
                { key: 'peso', label: 'Peso (kg)' },
                { key: 'cintura', label: 'Cintura (cm)' },
                { key: 'quadril', label: 'Quadril (cm)' },
                { key: 'abdomen', label: 'Abdômen (cm)' },
                { key: 'braçoEsq', label: 'Braço Esq. (cm)' },
                { key: 'coxaEsqSuperior', label: 'Coxa Esq. (cm)' },
                { key: 'peitoral', label: 'Peitoral (cm)' }
              ];

              const getVal = (ev, key) => {
                const raw = ev.formData?.[key] ?? ev[key] ?? null;
                return raw !== '' && raw !== null && raw !== undefined ? parseFloat(String(raw).replace(',', '.')) : null;
              };

              const firstEval = myEvals[0];
              const lastEval = myEvals[myEvals.length - 1];

              // Treinos aprovados para acervo
              const myTreinos = myEvals.filter(ev => ev.vipHtml || workoutsByStudent?.[user?.id]?.vipHtml);

              // SVG Graph helper
              const GraphLine = ({ data, color = 'var(--primary)', height = 100, label }) => {
                if (data.length < 2) return (
                  <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    <BarChart2 size={28} style={{ opacity: 0.2, display: 'block', margin: '0 auto 8px' }} />
                    Mínimo 2 avaliações necessárias para o gráfico
                  </div>
                );
                const vals = data.map(d => d.value);
                const min = Math.min(...vals) * 0.97;
                const max = Math.max(...vals) * 1.03;
                const W = 320; const H = height;
                const px = (i) => (i / (data.length - 1)) * (W - 32) + 16;
                const py = (v) => H - ((v - min) / (max - min)) * (H - 24) - 12;
                const pts = data.map((d, i) => `${px(i)},${py(d.value)}`).join(' ');
                return (
                  <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: `${H}px`, overflow: 'visible' }}>
                    <polyline fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" points={pts} />
                    {data.map((d, i) => (
                      <g key={i}>
                        <circle cx={px(i)} cy={py(d.value)} r={4} fill={color} />
                        <text x={px(i)} y={py(d.value) - 8} textAnchor="middle" fontSize="10" fill="var(--text-secondary)">{d.value}</text>
                        <text x={px(i)} y={H} textAnchor="middle" fontSize="9" fill="var(--text-muted)">{d.label}</text>
                      </g>
                    ))}
                  </svg>
                );
              };

              return (
                <div style={{ width: '100%' }} className="animate-fade-in">

                  {myEvals.length === 0 ? (
                    <div style={{
                      display: 'flex', flexDirection: 'column', alignItems: 'center',
                      justifyContent: 'center', padding: '48px 20px',
                      borderRadius: 'var(--radius-md)',
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px solid var(--border-color)',
                      textAlign: 'center', gap: '12px'
                    }}>
                      <TrendingUp size={48} style={{ opacity: 0.15 }} />
                      <p style={{ fontWeight: '700', fontSize: '1rem' }}>Nenhuma avaliação aprovada ainda</p>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', maxWidth: '340px' }}>
                        Preencha sua avaliação física na aba <strong>Medidas</strong> para que o professor aprove e o histórico comece a ser registrado aqui.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* ── SEÇÃO 1: GALERIA FOTOGRÁFICA ──────────────────────────── */}
                      <div style={{
                        padding: '20px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)',
                        marginBottom: '20px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                          <Camera size={18} style={{ color: 'var(--primary)' }} />
                          <h4 style={{ fontSize: '1rem', fontWeight: '700', margin: 0 }}>Linha do Tempo Fotográfica</h4>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>{myEvals.length} avaliação(ões) registrada(s)</span>
                        </div>

                        <div style={{ display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '8px' }}>
                          {myEvals.map((ev, idx) => {
                            const hasFotoFrente = ev.fotoFrenteBase64 || ev.formData?.fotoFrenteBase64;
                            const hasFotoCostas = ev.fotoCostasBase64 || ev.formData?.fotoCostasBase64;
                            const hasFotoPerfil = ev.fotoPerfilBase64 || ev.formData?.fotoPerfilBase64;
                            const frenteUrl = hasFotoFrente || null;
                            const costasUrl = hasFotoCostas || null;
                            const perfilUrl = hasFotoPerfil || null;
                            const anyPhoto = frenteUrl || costasUrl || perfilUrl;
                            const evDate = fmtDate(ev._approvedAt || ev.date);
                            const evObj = ev.formData?.objetivo || ev.objetivo || '—';
                            const evPeso = ev.formData?.peso || ev.peso || '?';
                            const isLatest = idx === myEvals.length - 1;

                            return (
                              <div key={ev.id} style={{
                                minWidth: '220px',
                                border: `1px solid ${isLatest ? 'var(--primary)' : 'var(--border-color)'}`,
                                borderRadius: 'var(--radius-md)',
                                overflow: 'hidden',
                                flexShrink: 0,
                                backgroundColor: 'var(--bg-tertiary)'
                              }}>
                                <div style={{
                                  padding: '8px 12px',
                                  backgroundColor: isLatest ? 'rgba(139,92,246,0.1)' : 'var(--bg-secondary)',
                                  borderBottom: '1px solid var(--border-color)',
                                  display: 'flex', alignItems: 'center', justifyContent: 'space-between'
                                }}>
                                  <div>
                                    <div style={{ fontSize: '0.75rem', fontWeight: '700', color: isLatest ? 'var(--primary)' : 'var(--text-primary)' }}>
                                      {isLatest ? '✨ Mais Recente' : `Avaliação ${idx + 1}`}
                                    </div>
                                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{evDate}</div>
                                  </div>
                                  <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', textAlign: 'right' }}>
                                    <div>{evObj}</div>
                                    <div style={{ fontWeight: '700' }}>{evPeso}kg</div>
                                  </div>
                                </div>

                                <div style={{ display: 'flex', gap: '4px', padding: '8px' }}>
                                  {anyPhoto ? (
                                    [['Frente', frenteUrl], ['Costas', costasUrl], ['Perfil', perfilUrl]].map(([label, url]) => (
                                      <div key={label} style={{ flex: 1, textAlign: 'center' }}>
                                        <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginBottom: '3px' }}>{label}</div>
                                        {url ? (
                                          <img
                                            src={url}
                                            alt={label}
                                            style={{ width: '100%', height: '80px', objectFit: 'cover', borderRadius: '4px', border: '1px solid var(--border-color)', cursor: 'zoom-in' }}
                                            onClick={() => setLightboxPhoto({ url, label: `${evDate} — ${label}` })}
                                          />
                                        ) : (
                                          <div style={{
                                            width: '100%', height: '80px', borderRadius: '4px',
                                            border: '1px dashed var(--border-color)',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            color: 'var(--text-muted)', opacity: 0.4
                                          }}>
                                            <ImageOff size={18} />
                                          </div>
                                        )}
                                      </div>
                                    ))
                                  ) : (
                                    <div style={{
                                      flex: 1, padding: '12px 8px',
                                      display: 'flex', flexDirection: 'column',
                                      alignItems: 'center', justifyContent: 'center',
                                      gap: '6px', textAlign: 'center'
                                    }}>
                                      <ImageOff size={22} style={{ opacity: 0.2 }} />
                                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                                        Fotos não enviadas<br/>nesta avaliação
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {(ev.laudoFileBase64 || ev.formData?.laudoFileBase64) && (
                                  <div style={{ padding: '4px 8px 8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <FileText size={12} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                                    <a
                                      href={ev.laudoFileBase64 || ev.formData?.laudoFileBase64}
                                      download={ev.laudoFile || ev.formData?.laudoFile || 'laudo.pdf'}
                                      style={{ fontSize: '0.65rem', color: 'var(--primary)', textDecoration: 'underline' }}
                                    >Baixar Laudo</a>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* ── SEÇÃO 2: GRÁFICO DE PESO + TABELA COMPARATIVA ─────────── */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                        gap: '20px',
                        marginBottom: '20px'
                      }}>
                        {/* Gráfico de Peso */}
                        <div style={{
                          padding: '20px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                            <Scale size={16} style={{ color: 'var(--primary)' }} />
                            <h4 style={{ fontSize: '0.95rem', fontWeight: '700', margin: 0 }}>Evolução do Peso (kg)</h4>
                          </div>
                          <GraphLine data={weightData} />
                        </div>

                        {/* Tabela Comparativa de Medidas */}
                        <div style={{
                          padding: '20px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                            <Ruler size={16} style={{ color: 'var(--primary)' }} />
                            <h4 style={{ fontSize: '0.95rem', fontWeight: '700', margin: 0 }}>Medidas Comparativas</h4>
                            {myEvals.length >= 2 && (
                              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                                {fmtDate(firstEval._approvedAt)} → {fmtDate(lastEval._approvedAt)}
                              </span>
                            )}
                          </div>
                          {myEvals.length < 2 ? (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '16px' }}>Mínimo 2 avaliações para comparar medidas.</p>
                          ) : (
                            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                              <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-secondary)' }}>
                                  <th style={{ padding: '6px 0', textAlign: 'left', fontWeight: '600' }}>Medida</th>
                                  <th style={{ textAlign: 'center', fontWeight: '600' }}>Início</th>
                                  <th style={{ textAlign: 'center', fontWeight: '600' }}>Atual</th>
                                  <th style={{ textAlign: 'right', fontWeight: '600' }}>Δ</th>
                                </tr>
                              </thead>
                              <tbody>
                                {measureKeys.map(({ key, label }) => {
                                  const v1 = getVal(firstEval, key);
                                  const v2 = getVal(lastEval, key);
                                  if (v1 === null && v2 === null) return null;
                                  const diff = (v1 !== null && v2 !== null) ? (v2 - v1).toFixed(1) : null;
                                  const isGood = key === 'peso' ? diff <= 0 : (key.includes('cintura') || key.includes('abdomen') ? diff <= 0 : diff >= 0);
                                  return (
                                    <tr key={key} style={{ borderBottom: '1px dashed var(--border-color)' }}>
                                      <td style={{ padding: '7px 0', color: 'var(--text-secondary)' }}>{label}</td>
                                      <td style={{ textAlign: 'center' }}>{v1 ?? '—'}</td>
                                      <td style={{ textAlign: 'center', fontWeight: '700' }}>{v2 ?? '—'}</td>
                                      <td style={{
                                        textAlign: 'right', fontWeight: '700',
                                        color: diff === null ? 'var(--text-muted)' : (parseFloat(diff) === 0 ? 'var(--text-muted)' : (isGood ? 'var(--status-success)' : 'var(--status-danger)'))
                                      }}>
                                        {diff !== null ? (parseFloat(diff) > 0 ? `+${diff}` : diff) : '—'}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          )}
                        </div>
                      </div>

                      {/* ── SEÇÃO 3: ACERVO DE TREINOS APROVADOS ─────────────────── */}
                      <div style={{
                        padding: '20px',
                        borderRadius: 'var(--radius-md)',
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--border-color)'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                          <Dumbbell size={16} style={{ color: 'var(--primary)' }} />
                          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', margin: 0 }}>Histórico de Programas de Treino</h4>
                        </div>

                        {(() => {
                          const treinoAtual = workoutsByStudent?.[user?.id];
                          const hasAtual = treinoAtual?.vipHtml;
                          if (!hasAtual && myEvals.length === 0) return (
                            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '16px' }}>Nenhum programa de treino no histórico.</p>
                          );

                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                              {/* Treino ativo atual */}
                              {hasAtual && (
                                <div style={{
                                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                  flexWrap: 'wrap', gap: '10px',
                                  padding: '12px 14px',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1px solid rgba(139,92,246,0.4)',
                                  backgroundColor: 'rgba(139,92,246,0.06)'
                                }}>
                                  <div>
                                    <div style={{ fontSize: '0.85rem', fontWeight: '700', color: 'var(--primary)' }}>
                                      ✨ Programa Atual Ativo
                                    </div>
                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                      Objetivo: {lastEval ? (lastEval.formData?.objetivo || lastEval.objetivo || '—') : '—'}
                                      {lastEval?._approvedAt ? ` · Aprovado em ${fmtDate(lastEval._approvedAt)}` : ''}
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => {
                                      const nome = `Programa Atual - ${user?.name || 'Aluno'}`;
                                      openHtmlAsPdf(treinoAtual.vipHtml, nome);
                                    }}
                                    style={{
                                      padding: '7px 14px', fontSize: '0.78rem', fontWeight: '700',
                                      backgroundColor: 'var(--primary)', color: '#fff',
                                      border: 'none', borderRadius: 'var(--radius-sm)',
                                      cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px'
                                    }}
                                  >
                                    <Download size={13} /> Salvar como PDF
                                  </button>
                                </div>
                              )}

                              {/* Avaliações aprovadas anteriores (só as que não são o atual) */}
                              {myEvals.slice(0, -1).reverse().map((ev, i) => (
                                <div key={ev.id} style={{
                                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                  flexWrap: 'wrap', gap: '10px',
                                  padding: '10px 14px',
                                  borderRadius: 'var(--radius-sm)',
                                  border: '1px solid var(--border-color)',
                                  backgroundColor: 'var(--bg-tertiary)'
                                }}>
                                  <div>
                                    <div style={{ fontSize: '0.82rem', fontWeight: '600' }}>
                                      Programa #{myEvals.length - 1 - i} — {ev.formData?.objetivo || ev.objetivo || 'Hipertrofia'}
                                    </div>
                                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                                      Aprovado em {fmtDate(ev._approvedAt || ev.date)} · Peso: {ev.formData?.peso || ev.peso || '?'}kg
                                    </div>
                                  </div>
                                  {(ev.vipHtml || ev.formData?.vipHtml) ? (
                                    <button
                                      onClick={() => {
                                        const vHtml = ev.vipHtml || ev.formData?.vipHtml;
                                        const nome = `Programa ${myEvals.length - 1 - i} - ${user?.name || 'Aluno'}`;
                                        openHtmlAsPdf(vHtml, nome);
                                      }}
                                      style={{
                                        padding: '6px 12px', fontSize: '0.75rem', fontWeight: '700',
                                        backgroundColor: 'transparent', color: 'var(--primary)',
                                        border: '1px solid rgba(139,92,246,0.4)',
                                        borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                        display: 'flex', alignItems: 'center', gap: '5px'
                                      }}
                                    >
                                      <Download size={12} /> Salvar como PDF
                                    </button>
                                  ) : (
                                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Treino Free (sem HTML)</span>
                                  )}
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      {/* ── SEÇÃO 4: METAS MENSAIS INTELIGENTES E AUDITORIA DE PROGRESSO ─────────── */}
                      {(() => {
                        const allMyEvals = [...(approvedEvaluations || []), ...(pendingEvaluations || [])]
                          .filter(ev => ev.userId === user?.id)
                          .sort((a, b) => new Date(a._approvedAt || a.date || 0) - new Date(b._approvedAt || b.date || 0));
                        const myEvals = allMyEvals.filter(ev => !ev.formData?.workoutCompleted);
                        const lastEval = myEvals[myEvals.length - 1];
                        
                        const uniqueSplits = [...new Set(exercises.map(ex => ex.split || 'A'))];
                        const weeklyFreq = uniqueSplits.length > 0 ? uniqueSplits.length : 3;
                        const startDateStr = lastEval?._approvedAt || lastEval?.created_at || user?.data_cadastro || new Date().toISOString();
                        
                        const getTrainingDays = (freq) => {
                          switch (freq) {
                            case 1: return [1];
                            case 2: return [2, 4];
                            case 3: return [1, 3, 5];
                            case 4: return [1, 2, 4, 5];
                            case 5: return [1, 2, 3, 4, 5];
                            case 6: return [1, 2, 3, 4, 5, 6];
                            case 7: return [0, 1, 2, 3, 4, 5, 6];
                            default: return [1, 3, 5];
                          }
                        };
                        
                        const now = new Date();
                        const currentYear = now.getFullYear();
                        const currentMonth = now.getMonth();
                        
                        const start = new Date(startDateStr);
                        const startYear = start.getFullYear();
                        const startMonth = start.getMonth();
                        
                        let goal = 0;
                        if (currentYear > startYear || (currentYear === startYear && currentMonth >= startMonth)) {
                          let calcStartDay = 1;
                          if (currentYear === startYear && currentMonth === startMonth) {
                            calcStartDay = start.getDate() + 1; 
                          }
                          const endDay = new Date(currentYear, currentMonth + 1, 0).getDate();
                          const tDays = getTrainingDays(weeklyFreq);
                          
                          for (let d = calcStartDay; d <= endDay; d++) {
                            const dDate = new Date(currentYear, currentMonth, d);
                            if (tDays.includes(dDate.getDay())) {
                              goal++;
                            }
                          }
                        }
                        
                        const goalReached = finishedSplits.length;
                        const goalPercentage = goal > 0 ? Math.min(100, Math.round((goalReached / goal) * 100)) : (goalReached > 0 ? 100 : 0);

                        return (
                          <div style={{
                            marginTop: '20px',
                            padding: '20px',
                            borderRadius: 'var(--radius-md)',
                            backgroundColor: 'var(--bg-secondary)',
                            border: '1px solid var(--border-color)'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                              <Award size={16} style={{ color: '#eab308' }} />
                              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', margin: 0 }}>Metas e Frequência Mensal</h4>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '20px' }}>
                              <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Meta de Treinos do Mês</span>
                                <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--primary)' }}>{goal} Treinos</div>
                                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{`Média ideal de ${weeklyFreq} por semana`}</span>
                              </div>
                              
                              <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Frequência Registrada</span>
                                <div style={{ fontSize: '1.6rem', fontWeight: '800', color: 'var(--status-success)' }}>
                                  {goalReached} treino{goalReached !== 1 ? 's' : ''}
                                </div>
                                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Ciclo atual atualizado em tempo real</span>
                              </div>

                              <div style={{ padding: '14px', borderRadius: '8px', backgroundColor: 'var(--bg-tertiary)', border: '1px solid var(--border-color)', textAlign: 'center' }}>
                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Aproveitamento de Série</span>
                                <div style={{ fontSize: '1.6rem', fontWeight: '800', color: '#eab308' }}>
                                  {goalPercentage}%
                                </div>
                                <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Percentual de meta {goalPercentage}% atingida</span>
                              </div>
                            </div>

                            {/* Tabela de Progresso de Peso e Repetições Reais (Exercícios Concluídos) */}
                            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
                              <h5 style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '10px', color: 'var(--text-primary)' }}>📈 Histórico de Cargas & Esforço Registrado</h5>
                              {exercises.filter(ex => ex.status === 'concluido' || ex.realLoad || ex.realSets).length === 0 ? (
                                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center', padding: '12px' }}>Nenhum histórico de exercício registrado ainda.</p>
                              ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                  {exercises.filter(ex => ex.status === 'concluido' || ex.realLoad || ex.realSets).map(ex => (
                                    <div key={ex.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.8rem' }}>
                                      <div>
                                        <strong style={{ color: 'var(--text-primary)' }}>{ex.name}</strong>
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>Categoria: {ex.category} · Split {ex.split}</span>
                                      </div>
                                      <div style={{ textAlign: 'right' }}>
                                        <span style={{ fontWeight: '700', color: 'var(--primary)' }}>{ex.realLoad}</span>
                                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', display: 'block' }}>{ex.realSets} séries executadas</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* BOTOES DE MEDALHA (MENSAL) */}
                            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexDirection: 'column' }}>
                              <button 
                                onClick={() => handleOpenMedal(goalPercentage, true)} 
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: 'var(--primary-color)', color: '#fff', padding: '15px', borderRadius: '12px', border: 'none', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.3)' }}
                              >
                                <Award size={20} /> Finalizar Mês e Ver Desempenho
                              </button>
                              <div style={{ display: 'flex', gap: '5px' }}>
                                <button onClick={() => handleOpenMedal(50, true)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Mês 50%</button>
                                <button onClick={() => handleOpenMedal(75, true)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Mês 75%</button>
                                <button onClick={() => handleOpenMedal(90, true)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Mês 90%</button>
                                <button onClick={() => handleOpenMedal(100, true)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Mês 100%</button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                      
                      </div>
                      {/* ── SEÇÃO 3: HISTÓRICO DE TREINOS CONCLUÍDOS ─────────── */}
                      {workoutHistory.length > 0 && (
                        <div style={{
                          marginTop: '32px',
                          padding: '24px',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
                            <Dumbbell size={18} style={{ color: 'var(--status-success)' }} />
                            <h4 style={{ fontSize: '1.05rem', fontWeight: '700', margin: 0, color: 'var(--status-success)' }}>Histórico de Treinos Concluídos</h4>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {workoutHistory.map((ev, i) => (
                              <div key={ev.id} style={{
                                padding: '12px 16px',
                                borderRadius: 'var(--radius-sm)',
                                backgroundColor: 'var(--bg-tertiary)',
                                border: '1px solid var(--border-color)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between'
                              }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                  <div style={{
                                    width: '36px', height: '36px', borderRadius: '50%',
                                    backgroundColor: 'rgba(34, 197, 94, 0.15)',
                                    color: 'var(--status-success)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontWeight: 'bold', fontSize: '0.9rem'
                                  }}>
                                    {ev.formData?.split || '?'}
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: '600', fontSize: '0.9rem' }}>Treino Concluído</div>
                                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                      {ev.formData?.observations || `Split ${ev.formData?.split}`}
                                    </div>
                                  </div>
                                </div>
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                                  {fmtDate(ev._approvedAt || ev.date)}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* BOTOES DE MEDALHA (SEMANAL) MOVIDOS PARA FICAREM SEMPRE VISÍVEIS */}
                      <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexDirection: 'column' }}>
                        <button 
                          onClick={() => {
                            const uniqueSplits = [...new Set(exercises.map(ex => ex.split || 'A'))];
                            const weeklyFreq = uniqueSplits.length > 0 ? uniqueSplits.length : 3;
                            const weeklyPercentage = Math.round((finishedSplits.length / weeklyFreq) * 100);
                            handleOpenMedal(weeklyPercentage, false);
                          }} 
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: 'var(--status-success)', color: '#fff', padding: '15px', borderRadius: '12px', border: 'none', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer', boxShadow: '0 4px 15px rgba(0,0,0,0.3)' }}
                        >
                          <Award size={20} /> Finalizar Semana e Ver Desempenho
                        </button>
                        <div style={{ display: 'flex', gap: '5px' }}>
                          <button onClick={() => handleOpenMedal(50, false)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Semana 50%</button>
                          <button onClick={() => handleOpenMedal(75, false)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Semana 75%</button>
                          <button onClick={() => handleOpenMedal(90, false)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Semana 90%</button>
                          <button onClick={() => handleOpenMedal(100, false)} style={{ flex: 1, padding: '5px', fontSize: '10px', background: '#333', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Semana 100%</button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              );
            })()}

            {/* 4. ABA FINANCEIRO */}
            {activeTab === 'financeiro' && (
              <div style={{ width: '100%', textAlign: 'left' }} className="animate-fade-in">
                <div style={{
                  padding: '24px',
                  borderRadius: 'var(--radius-md)',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px'
                }}>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    💳 Detalhes da Assinatura
                  </h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div style={{ padding: '16px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Data de Cadastro</span>
                      <strong style={{ fontSize: '1.1rem', color: 'var(--text-primary)' }}>{new Date(dataCadastro).toLocaleDateString('pt-BR')}</strong>
                    </div>
                    <div style={{ padding: '16px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Plano Ativo</span>
                      <strong style={{ fontSize: '1.1rem', color: isVip ? '#eab308' : 'var(--text-primary)' }}>
                        {isVip ? '👑 Plano VIP' : 'Plano Simples'}
                      </strong>
                    </div>
                    {isVip && (
                      <div style={{ padding: '16px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '8px', border: '1px solid #eab308' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '4px' }}>Ciclo VIP</span>
                        <strong style={{ fontSize: '1.1rem', color: '#eab308' }}>Restam {vipDaysLeft} dias</strong>
                      </div>
                    )}
                  </div>
                  
                  <div style={{ marginTop: '16px' }}>
                    <h5 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '8px' }}>Histórico de Faturas</h5>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ display: 'flex', justifycontent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                        <span>Mensalidade Junho/2026</span>
                        <span style={{ color: 'var(--status-success)', fontWeight: 'bold' }}>PAGO (R$ {isVip ? '149,90' : '79,90'})</span>
                      </div>
                      <div style={{ display: 'flex', justifycontent: 'space-between', padding: '10px 14px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.85rem' }}>
                        <span>Mensalidade Maio/2026</span>
                        <span style={{ color: 'var(--status-success)', fontWeight: 'bold' }}>PAGO (R$ 79,90)</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 5. ABA CONTADOR / TEMPORIZADOR DE DESCANSO E TREINO */}
            {activeTab === 'contador' && (() => {
              const progressPct = counterMode === 'descanso' && counterPresetSec > 0
                ? Math.min(100, Math.max(0, Math.round((counterSeconds / counterPresetSec) * 100)))
                : 100;
              const quickPresets = [
                { label: '30s', sec: 30 },
                { label: '45s', sec: 45 },
                { label: '60s', sec: 60 },
                { label: '90s', sec: 90 },
                { label: '2 min', sec: 120 },
                { label: '3 min', sec: 180 }
              ];

              return (
                <div style={{ width: '100%', maxWidth: '540px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }} className="animate-fade-in">
                  {/* Seletor de Modo */}
                  <div style={{ display: 'flex', gap: '8px', background: 'var(--bg-secondary)', padding: '5px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <button
                      type="button"
                      onClick={() => handleSwitchCounterMode('descanso')}
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        backgroundColor: counterMode === 'descanso' ? 'var(--primary)' : 'transparent',
                        color: counterMode === 'descanso' ? '#ffffff' : 'var(--text-secondary)',
                        transition: 'all 0.2s'
                      }}
                    >
                      ⏳ Descanso (Regressivo)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSwitchCounterMode('cronometro')}
                      style={{
                        flex: 1,
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: 'none',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '0.85rem',
                        backgroundColor: counterMode === 'cronometro' ? 'var(--primary)' : 'transparent',
                        color: counterMode === 'cronometro' ? '#ffffff' : 'var(--text-secondary)',
                        transition: 'all 0.2s'
                      }}
                    >
                      ⏱️ Cronômetro Livre
                    </button>
                  </div>

                  {/* Display Principal do Temporizador */}
                  <div style={{
                    padding: '28px 20px',
                    borderRadius: '18px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: `1px solid ${counterRunning ? 'var(--primary)' : 'var(--border-color)'}`,
                    textAlign: 'center',
                    boxShadow: counterRunning ? '0 0 24px rgba(139, 92, 246, 0.22)' : 'var(--shadow-sm)'
                  }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase', color: counterRunning ? 'var(--primary)' : 'var(--text-secondary)' }}>
                      {counterMode === 'descanso'
                        ? (counterSeconds === 0 ? 'Descanso Concluído!' : counterRunning ? 'Descanso em Andamento' : 'Pronto para Iniciar')
                        : (counterRunning ? 'Cronômetro em Andamento' : 'Cronômetro Pausado')}
                    </span>

                    <div style={{
                      fontSize: 'clamp(3.2rem, 12vw, 4.6rem)',
                      fontWeight: '800',
                      fontVariantNumeric: 'tabular-nums',
                      letterSpacing: '2px',
                      margin: '10px 0 14px 0',
                      color: counterMode === 'descanso' && counterSeconds <= 5 && counterSeconds > 0 ? '#f59e0b' : 'var(--text-primary)'
                    }}>
                      {formatTimerMMSS(counterSeconds)}
                    </div>

                    {counterMode === 'descanso' && (
                      <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--bg-tertiary)', borderRadius: '99px', overflow: 'hidden', marginBottom: '20px' }}>
                        <div style={{
                          width: `${progressPct}%`,
                          height: '100%',
                          background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
                          transition: 'width 0.35s ease'
                        }} />
                      </div>
                    )}

                    {/* Botões Principais: Iniciar/Pausar e Zerar */}
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={handleToggleCounterRun}
                        className="btn-primary"
                        style={{
                          flex: '1 1 160px',
                          padding: '12px 20px',
                          borderRadius: '12px',
                          border: 'none',
                          fontWeight: '800',
                          fontSize: '0.95rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '8px',
                          backgroundColor: counterRunning ? '#f59e0b' : 'var(--primary)',
                          color: '#ffffff'
                        }}
                      >
                        {counterRunning ? <><Pause size={18} /> Pausar</> : <><Play size={18} /> Iniciar</>}
                      </button>

                      <button
                        type="button"
                        onClick={handleResetCounter}
                        style={{
                          flex: '0 1 130px',
                          padding: '12px 18px',
                          borderRadius: '12px',
                          border: '1px solid var(--border-color)',
                          backgroundColor: 'var(--bg-tertiary)',
                          color: 'var(--text-primary)',
                          fontWeight: '700',
                          fontSize: '0.9rem',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                      >
                        <RefreshCw size={16} /> Zerar
                      </button>
                    </div>

                    {/* Ajuste rápido -10s / +10s no modo descanso */}
                    {counterMode === 'descanso' && (
                      <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '14px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.max(5, counterSeconds - 10);
                            setCounterSeconds(next);
                            if (!counterRunning) setCounterPresetSec(next);
                          }}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-tertiary)',
                            color: 'var(--text-secondary)',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                          }}
                        >
                          -10s
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = Math.min(600, counterSeconds + 10);
                            setCounterSeconds(next);
                            if (!counterRunning) setCounterPresetSec(next);
                          }}
                          style={{
                            padding: '6px 14px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-tertiary)',
                            color: 'var(--text-secondary)',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                          }}
                        >
                          +10s
                        </button>
                        <button
                          type="button"
                          onClick={() => setCounterVoiceAlert(v => !v)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: `1px solid ${counterVoiceAlert ? 'var(--primary)' : 'var(--border-color)'}`,
                            backgroundColor: counterVoiceAlert ? 'rgba(139, 92, 246, 0.14)' : 'var(--bg-tertiary)',
                            color: counterVoiceAlert ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px'
                          }}
                          title="Ativar ou desativar aviso por voz do Assistente ao finalizar descanso"
                        >
                          {counterVoiceAlert ? <Volume2 size={14} /> : <VolumeX size={14} />}
                          <span>Voz {counterVoiceAlert ? 'ON' : 'OFF'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowVoiceSettingsModal(true)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--border-color)',
                            backgroundColor: 'var(--bg-tertiary)',
                            color: 'var(--text-primary)',
                            fontWeight: '700',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                          }}
                          title="Escolher voz, velocidade e tom da assistente"
                        >
                          🎙️ Configurar Voz
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Tempos Rápidos (Presets) */}
                  <div style={{ padding: '16px', borderRadius: '14px', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                    <span style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase' }}>
                      Tempos Rápidos de Descanso
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                      {quickPresets.map((p) => {
                        const isSelected = counterMode === 'descanso' && counterPresetSec === p.sec;
                        return (
                          <button
                            key={p.sec}
                            type="button"
                            onClick={() => handleSelectCounterPreset(p.sec)}
                            style={{
                              padding: '10px 8px',
                              borderRadius: '10px',
                              border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border-color)'}`,
                              backgroundColor: isSelected ? 'rgba(139, 92, 246, 0.18)' : 'var(--bg-tertiary)',
                              color: isSelected ? 'var(--primary)' : 'var(--text-primary)',
                              fontWeight: '700',
                              fontSize: '0.88rem',
                              cursor: 'pointer'
                            }}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Contador Rápido de Séries */}
                  <div style={{
                    padding: '16px',
                    borderRadius: '14px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap'
                  }}>
                    <div>
                      <span style={{ display: 'block', fontSize: '0.78rem', fontWeight: '700', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                        Séries Concluídas Agora
                      </span>
                      <strong style={{ fontSize: '1.35rem', color: 'var(--text-primary)' }}>
                        {counterSetsDone} {counterSetsDone === 1 ? 'série' : 'séries'}
                      </strong>
                    </div>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setCounterSetsDone(s => Math.max(0, s - 1))}
                        style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-tertiary)', color: 'var(--text-primary)', fontWeight: '800', cursor: 'pointer' }}
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => setCounterSetsDone(s => s + 1)}
                        style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', backgroundColor: 'var(--status-success)', color: '#ffffff', fontWeight: '800', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <Plus size={15} /> Série
                      </button>
                      <button
                        type="button"
                        onClick={() => setCounterSetsDone(0)}
                        style={{ padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', backgroundColor: 'transparent', color: 'var(--text-secondary)', fontWeight: '600', fontSize: '0.8rem', cursor: 'pointer' }}
                      >
                        Zerar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 6. ABA FAQ / AJUDA INTERNA */}
            {activeTab === 'faq' && (
              <FaqSection role="aluno" />
            )}

            {/* Outras Abas */}
            {activeTab !== 'treinos' && activeTab !== 'medidas' && activeTab !== 'evolucao' && activeTab !== 'financeiro' && activeTab !== 'contador' && activeTab !== 'faq' && (
              <div style={styles.emptyState}>
                <div style={styles.pulseRing}>
                  <IconComponent size={40} style={{ color: 'var(--primary)' }} />
                </div>
                <h3 style={styles.emptyTitle}>Nenhum dado cadastrado</h3>
                <p style={styles.emptyDesc}>
                  A área de <strong>{currentTabInfo.label}</strong> está pronta. {currentTabInfo.desc}
                </p>
                {activeTab === 'checkin' && (
                  <div style={styles.qrMock}>
                    <QrCode size={150} style={{ opacity: 0.8 }} />
                    <span style={styles.qrLabel}>Aproxime da catraca</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal de Vídeo com Prioridade do Professor e Suporte a Influenciador do Aluno */}
      {activeVideoEx && (() => {
        const officialVideo = activeVideoEx.video_oficial_url || getDefaultOfficialVideo(activeVideoEx.name);
        const customVideo = activeVideoEx.video_personalizado_url;
        const currentPlayingUrl = videoSourceTab === 'professor' 
          ? (officialVideo || customVideo) 
          : (customVideo || officialVideo);
        const isDirectVideo = isDirectMediaVideo(currentPlayingUrl);
        const embedUrl = currentPlayingUrl && !isDirectVideo ? formatVideoEmbedUrl(currentPlayingUrl, activeVideoEx.name) : '';
        const externalUrl = getExternalWatchUrl(currentPlayingUrl, activeVideoEx.name);
        const youtubeSearchUrl = getExternalWatchUrl('', activeVideoEx.name);
        const canShowEmbed = Boolean(currentPlayingUrl) && (isDirectVideo || (canEmbedVideoUrl(embedUrl) && videoEmbedStatus !== 'fallback'));

        return (
          <div style={styles.modalOverlay}>
            <div style={styles.modalCard} className="glass animate-fade-in">
              <div style={styles.modalHeader}>
                <h3 style={styles.modalTitle}>Execução do Exercício</h3>
                <button onClick={() => setActiveVideoEx(null)} style={styles.closeModalBtn}>
                  <X size={18} />
                </button>
              </div>
              
              <p style={{ ...styles.exName, margin: '6px 0 14px 0', fontSize: '1.1rem' }}>{activeVideoEx.name}</p>

              {/* ABAS DE SELEÇÃO: VÍDEO DO PROFESSOR (PRIORITÁRIO) vs MEU VÍDEO DO YOUTUBE */}
              <div style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '14px',
                background: 'var(--bg-secondary)',
                padding: '4px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)'
              }}>
                <button
                  type="button"
                  onClick={() => setVideoSourceTab('professor')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: videoSourceTab === 'professor' ? '800' : '600',
                    backgroundColor: videoSourceTab === 'professor' ? 'var(--primary)' : 'transparent',
                    color: videoSourceTab === 'professor' ? '#ffffff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.2s'
                  }}
                >
                  <GraduationCap size={15} />
                  <span>Vídeo do Professor</span>
                  <span style={{ 
                    fontSize: '0.65rem', 
                    padding: '1px 6px', 
                    borderRadius: '10px', 
                    background: videoSourceTab === 'professor' ? 'rgba(255,255,255,0.25)' : 'rgba(139,92,246,0.15)',
                    color: videoSourceTab === 'professor' ? '#fff' : 'var(--primary)',
                    fontWeight: '800'
                  }}>
                    Prioritário
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setVideoSourceTab('aluno')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: 'none',
                    fontSize: '0.8rem',
                    fontWeight: videoSourceTab === 'aluno' ? '800' : '600',
                    backgroundColor: videoSourceTab === 'aluno' ? 'var(--primary)' : 'transparent',
                    color: videoSourceTab === 'aluno' ? '#ffffff' : 'var(--text-secondary)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.2s'
                  }}
                >
                  <Star size={14} style={{ color: customVideo ? '#eab308' : 'inherit' }} />
                  <span>Meu Vídeo (YouTube)</span>
                  {customVideo && (
                    <span style={{ 
                      fontSize: '0.65rem', 
                      padding: '1px 6px', 
                      borderRadius: '10px', 
                      background: 'rgba(52, 211, 153, 0.2)', 
                      color: 'var(--status-success)', 
                      fontWeight: '800' 
                    }}>
                      Salvo
                    </span>
                  )}
                </button>
              </div>

              {/* INDICADOR VISUAL DA FONTE DO VÍDEO ATUALMENTE EM EXIBIÇÃO */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ 
                  fontSize: '0.75rem', 
                  fontWeight: '700', 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: '5px',
                  color: videoSourceTab === 'professor' ? 'var(--primary)' : 'var(--status-success)' 
                }}>
                  {videoSourceTab === 'professor' ? (
                    <>
                      <GraduationCap size={14} /> Recomendado pelo seu Professor/Treinador
                    </>
                  ) : (
                    <>
                      <Star size={14} /> Seu Vídeo Personalizado do YouTube
                    </>
                  )}
                </span>
              </div>

              {/* PLAYER DE VÍDEO INTELIGENTE COM FALLBACK CLARO */}
              <div style={styles.videoWrapper}>
                {currentPlayingUrl ? (
                  isDirectVideo ? (
                    <video
                      src={currentPlayingUrl}
                      controls
                      autoPlay
                      playsInline
                      onError={() => setVideoEmbedStatus('fallback')}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'contain',
                        backgroundColor: '#000'
                      }}
                    />
                  ) : canShowEmbed ? (
                    <iframe
                      src={embedUrl}
                      title={`Instruções de execução - ${activeVideoEx.name}`}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      referrerPolicy="strict-origin-when-cross-origin"
                      allowFullScreen
                      style={styles.iframe}
                    />
                  ) : (
                    <div style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '20px',
                      textAlign: 'center',
                      background: 'linear-gradient(135deg, #111827 0%, #1e1b4b 100%)',
                      color: '#f8fafc',
                      gap: '10px'
                    }}>
                      <Tv size={32} color="#a78bfa" />
                      <p style={{ margin: 0, fontWeight: '700', fontSize: '0.95rem' }}>
                        Este vídeo não pôde ser incorporado aqui
                      </p>
                      <p style={{ margin: 0, fontSize: '0.78rem', color: '#cbd5e1', maxWidth: '320px' }}>
                        O site de origem bloqueou a exibição embutida ou o link está indisponível. Abra diretamente em uma nova aba:
                      </p>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '4px' }}>
                        <a
                          href={externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '9px 16px',
                            borderRadius: '8px',
                            backgroundColor: '#8b5cf6',
                            color: '#ffffff',
                            fontWeight: '700',
                            fontSize: '0.82rem',
                            textDecoration: 'none'
                          }}
                        >
                          <ExternalLink size={14} /> Abrir vídeo em nova aba
                        </a>
                        <a
                          href={youtubeSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '9px 14px',
                            borderRadius: '8px',
                            border: '1px solid rgba(255,255,255,0.25)',
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            color: '#f8fafc',
                            fontWeight: '600',
                            fontSize: '0.8rem',
                            textDecoration: 'none'
                          }}
                        >
                          Buscar no YouTube
                        </a>
                      </div>
                    </div>
                  )
                ) : (
                  <div style={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    width: '100%', 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    padding: '20px', 
                    textAlign: 'center', 
                    color: 'var(--text-secondary)' 
                  }}>
                    {videoSourceTab === 'aluno' ? (
                      <>
                        <Star size={32} style={{ opacity: 0.35, color: '#eab308', marginBottom: '8px' }} />
                        <p style={{ margin: '0 0 6px 0', fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.9rem' }}>Nenhum vídeo personalizado salvo</p>
                        <p style={{ margin: 0, fontSize: '0.78rem' }}>Cole o link do seu influenciador do YouTube no campo abaixo para salvar!</p>
                      </>
                    ) : (
                      <>
                        <Tv size={32} style={{ opacity: 0.35, color: 'var(--primary)', marginBottom: '8px' }} />
                        <p style={{ margin: '0 0 6px 0', fontWeight: '700', color: 'var(--text-primary)', fontSize: '0.9rem' }}>Nenhum vídeo do professor cadastrado</p>
                        <p style={{ margin: 0, fontSize: '0.78rem' }}>O professor ainda não definiu um vídeo técnico para este exercício.</p>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Ação de Fallback Externo sempre visível (caso bloqueio de rede/navegador) */}
              {currentPlayingUrl && !isDirectVideo && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginTop: '-10px',
                  marginBottom: '14px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.78rem'
                }}>
                  <span style={{ color: 'var(--text-secondary)' }}>
                    Não carregou ou prefere tela cheia?
                  </span>
                  <a
                    href={externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      color: 'var(--primary)',
                      fontWeight: '700',
                      textDecoration: 'none'
                    }}
                  >
                    <ExternalLink size={13} /> Abrir vídeo em nova aba
                  </a>
                </div>
              )}

              {/* SEÇÃO DO ALUNO: PERSONALIZAR OU GRAVAR SEU VÍDEO */}
              <div style={styles.dualLinkBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <span style={styles.dualLinkLabel}>⭐ Gravação Própria ou Canal Favorito:</span>
                  {customVideo && (
                    <button
                      type="button"
                      onClick={removeCustomVideoUrl}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--status-danger)',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontWeight: '600'
                      }}
                    >
                      <Trash2 size={12} /> Remover meu vídeo
                    </button>
                  )}
                </div>

                {/* BOTÕES RÁPIDOS DE CÂMERA E GALERIA */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(139, 92, 246, 0.15)',
                    border: '1px solid var(--primary)',
                    color: 'var(--primary)',
                    fontSize: '0.8rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    textAlign: 'center'
                  }}>
                    <Camera size={15} />
                    <span>Gravar na Câmera</span>
                    <input 
                      type="file" 
                      accept="video/*" 
                      capture="environment" 
                      style={{ display: 'none' }}
                      onChange={(e) => handleDirectStudentVideoUpload(activeVideoEx, e.target.files?.[0])}
                    />
                  </label>

                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                    fontSize: '0.8rem',
                    fontWeight: '600',
                    cursor: 'pointer',
                    textAlign: 'center'
                  }}>
                    <Upload size={15} />
                    <span>Pegar da Galeria</span>
                    <input 
                      type="file" 
                      accept="video/*" 
                      style={{ display: 'none' }}
                      onChange={(e) => handleDirectStudentVideoUpload(activeVideoEx, e.target.files?.[0])}
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>ou cole link do YouTube</span>
                  <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color)' }} />
                </div>

                <form onSubmit={saveCustomVideoUrl} style={styles.dualForm}>
                  <input
                    type="url"
                    placeholder="Ex: https://www.youtube.com/watch?v=..."
                    value={tempCustomUrl}
                    onChange={(e) => setTempCustomUrl(e.target.value)}
                    style={styles.dualInput}
                  />
                  <button type="submit" style={styles.dualSaveBtn} className="btn-primary">
                    Salvar Link
                  </button>
                </form>

                <div style={{ marginTop: '10px', padding: '8px 10px', backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                  <p style={{ margin: '0 0 3px 0' }}>
                    💡 <strong>Dica:</strong> O vídeo do seu professor sempre permanece como recomendação técnica principal. Você pode alternar quando quiser usando as abas acima.
                  </p>
                  <p style={{ margin: 0 }}>
                    📱 Vídeos gravados na câmera ficam armazenados na memória deste celular (100% gratuito e sem custos de nuvem).
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal de Reportar Bug */}
      {reportModalEx && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '480px' }} className="glass animate-fade-in">
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>🚨 Reportar Erro / Ajuste Técnico</h3>
              <button onClick={() => setReportModalEx(null)} style={styles.closeModalBtn}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '16px' }}>
              Relate incoerências de grupo muscular, carga ou postura. O report será salvo no sistema para auditoria do administrador.
            </p>
            <textarea
              style={{ ...styles.dualInput, width: '100%', minHeight: '120px', resize: 'vertical', fontFamily: 'monospace', fontSize: '0.8rem', padding: '12px' }}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '16px' }}>
              <button onClick={() => {
                navigator.clipboard.writeText(reportText);
                alert('Conteúdo copiado!');
              }} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
                📋 Copiar
              </button>
              <button onClick={async () => {
                await reportBug({
                  exerciseId: reportModalEx.id,
                  exerciseName: reportModalEx.name,
                  split: activeSplit,
                  details: reportText
                });
                alert('Bug reportado com sucesso no sistema!');
                setReportModalEx(null);
              }} className="btn btn-primary" style={{ fontSize: '0.8rem' }}>
                Enviar Report
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Repetições */}
      {confirmModalEx && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '440px' }} className="glass animate-fade-in">
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>🎯 Validação de Repetições</h3>
              <button onClick={() => setConfirmModalEx(null)} style={styles.closeModalBtn}>
                <X size={18} />
              </button>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', margin: '8px 0 16px 0', fontWeight: '500' }}>
              Você conseguiu realizar todas as séries e repetições prescritas para este exercício com qualidade técnica?
            </p>

            <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
              <button
                onClick={() => setConfirmReached100(true)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid ' + (confirmReached100 === true ? 'var(--status-success)' : 'var(--border-color)'),
                  backgroundColor: confirmReached100 === true ? 'rgba(16,185,129,0.1)' : 'transparent',
                  color: confirmReached100 === true ? 'var(--status-success)' : 'var(--text-primary)',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                ✓ Sim, atingi 100%
              </button>
              <button
                onClick={() => setConfirmReached100(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid ' + (confirmReached100 === false ? 'var(--status-danger)' : 'var(--border-color)'),
                  backgroundColor: confirmReached100 === false ? 'rgba(239,68,68,0.1)' : 'transparent',
                  color: confirmReached100 === false ? 'var(--status-danger)' : 'var(--text-primary)',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                ⚠️ Não, foi sub-máximo
              </button>
            </div>

            <div style={{ marginBottom: '14px' }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px', fontWeight: '700' }}>
                Percepção de Esforço neste Exercício:
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {Object.values(FEEDBACK_LEVEL_META).map((meta) => {
                  const selected = confirmFeedbackNivel === meta.key;
                  return (
                    <button
                      key={meta.key}
                      type="button"
                      onClick={() => setConfirmFeedbackNivel(meta.key)}
                      style={{
                        padding: '9px 8px',
                        borderRadius: 'var(--radius-sm)',
                        border: `1px solid ${selected ? meta.color : 'var(--border-color)'}`,
                        backgroundColor: selected ? meta.bg : 'transparent',
                        color: selected ? meta.color : 'var(--text-primary)',
                        fontWeight: '700',
                        fontSize: '0.82rem',
                        cursor: 'pointer'
                      }}
                    >
                      {meta.emoji} {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>
                Relato de Dificuldade / Observações (Opcional):
              </label>
              <input
                type="text"
                placeholder="Ex: Falhei na última série na rep 8"
                value={confirmObs}
                onChange={(e) => setConfirmObs(e.target.value)}
                style={{ ...styles.dualInput, width: '100%' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button onClick={() => setConfirmModalEx(null)} className="btn btn-secondary" style={{ fontSize: '0.8rem' }}>
                Cancelar
              </button>
              <button
                onClick={() => {
                  if (confirmReached100 === null) {
                    alert('Por favor, selecione uma das opções de desempenho.');
                    return;
                  }
                  const nowIso = new Date().toISOString();
                  // Salva os dados estendidos de execução e feedback no exercício
                  const updated = exercises.map(ex => 
                    ex.id === confirmModalEx.id ? { 
                      ...ex, 
                      status: 'concluido', 
                      completedAt: nowIso,
                      realSets: confirmModalEx.currentSetsVal, 
                      realLoad: confirmModalEx.currentLoadVal,
                      metaAtingida100: confirmReached100,
                      feedbackNivel: confirmFeedbackNivel || 'ok',
                      feedbackAt: nowIso,
                      feedbackDificuldade: confirmObs.trim()
                    } : ex
                  );
                  setExercises(updated);
                  updateStudentExercises(updated, finishedSplits);
                  setConfirmModalEx(null);
                  playBeep(900, 0.1);
                  // Verifica se acabou de cruzar a metade do treino ou usa feedback contextual
                  const splitAfter = updated.filter(e => !isEmptyPlaceholderExercise(e) && (e.split || 'A') === activeSplit);
                  const doneAfter = splitAfter.filter(e => e.status !== 'pendente').length;
                  const halfPoint = Math.ceil(splitAfter.length / 2);
                  let phraseCtx = 'incentivo_geral';
                  if (confirmFeedbackNivel === 'dificil') {
                    phraseCtx = 'feedback_dificil';
                  } else if (confirmFeedbackNivel === 'facil') {
                    phraseCtx = 'feedback_facil';
                  } else if (splitAfter.length >= 4 && doneAfter === halfPoint) {
                    phraseCtx = 'metade_treino';
                  }
                  speakText(pickCoachPhrase(phraseCtx, { nome: user?.name, exercicio: confirmModalEx.name }), { priority: 'high' });
                }}
                className="btn btn-primary"
                style={{ fontSize: '0.8rem' }}
              >
                Confirmar e Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Configurações da Voz da Assistente */}
      {showVoiceSettingsModal && (
        <div style={styles.modalOverlay} className="animate-fade-in" onClick={() => setShowVoiceSettingsModal(false)}>
          <div style={{ ...styles.modalCard, maxWidth: '500px' }} className="glass" onClick={(e) => e.stopPropagation()}>
            <div style={styles.modalHeader}>
              <h3 style={styles.modalTitle}>🎙️ Configurações da Assistente de Voz</h3>
              <button onClick={() => setShowVoiceSettingsModal(false)} style={styles.closeModalBtn}>
                <X size={18} />
              </button>
            </div>
            <div style={{ marginTop: '12px' }}>
              <VoiceSettingsPanel userName={user?.name} />
            </div>
          </div>
        </div>
      )}

      {/* Modal de Rotina Guiada Completa (Aquecimento -> Treino -> Alongamento) */}
      <GuidedRoutineModal
        isOpen={showGuidedRoutine}
        onClose={() => setShowGuidedRoutine(false)}
        splitLabel={activeSplit}
        exercises={exercisesForActiveSplit}
        userName={user?.name}
        playBeep={playBeep}
        onSetExerciseFeedback={handleSetExerciseFeedback}
        onQuickCompleteExercise={handleQuickCompleteFromRoutine}
      />

      {/* MODAL DE APRESENTAÇÃO DO PROFESSOR (VISÃO DO ALUNO) */}
      {showProfessorModal && myProfessor && (
        <div style={styles.modalOverlay} className="animate-fade-in" onClick={() => setShowProfessorModal(false)}>
          <div style={{ ...styles.modalCard, maxWidth: '580px', maxHeight: '90vh', overflowY: 'auto' }} className="glass" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={20} color="var(--primary)" />
                <h3 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '1.15rem', fontWeight: '800' }}>
                  Conheça seu Treinador
                </h3>
              </div>
              <button onClick={() => setShowProfessorModal(false)} style={styles.closeModalBtn}>
                <X size={20} />
              </button>
            </div>

            {/* Topo do Modal com Foto, Nome e CREF */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '18px', backgroundColor: 'var(--bg-secondary)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
              <div style={styles.profModalAvatar}>
                {myProfessor.fotoPerfil ? (
                  <img src={myProfessor.fotoPerfil} alt={myProfessor.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <User size={36} color="var(--primary)" />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '1.2rem', color: 'var(--text-primary)', fontWeight: '800' }}>
                  {myProfessor.name}
                </h4>
                <span style={styles.profModalCrefBadge}>
                  <ShieldCheck size={13} /> {myProfessor.cref ? `CREF: ${myProfessor.cref}` : 'CREF Profissional'}
                </span>
                {myProfessor.especialidades && (
                  <p style={{ margin: '6px 0 0 0', fontSize: '0.8rem', color: 'var(--primary)', fontWeight: '600' }}>
                    {myProfessor.especialidades}
                  </p>
                )}
              </div>
            </div>

            {/* Biografia / Metodologia */}
            {myProfessor.bio && (
              <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '14px', borderRadius: '10px', marginBottom: '16px', border: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                  Sobre o Treinador:
                </span>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>
                  "{myProfessor.bio}"
                </p>
              </div>
            )}

            {/* Botões de Ação Direta: WhatsApp e Instagram */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
              {myProfessor.whatsapp && (
                <a
                  href={`https://wa.me/55${myProfessor.whatsapp.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.profModalWhatsBtn}
                >
                  <MessageCircle size={16} /> Falar no WhatsApp
                </a>
              )}
              {myProfessor.instagram && (
                <a
                  href={`https://instagram.com/${myProfessor.instagram.replace('@', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={styles.profModalInstaBtn}
                >
                  <InstagramIcon size={16} /> Ver Instagram
                </a>
              )}
            </div>

            {/* Vídeo 1: Apresentação do Professor (Suporte a TikTok e YouTube) */}
            {myProfessor.videoApresentacaoUrl ? (() => {
              const isDirect = myProfessor.videoApresentacaoUrl.startsWith('data:video') || myProfessor.videoApresentacaoUrl.startsWith('blob:') || myProfessor.videoApresentacaoUrl.endsWith('.mp4');
              const isTikTok = myProfessor.videoApresentacaoUrl.includes('tiktok.com');
              const embedUrl = formatVideoEmbedUrl(myProfessor.videoApresentacaoUrl);
              return (
                <div style={{ marginBottom: '16px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Video size={16} color="var(--primary)" /> Vídeo de Apresentação {isTikTok ? '(TikTok)' : ''}:
                  </span>
                  <div style={{ ...styles.profVideoPlayerBox, height: isTikTok ? '380px' : '240px' }}>
                    {isDirect ? (
                      <video src={myProfessor.videoApresentacaoUrl} controls playsInline style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <iframe 
                        src={embedUrl} 
                        title="Vídeo de Apresentação" 
                        frameBorder="0" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen 
                        style={{ width: '100%', height: '100%', border: 'none' }}
                      />
                    )}
                  </div>
                </div>
              );
            })() : null}

            {/* Vídeo 2: Vídeo de Incentivo / Foco (Suporte a TikTok e YouTube) */}
            {myProfessor.videoIncentivoUrl ? (() => {
              const isDirect = myProfessor.videoIncentivoUrl.startsWith('data:video') || myProfessor.videoIncentivoUrl.startsWith('blob:') || myProfessor.videoIncentivoUrl.endsWith('.mp4');
              const isTikTok = myProfessor.videoIncentivoUrl.includes('tiktok.com');
              const embedUrl = formatVideoEmbedUrl(myProfessor.videoIncentivoUrl);
              return (
                <div style={{ marginBottom: '16px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--primary)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Sparkles size={16} color="var(--primary)" /> Mensagem de Incentivo & Foco {isTikTok ? '(TikTok)' : ''}:
                  </span>
                  <div style={{ ...styles.profVideoPlayerBox, height: isTikTok ? '380px' : '240px' }}>
                    {isDirect ? (
                      <video src={myProfessor.videoIncentivoUrl} controls playsInline style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                    ) : (
                      <iframe 
                        src={embedUrl} 
                        title="Vídeo de Incentivo" 
                        frameBorder="0" 
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen 
                        style={{ width: '100%', height: '100%', border: 'none' }}
                      />
                    )}
                  </div>
                </div>
              );
            })() : null}

            {/* Caixa de Pagamento PIX com 1 Clique */}
            {myProfessor.chavePix && (
              <div style={styles.profModalPixBox}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 'bold', color: 'var(--status-success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CreditCard size={15} /> Pagamento Direto ao Treinador via PIX
                  </span>
                  {myProfessor.bancoPix && (
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{myProfessor.bancoPix}</span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input 
                    type="text" 
                    readOnly 
                    value={myProfessor.chavePix} 
                    style={{ ...styles.dualInput, flex: 1, backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}
                  />
                  <button 
                    type="button" 
                    onClick={() => handleCopyProfPix(myProfessor.chavePix)}
                    style={styles.profModalCopyBtn}
                  >
                    {copiedPixProfAluno ? <Check size={15} /> : <Copy size={15} />}
                    {copiedPixProfAluno ? 'Copiado!' : 'Copiar PIX'}
                  </button>
                </div>
                {myProfessor.titularPix && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
                    Favorecido: {myProfessor.titularPix}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Menu de Navegação Inferior */}
      <nav style={styles.bottomNav} className="glass">
        <div style={styles.scrollWrapper}>
          {TABS.map(tab => {
            const TabIcon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  ...styles.navItem,
                  ...(isActive ? styles.navItemActive : {})
                }}
                title={tab.label}
              >
                <TabIcon size={20} style={{ 
                  color: isActive ? 'var(--primary)' : 'var(--text-secondary)'
                }} />
                <span style={{
                  ...styles.navLabel,
                  ...(isActive ? styles.navLabelActive : {})
                }}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      
      {/* MODAL EXCLUSIVO DO MASTER PARA UPLOAD E CONFIGURAÇÃO DO VÍDEO TUTORIAL */}
      {showTutorialVideoModal && isMasterUser && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modalCard, maxWidth: '520px' }} className="glass animate-fade-in">
            <div style={styles.modalHeader}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Video size={20} color="var(--primary)" />
                <h3 style={styles.modalTitle}>Vídeo Tutorial de Medidas</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowTutorialVideoModal(false)} 
                style={styles.closeModalBtn}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', margin: '12px 0 16px', lineHeight: '1.4' }}>
              Como <strong>Administrador Master</strong>, você pode fazer upload de um vídeo direto do seu dispositivo ou colar um link do YouTube. Este vídeo será exibido para todos os alunos no formulário de circunferências.
            </p>

            {/* OPÇÃO 1: UPLOAD DE ARQUIVO */}
            <div style={{
              padding: '16px',
              borderRadius: '10px',
              backgroundColor: 'var(--bg-secondary)',
              border: '1px dashed var(--border-color)',
              marginBottom: '16px',
              textAlign: 'center'
            }}>
              <Upload size={28} style={{ color: 'var(--primary)', marginBottom: '8px' }} />
              <div style={{ fontSize: '0.85rem', fontWeight: '700', marginBottom: '4px' }}>
                Fazer Upload de Arquivo de Vídeo
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '0 0 12px' }}>
                Selecione um vídeo MP4 do seu celular ou computador (até 35MB).
              </p>
              
              <label style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary)',
                color: '#fff',
                fontWeight: '700',
                fontSize: '0.82rem',
                cursor: isUploadingTutorialVideo ? 'wait' : 'pointer'
              }}>
                <Upload size={16} />
                {isUploadingTutorialVideo ? 'Enviando e salvando vídeo...' : 'Selecionar Arquivo de Vídeo'}
                <input
                  type="file"
                  accept="video/*"
                  onChange={handleTutorialVideoFileUpload}
                  disabled={isUploadingTutorialVideo}
                  style={{ display: 'none' }}
                />
              </label>
            </div>

            {/* OPÇÃO 2: LINK DO YOUTUBE / VÍDEO EXTERNO */}
            <form onSubmit={handleSaveTutorialVideoLink} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: '700', color: 'var(--text-primary)' }}>
                Ou cole o Link do Vídeo (YouTube, etc.):
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={tutorialVideoInputUrl}
                  onChange={(e) => setTutorialVideoInputUrl(e.target.value)}
                  style={{
                    flex: 1,
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-tertiary)',
                    color: 'var(--text-primary)',
                    fontSize: '0.85rem'
                  }}
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ padding: '10px 16px', fontWeight: '700', fontSize: '0.82rem', whiteSpace: 'nowrap' }}
                >
                  Salvar Link
                </button>
              </div>
            </form>

            {/* Ação para Remover o Vídeo Atual */}
            {tutorialCircunferenciasVideoUrl && (
              <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--status-success)' }}>
                  ✅ Já existe um vídeo tutorial configurado.
                </span>
                <button
                  type="button"
                  onClick={handleRemoveTutorialVideo}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    backgroundColor: 'rgba(239, 68, 68, 0.12)',
                    color: '#ef4444',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    fontSize: '0.78rem',
                    fontWeight: '700',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={13} /> Remover Vídeo
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <MedalComposer 
        isOpen={showMedalModal} 
        onClose={() => setShowMedalModal(false)} 
        percentage={medalData.percentage}
        isMonthly={medalData.isMonthly}
        studentName={medalData.name}
      />
    </div>
  );
};

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '80vh',
    paddingBottom: '160px',
  },
  splitSelector: {
    display: 'flex',
    gap: '10px',
    overflowX: 'auto',
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    WebkitOverflowScrolling: 'touch',
    padding: '4px 0 12px 0',
    borderBottom: '1px solid var(--border-color)',
    marginBottom: '16px',
  },
  splitBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    fontWeight: '700',
    fontSize: '0.85rem',
    cursor: 'pointer',
    transition: 'all var(--transition-fast)',
    whiteSpace: 'nowrap',
    flexShrink: 0,
  },
  splitBtnActive: {
    backgroundColor: 'var(--primary)',
    color: '#ffffff',
    borderColor: 'var(--primary)',
    boxShadow: '0 4px 12px rgba(139, 92, 246, 0.25)',
  },
  splitCountBadge: {
    fontSize: '0.65rem',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-secondary)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontWeight: '700',
  },
  splitCountBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    color: '#ffffff',
  },
  contentArea: {
    flex: 1,
    display: 'flex',
    alignItems: 'stretch',
  },
  card: {
    width: '100%',
    borderRadius: 'var(--radius-lg)',
    padding: '28px',
    border: '1px solid var(--border-color)',
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '20px',
  },
  iconWrapper: {
    width: '48px',
    height: '48px',
    borderRadius: 'var(--radius-md)',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--border-color)',
  },
  title: {
    fontSize: '1.4rem',
    fontWeight: '800',
    lineHeight: '1.2',
  },
  tenantText: {
    fontSize: '0.8rem',
    color: 'var(--secondary)',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  readOnlyBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-sm)',
    padding: '6px 12px',
    fontSize: '0.75rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  body: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '10px 0',
  },
  emptyState: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
    maxWidth: '380px',
    animation: 'fadeIn 0.3s ease-out',
  },
  pulseRing: {
    width: '80px',
    height: '80px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '20px',
    border: '1px solid var(--border-color)',
  },
  emptyTitle: {
    fontSize: '1.1rem',
    fontWeight: '700',
    marginBottom: '8px',
  },
  emptyDesc: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.5',
  },
  // Form de Medidas & Accordion
  medidasForm: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    textAlign: 'left',
  },
  accordionItem: {
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)',
    overflow: 'hidden',
    transition: 'all var(--transition-fast)',
  },
  accordionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    cursor: 'pointer',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    userSelect: 'none',
  },
  accordionTitle: {
    fontSize: '1rem',
    fontWeight: '700',
  },
  accordionContent: {
    padding: '20px',
    borderTop: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    animation: 'fadeIn 0.2s ease-out',
  },
  formRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '16px',
  },
  gridMedidas: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '16px',
  },
  inputGroup: {
    flex: '1 1 200px',
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    position: 'relative',
  },
  formLabel: {
    fontSize: '0.8rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  inputField: {
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    outline: 'none',
  },
  selectField: {
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    fontSize: '0.9rem',
    outline: 'none',
    cursor: 'pointer',
  },
  parqDisclaimer: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    marginBottom: '10px',
  },
  parqQuestionRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '20px',
    padding: '12px 0',
    borderBottom: '1px solid var(--border-color)',
    flexWrap: 'wrap',
  },
  parqText: {
    fontSize: '0.85rem',
    fontWeight: '500',
    flex: 1,
  },
  radioGroup: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center',
  },
  termRow: {
    display: 'flex',
    gap: '12px',
    alignItems: 'flex-start',
    marginTop: '12px',
  },
  termLabel: {
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4',
    cursor: 'pointer',
  },
  labelWithTooltip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  tooltipBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  },
  tooltipText: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    zIndex: 99,
    width: '240px',
    backgroundColor: 'var(--bg-primary)',
    color: 'var(--text-primary)',
    padding: '10px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--primary)',
    boxShadow: 'var(--shadow-md)',
    fontSize: '0.75rem',
    lineHeight: '1.4',
    marginBottom: '6px',
  },
  uploadBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '24px',
    borderRadius: 'var(--radius-md)',
    border: '2px dashed var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    textAlign: 'center',
  },
  uploadLabel: {
    padding: '8px 16px',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  uploadHint: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    marginTop: '8px',
  },
  fileDisplay: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    backgroundColor: 'var(--status-success-bg)',
    color: 'var(--status-success)',
    padding: '4px 10px',
    borderRadius: '4px',
    fontSize: '0.8rem',
    fontWeight: '600',
    marginTop: '8px',
  },
  submitMedidasBtn: {
    width: '100%',
    padding: '14px',
    border: 'none',
    fontSize: '0.95rem',
  },
  // Elementos do Treino
  workoutContainer: {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '20px',
  },
  assistToggleRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
  },
  toggleInfo: {
    flex: 1,
    paddingRight: '16px',
  },
  toggleTitle: {
    fontSize: '0.95rem',
    fontWeight: '700',
  },
  toggleDesc: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    marginTop: '2px',
  },
  switch: {
    position: 'relative',
    display: 'inline-block',
    width: '46px',
    height: '24px',
    flexShrink: 0,
  },
  slider: {
    position: 'absolute',
    cursor: 'pointer',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'var(--border-color)',
    transition: '.3s',
    borderRadius: '34px',
  },
  assistantPanel: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--primary)',
    backgroundColor: 'rgba(139, 92, 246, 0.04)',
    animation: 'fadeIn 0.3s ease-out',
  },
  cardAssistantBox: {
    marginTop: '12px',
    marginBottom: '8px',
    paddingTop: '10px',
    borderTop: '1px dashed var(--border-color)',
  },
  activateAssistBtn: {
    width: '100%',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '8px 12px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--primary)',
    backgroundColor: 'rgba(139, 92, 246, 0.05)',
    color: 'var(--primary)',
    fontSize: '0.75rem',
    fontWeight: '700',
    cursor: 'pointer',
    transition: 'all var(--transition-fast)',
  },
  miniAssistantPanel: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '10px 14px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--primary)',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    animation: 'fadeIn 0.2s ease-out',
  },
  miniPanelLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
  },
  miniPhaseLabel: {
    fontSize: '0.65rem',
    fontWeight: '800',
    color: 'var(--text-secondary)',
    textTransform: 'uppercase',
    display: 'block',
  },
  miniTimerDisplay: {
    fontSize: '1.2rem',
    fontWeight: '800',
    fontFamily: 'monospace',
    color: 'var(--primary)',
  },
  miniPanelRight: {
    display: 'flex',
    gap: '6px',
  },
  miniAssistBtn: {
    width: '28px',
    height: '28px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '4px',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    cursor: 'pointer',
    padding: 0,
  },
  panelLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
  },
  phaseLabel: {
    fontSize: '0.7rem',
    fontWeight: '800',
    color: 'var(--text-secondary)',
    letterSpacing: '0.5px',
  },
  timerDisplay: {
    fontSize: '1.75rem',
    fontWeight: '800',
    fontFamily: 'monospace',
    color: 'var(--primary)',
  },
  panelRight: {
    display: 'flex',
    gap: '8px',
  },
  assistBtn: {
    width: '36px',
    height: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 'var(--radius-sm)',
    padding: 0,
  },
  progressBox: {
    backgroundColor: 'var(--bg-tertiary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '16px',
  },
  progressTextRow: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
  },
  progressLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    color: 'var(--text-secondary)',
  },
  progressPercent: {
    fontSize: '0.9rem',
    fontWeight: '700',
    color: 'var(--primary)',
  },
  progressBarBg: {
    height: '8px',
    backgroundColor: 'var(--border-color)',
    borderRadius: 'var(--radius-full)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%)',
    borderRadius: 'var(--radius-full)',
    transition: 'width var(--transition-smooth)',
  },
  exercisesGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
  },
  exerciseCard: {
    padding: '20px',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '16px',
    transition: 'all var(--transition-fast)',
  },
  exConcluido: {
    borderLeft: '4px solid var(--status-success)',
    backgroundColor: 'rgba(16, 185, 129, 0.03)',
  },
  exPulado: {
    borderLeft: '4px solid var(--status-warning)',
    backgroundColor: 'rgba(245, 158, 11, 0.03)',
  },
  exInfo: {
    flex: '1 1 250px',
  },
  nameVideoRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  exCat: {
    fontSize: '0.7rem',
    fontWeight: '700',
    color: 'var(--secondary)',
    letterSpacing: '0.5px',
  },
  videoLinkBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--primary)',
    fontSize: '0.75rem',
    fontWeight: '600',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    textDecoration: 'underline',
  },
  exName: {
    fontSize: '1.05rem',
    fontWeight: '700',
    margin: '4px 0 8px 0',
  },
  exMetaRow: {
    display: 'flex',
    gap: '16px',
    fontSize: '0.8rem',
    color: 'var(--text-secondary)',
  },
  exMetaItem: {
    color: 'var(--text-secondary)',
  },
  exActions: {
    display: 'flex',
    gap: '8px',
    alignItems: 'center',
  },
  btnDone: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    backgroundColor: 'var(--status-success-bg)',
    color: 'var(--status-success)',
    border: '1px solid rgba(16, 185, 129, 0.2)',
    borderRadius: 'var(--radius-sm)',
    fontWeight: '700',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  btnSkip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 16px',
    backgroundColor: 'var(--status-danger-bg)',
    color: 'var(--status-danger)',
    border: '1px solid rgba(239, 68, 68, 0.2)',
    borderRadius: 'var(--radius-sm)',
    fontWeight: '700',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  statusCompletedRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  statusTextDone: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: 'var(--status-success)',
  },
  statusTextSkipped: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: 'var(--status-warning)',
  },
  btnUndo: {
    fontSize: '0.75rem',
    color: 'var(--text-muted)',
    background: 'none',
    border: 'none',
    textDecoration: 'underline',
    cursor: 'pointer',
  },
  finishContainer: {
    marginTop: '12px',
    display: 'flex',
    justifyContent: 'flex-end',
  },
  finishWorkoutBtn: {
    padding: '14px 28px',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-muted)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    fontWeight: '700',
    fontSize: '0.95rem',
    cursor: 'not-allowed',
  },
  finishWorkoutBtnActive: {
    backgroundColor: 'var(--primary)',
    color: '#ffffff',
    borderColor: 'var(--primary)',
    cursor: 'pointer',
  },
  // Estilo Conclusão
  resultCard: {
    width: '100%',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    textAlign: 'center',
  },
  successHeader: {
    marginBottom: '24px',
  },
  warningHeader: {
    marginBottom: '24px',
  },
  awardCircle: {
    width: '90px',
    height: '90px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: 'rgba(234, 179, 8, 0.1)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px auto',
    border: '1px solid rgba(234, 179, 8, 0.2)',
  },
  warningCircle: {
    width: '90px',
    height: '90px',
    borderRadius: 'var(--radius-full)',
    backgroundColor: 'var(--status-warning-bg)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 16px auto',
    border: '1px solid rgba(245, 158, 11, 0.2)',
  },
  badge100: {
    fontSize: '0.8rem',
    fontWeight: '800',
    backgroundColor: 'rgba(234, 179, 8, 0.15)',
    color: '#ca8a04',
    padding: '6px 16px',
    borderRadius: 'var(--radius-full)',
    border: '1px solid rgba(234, 179, 8, 0.3)',
    textTransform: 'uppercase',
  },
  badgePartial: {
    fontSize: '0.8rem',
    fontWeight: '800',
    backgroundColor: 'var(--status-warning-bg)',
    color: 'var(--status-warning)',
    padding: '6px 16px',
    borderRadius: 'var(--radius-full)',
    border: '1px solid rgba(245, 158, 11, 0.3)',
    textTransform: 'uppercase',
  },
  resultTitle: {
    fontSize: '1.5rem',
    fontWeight: '800',
    marginTop: '16px',
  },
  resultDesc: {
    fontSize: '0.9rem',
    color: 'var(--text-secondary)',
    marginTop: '6px',
  },
  auditLogBox: {
    width: '100%',
    maxWidth: '500px',
    backgroundColor: 'var(--bg-secondary)',
    border: '1px solid var(--border-color)',
    borderRadius: 'var(--radius-md)',
    padding: '20px',
    textAlign: 'left',
    marginBottom: '24px',
  },
  auditTitle: {
    fontSize: '0.8rem',
    fontWeight: '800',
    color: 'var(--text-muted)',
    borderBottom: '1px solid var(--border-color)',
    paddingBottom: '8px',
    marginBottom: '12px',
    letterSpacing: '0.5px',
  },
  auditContent: {
    fontSize: '0.85rem',
    lineHeight: '1.6',
  },
  code: {
    backgroundColor: 'var(--bg-tertiary)',
    padding: '2px 6px',
    borderRadius: '4px',
    fontFamily: 'monospace',
    color: 'var(--primary)',
  },
  auditList: {
    listStyle: 'none',
    paddingLeft: '8px',
    marginTop: '4px',
    fontSize: '0.8rem',
  },
  metricsFormRow: {
    display: 'flex',
    gap: '12px',
    marginTop: '12px',
    borderTop: '1px dashed var(--border-color)',
    paddingTop: '12px',
    width: '100%',
    boxSizing: 'border-box'
  },
  metricField: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    flex: 1
  },
  metricLabel: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)'
  },
  setsCounter: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
  },
  setsBtn: {
    width: '28px',
    height: '28px',
    cursor: 'pointer',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-secondary)',
    color: 'var(--text-primary)',
    borderRadius: '4px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1rem',
    fontWeight: 'bold'
  },
  setsValue: {
    fontSize: '0.9rem',
    fontWeight: 'bold',
    minWidth: '20px',
    textAlign: 'center'
  },
  loadInput: {
    padding: '6px 10px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    outline: 'none',
    width: '100%',
    boxSizing: 'border-box'
  },
  resetBtn: {
    padding: '10px 20px',
    fontSize: '0.85rem',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  // Modal de Vídeo
  modalOverlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    zIndex: 99999,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    backdropFilter: 'blur(4px)',
  },
  modalCard: {
    width: '100%',
    maxWidth: '560px',
    borderRadius: 'var(--radius-lg)',
    border: '1px solid var(--border-color)',
    padding: '24px',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: 'var(--shadow-lg)',
  },
  modalHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: '0.85rem',
    fontWeight: '700',
    color: 'var(--secondary)',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  closeModalBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-primary)',
    cursor: 'pointer',
  },
  videoWrapper: {
    position: 'relative',
    paddingBottom: '56.25%',
    height: 0,
    overflow: 'hidden',
    borderRadius: 'var(--radius-md)',
    backgroundColor: '#000000',
    border: '1px solid var(--border-color)',
    marginBottom: '20px',
  },
  iframe: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  dualLinkBox: {
    borderTop: '1px solid var(--border-color)',
    paddingTop: '16px',
  },
  dualLinkLabel: {
    fontSize: '0.8rem',
    fontWeight: '700',
    color: 'var(--text-primary)',
    display: 'block',
    marginBottom: '8px',
  },
  dualForm: {
    display: 'flex',
    gap: '8px',
    marginBottom: '8px',
  },
  dualInput: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-color)',
    backgroundColor: 'var(--bg-tertiary)',
    color: 'var(--text-primary)',
    fontSize: '0.85rem',
    outline: 'none',
  },
  dualSaveBtn: {
    padding: '8px 16px',
    fontSize: '0.8rem',
    border: 'none',
  },
  // Outros Mocks
  qrMock: {
    marginTop: '24px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    padding: '16px',
    backgroundColor: '#ffffff',
    borderRadius: 'var(--radius-md)',
    color: '#000000',
  },
  qrLabel: {
    fontSize: '0.75rem',
    fontWeight: '700',
    color: '#666',
    textTransform: 'uppercase',
  },
  // Menu Inferior
  bottomNav: {
    position: 'fixed',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'var(--glass-bg)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    borderTop: '1px solid var(--border-color)',
    boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.1)',
    padding: '12px 16px',
    zIndex: 1000,
  },
  scrollWrapper: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    overflowX: 'auto',
    scrollbarWidth: 'none',
    msOverflowStyle: 'none',
    WebkitOverflowScrolling: 'touch',
    padding: '4px 0',
  },
  navItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 12px',
    background: 'none',
    border: 'none',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    flexShrink: 0,
    minWidth: '76px',
  },
  navItemActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
  },
  navLabel: {
    fontSize: '0.7rem',
    fontWeight: '500',
    color: 'var(--text-secondary)',
    transition: 'all var(--transition-fast)',
    whiteSpace: 'nowrap',
  },
  navLabelActive: {
    color: 'var(--primary)',
    fontWeight: '700',
  },
  fieldSupportText: {
    fontSize: '0.75rem',
    color: 'var(--text-secondary)',
    marginTop: '4px',
    lineHeight: '1.3',
  },
  // TopBar de Identificação e Destaque do Professor
  studentTopBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 16px',
    backgroundColor: 'var(--bg-secondary)',
    borderRadius: 'var(--radius-md)',
    border: '1px solid var(--border-color)',
    marginBottom: '-8px',
    flexWrap: 'wrap',
    gap: '12px'
  },
  studentAvatarBox: {
    position: 'relative',
    width: '46px',
    height: '46px',
    borderRadius: '50%',
    flexShrink: 0
  },
  studentAvatarImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    borderRadius: '50%',
    border: '2px solid var(--primary)'
  },
  studentAvatarPlaceholder: {
    width: '100%',
    height: '100%',
    borderRadius: '50%',
    backgroundColor: 'var(--primary)',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 'bold',
    fontSize: '1.1rem'
  },
  studentPhotoBadge: {
    position: 'absolute',
    bottom: '-2px',
    right: '-2px',
    backgroundColor: 'var(--primary)',
    color: '#fff',
    borderRadius: '50%',
    width: '18px',
    height: '18px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    border: '1px solid var(--bg-primary)',
    boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
  },
  profQuickCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '6px 12px',
    borderRadius: '10px',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
    border: '1px solid rgba(139, 92, 246, 0.25)',
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
  profQuickAvatar: {
    width: '36px',
    height: '36px',
    borderRadius: '50%',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid var(--primary)',
    flexShrink: 0
  },
  profQuickBtn: {
    padding: '4px 10px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'var(--primary)',
    color: '#fff',
    fontSize: '0.72rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    marginLeft: '6px'
  },
  // Modal do Professor
  profModalAvatar: {
    width: '64px',
    height: '64px',
    borderRadius: '50%',
    overflow: 'hidden',
    backgroundColor: 'var(--bg-tertiary)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '2px solid var(--primary)',
    flexShrink: 0
  },
  profModalCrefBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    color: 'var(--primary)',
    padding: '2px 8px',
    borderRadius: '6px',
    border: '1px solid rgba(139, 92, 246, 0.3)'
  },
  profModalWhatsBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    flex: 1,
    minWidth: '160px',
    padding: '10px 14px',
    borderRadius: '8px',
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    color: '#22c55e',
    border: '1px solid rgba(34, 197, 94, 0.3)',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    textDecoration: 'none',
    cursor: 'pointer'
  },
  profModalInstaBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    flex: 1,
    minWidth: '160px',
    padding: '10px 14px',
    borderRadius: '8px',
    backgroundColor: 'rgba(236, 72, 153, 0.15)',
    color: '#ec4899',
    border: '1px solid rgba(236, 72, 153, 0.3)',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    textDecoration: 'none',
    cursor: 'pointer'
  },
  profVideoPlayerBox: {
    width: '100%',
    height: '240px',
    borderRadius: '10px',
    overflow: 'hidden',
    backgroundColor: '#000',
    border: '1px solid var(--border-color)'
  },
  profModalPixBox: {
    backgroundColor: 'var(--bg-secondary)',
    padding: '14px',
    borderRadius: '10px',
    border: '1px solid rgba(16, 185, 129, 0.35)'
  },
  profModalCopyBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '8px 14px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: 'var(--status-success)',
    color: '#fff',
    fontSize: '0.78rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    whiteSpace: 'nowrap'
  },
  // Estilos do Pop-up Flutuante de Notificação
  notifPopupOverlay: {
    position: 'fixed',
    top: '16px',
    left: '16px',
    right: '16px',
    zIndex: 999999,
    display: 'flex',
    justifyContent: 'center',
    pointerEvents: 'none'
  },
  notifPopupCard: {
    width: '100%',
    maxWidth: '520px',
    backgroundColor: 'rgba(26, 26, 36, 0.96)',
    border: '2px solid #f59e0b',
    borderRadius: '16px',
    padding: '16px 18px',
    display: 'flex',
    gap: '14px',
    alignItems: 'flex-start',
    boxShadow: '0 10px 30px rgba(245, 158, 11, 0.35)',
    pointerEvents: 'auto',
    animation: 'pulseGlowBorder 2s infinite'
  },
  notifPopupAvatarRing: {
    width: '52px',
    height: '52px',
    borderRadius: '50%',
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    border: '2px solid #f59e0b',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    overflow: 'hidden'
  },
  notifPopupAvatarImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  notifPopupBadge: {
    fontSize: '0.68rem',
    fontWeight: '800',
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    color: '#f59e0b',
    padding: '2px 8px',
    borderRadius: '4px',
    letterSpacing: '0.5px'
  },
  notifPopupCloseBtn: {
    background: 'none',
    border: 'none',
    color: 'var(--text-muted)',
    cursor: 'pointer',
    padding: '2px'
  },
  notifPopupTitle: {
    margin: '4px 0 2px 0',
    fontSize: '1rem',
    fontWeight: '800',
    color: 'var(--text-primary)'
  },
  notifPopupMessage: {
    margin: 0,
    fontSize: '0.84rem',
    color: 'var(--text-secondary)',
    lineHeight: '1.4'
  },
  notifPopupActionBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    padding: '8px 14px',
    borderRadius: '8px',
    fontSize: '0.82rem',
    fontWeight: 'bold',
    cursor: 'pointer',
    border: 'none',
    backgroundColor: '#f59e0b',
    color: '#000'
  },
  notifPopupDismissBtn: {
    padding: '8px 12px',
    borderRadius: '8px',
    border: '1px solid var(--border-color)',
    background: 'transparent',
    color: 'var(--text-secondary)',
    fontSize: '0.8rem',
    cursor: 'pointer'
  },
  // Estilos de Destaque Pulsante para o Card do Treinador
  profQuickCardPulsing: {
    border: '2px solid #f59e0b',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    boxShadow: '0 0 16px rgba(245, 158, 11, 0.35)',
    animation: 'pulseGlowBorder 2s infinite'
  },
  profAvatarPulsing: {
    border: '2px solid #f59e0b',
    boxShadow: '0 0 10px rgba(245, 158, 11, 0.6)'
  },
  profQuickBtnPulsing: {
    padding: '4px 10px',
    borderRadius: '6px',
    border: 'none',
    backgroundColor: '#f59e0b',
    color: '#000',
    fontSize: '0.72rem',
    fontWeight: '800',
    cursor: 'pointer',
    marginLeft: '6px',
    animation: 'pulseBtn 1.5s infinite'
  }
};

const toggleSwitchStyles = `
  @keyframes pulseGlowBorder {
    0% {
      box-shadow: 0 0 6px rgba(245, 158, 11, 0.3);
      border-color: rgba(245, 158, 11, 0.6);
    }
    50% {
      box-shadow: 0 0 20px rgba(245, 158, 11, 0.8), 0 0 30px rgba(245, 158, 11, 0.3);
      border-color: #f59e0b;
    }
    100% {
      box-shadow: 0 0 6px rgba(245, 158, 11, 0.3);
      border-color: rgba(245, 158, 11, 0.6);
    }
  }

  @keyframes pulseBtn {
    0% { transform: scale(1); }
    50% { transform: scale(1.06); }
    100% { transform: scale(1); }
  }

  .switch input {
    opacity: 0;
    width: 0;
    height: 0;
  }
  .switch input:checked + span {
    background-color: var(--primary);
  }
  .switch input:checked + span:before {
    transform: translateX(22px);
  }
  .switch span:before {
    position: absolute;
    content: "";
    height: 18px;
    width: 18px;
    left: 3px;
    bottom: 3px;
    background-color: white;
    transition: .3s;
    border-radius: 50%;
  }
`;

if (typeof document !== 'undefined') {
  const styleSheet = document.createElement("style");
  styleSheet.type = "text/css";
  styleSheet.innerText = toggleSwitchStyles;
  document.head.appendChild(styleSheet);
}

export default Aluno;
