import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExternalLink, LogOut, RefreshCw, X, Play, Timer, MessageCircle, Link2, CheckCircle2, Trophy, Lightbulb, ArrowLeft, Activity, Scale, Flame, UserCheck, ChevronRight, ChevronLeft, AlertCircle, Loader2, Dumbbell, ThumbsUp, Award, Zap, ShieldCheck, FileText, TrendingUp, ArrowUpRight, ArrowDownRight, Minus, Sparkles, FlameKindling, Home } from 'lucide-react'
import Logo from '../components/Logo.jsx'
import { useAuth } from '../auth.jsx'
import { fetchSingleStudentData, WHATSAPP_NUMBER } from '../storage'

const DAYS = ['A', 'B', 'C', 'D', 'E']

function evaluationKey(evaluation, index = 0) {
  return String(evaluation?.id || evaluation?.date || `avaliacao-${index}`)
}

function formatHeight(value) {
  const height = Number(value)
  if (!height) return '-'
  const metres = height > 3 ? height / 100 : height
  return `${metres.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m`
}

const COACH_TIPS = [
  "Priorize a execução correta antes de aumentar a carga.",
  "A consistência supera a intensidade ocasional. Faça o seu melhor hoje!",
  "Respire fundo: a fase excêntrica (descida) é onde o músculo mais cresce.",
  "Concentre-se no grupamento muscular que está a trabalhar, evite balançar o corpo.",
  "Hidrate-se bem durante o treino. A performance começa na água!",
  "Mantenha a postura firme e o abdómen contraído em todos os movimentos.",
  "A amplitude de movimento é mais importante do que excesso de peso sem controle.",
  "Respeite o seu tempo de descanso entre as séries para manter a intensidade alta.",
  "Foque na contração máxima no topo de cada repetição.",
  "O descanso faz parte do treino. Recupere-se bem para a próxima série.",
  "Mantenha o foco e elimine as distrações enquanto estiver a treinar.",
  "Lembre-se: cada treino é um passo a mais em direção à sua melhor versão.",
  "Se sentir dor articular aguda, pare e ajuste a postura imediatamente.",
  "Conecte a sua mente ao músculo que está a ser exercitado.",
  "A persistência de hoje é a força de amanhã. Vamos com tudo!",
  "Controle a respiração: expire no esforço e inspire na volta.",
  "Não tenha pressa para terminar; execute cada repetição com intenção.",
  "A disciplina é a ponte entre as suas metas e as suas conquistas.",
  "Beba água regularmente, mesmo que não sinta tanta sede.",
  "Aproveite o processo. Evoluir exige paciência e dedicação diária."
]

function youtubeId(url = '') {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/
  )
  return match ? match[1] : null
}

function playBeep(isFinal = false) {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = isFinal ? 'square' : 'sine'
    osc.frequency.setValueAtTime(isFinal ? 880 : 440, audioCtx.currentTime)
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start()
    osc.stop(audioCtx.currentTime + (isFinal ? 0.6 : 0.2))
  } catch (e) {}
  if (navigator.vibrate) {
    try {
      navigator.vibrate(isFinal ? [300, 150, 300] : 200)
    } catch (e) {}
  }
}

function getSetIcon(index) {
  switch (index) {
    case 0:
      return <Dumbbell size={16} className="text-gold-400" />
    case 1:
      return <Flame size={16} className="text-orange-400" />
    case 2:
      return <ThumbsUp size={16} className="text-emerald-400" />
    case 3:
      return <Zap size={16} className="text-yellow-400" />
    case 4:
      return <Award size={16} className="text-purple-400" />
    default:
      return <Trophy size={16} className="text-gold-400" />
  }
}

export default function StudentArea() {
  const { studentSession, logoutStudent, updateStudentSession } = useAuth()
  const navigate = useNavigate()
  const [isLoadingAuth, setIsLoadingAuth] = useState(true)
  const [selectedWorkoutDay, setSelectedWorkoutDay] = useState(null)
  const [syncedAt, setSyncedAt] = useState('')
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [selectedObs, setSelectedObs] = useState(null)
  const [isEvaluationOpen, setIsEvaluationOpen] = useState(false)
  const [evalTab, setEvalTab] = useState('details')
  const [compareId1, setCompareId1] = useState('')
  const [compareId2, setCompareId2] = useState('')
  const [selectedEvaluationId, setSelectedEvaluationId] = useState('')
  const [exerciseProgress, setExerciseProgress] = useState({})
  const [timerSeconds, setTimerSeconds] = useState(0)
  const [timerActive, setTimerActive] = useState(false)
  const [initialTime, setInitialTime] = useState(60)
  const [activeRestMenu, setActiveRestMenu] = useState(false)
  const [inWorkoutMode, setInWorkoutMode] = useState(false)
  const [workoutActiveIndex, setWorkoutActiveIndex] = useState(0)
  const [sessionSeconds, setSessionSeconds] = useState(0)
  const [sessionActive, setSessionActive] = useState(false)
  const [sessionPaused, setSessionPaused] = useState(false)
  const [showFinishedScreen, setShowFinishedScreen] = useState(false)
  const [updateAvailable, setUpdateAvailable] = useState(false)
  const [loadingUpdate, setLoadingUpdate] = useState(false)
  const [syncMessage, setSyncMessage] = useState('')
  const [showUpdatePassword, setShowUpdatePassword] = useState(false)
  const [updatePassword, setUpdatePassword] = useState('')
  const [updateError, setUpdateError] = useState('')

  const student = studentSession?.student

  const dailyTip = useMemo(() => {
    const index = Math.floor(Math.random() * COACH_TIPS.length)
    return COACH_TIPS[index]
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoadingAuth(false)
    }, 300)
    return () => clearTimeout(timer)
  }, [student])

  useEffect(() => {
    if (student?._hasRemoteUpdate) {
      setUpdateAvailable(true)
    }
  }, [student?._hasRemoteUpdate])

  const workouts = student?.workouts || {}
  const activeDays = Array.isArray(student?.activeDays) && student.activeDays.length > 0
    ? DAYS.filter((day) => student.activeDays.includes(day))
    : DAYS
  const evaluations = useMemo(() => {
    const list = Array.isArray(student?.evaluations) ? [...student.evaluations] : []
    const time = (ev) => {
      const created = Date.parse(ev?.createdAt || '')
      if (!Number.isNaN(created)) return created
      const parts = String(ev?.date || '').split('/')
      if (parts.length === 3) {
        const parsed = Date.parse(`${parts[2]}-${parts[1]}-${parts[0]}`)
        if (!Number.isNaN(parsed)) return parsed
      }
      return 0
    }
    return list.sort((a, b) => time(a) - time(b))
  }, [student?.evaluations])
  const latestEvaluation = evaluations.length > 0 ? evaluations[evaluations.length - 1] : null

  useEffect(() => {
    if (evaluations.length === 0) return
    const firstKey = evaluationKey(evaluations[0], 0)
    const latestKey = evaluationKey(evaluations[evaluations.length - 1], evaluations.length - 1)
    setSelectedEvaluationId((current) =>
      evaluations.some((evaluation, index) => evaluationKey(evaluation, index) === current) ? current : latestKey
    )
    setCompareId1((current) =>
      evaluations.some((evaluation, index) => evaluationKey(evaluation, index) === current) ? current : firstKey
    )
    setCompareId2((current) =>
      evaluations.some((evaluation, index) => evaluationKey(evaluation, index) === current) && current !== firstKey
        ? current
        : latestKey
    )
  }, [student?.id, evaluations.length])

  useEffect(() => {
    if (
      selectedWorkoutDay &&
      selectedWorkoutDay !== 'ALL' &&
      !activeDays.includes(selectedWorkoutDay)
    ) {
      setSelectedWorkoutDay(null)
      setShowFinishedScreen(false)
      setInWorkoutMode(false)
    }
  }, [selectedWorkoutDay, activeDays.join(',')])

  const currentDay =
    selectedWorkoutDay && selectedWorkoutDay !== 'ALL' && activeDays.includes(selectedWorkoutDay)
      ? selectedWorkoutDay
      : activeDays[0] || 'A'

  const workout = workouts[currentDay] || {
    title: 'Treino',
    focus: '',
    exercises: [],
  }

  function getStructuredBlocks(exercisesList) {
    const blocks = []
    let i = 0
    while (i < exercisesList.length) {
      const currentEx = exercisesList[i]
      const groupKey = (currentEx.group || '').trim()
      if (groupKey) {
        const groupItems = [currentEx]
        let j = i + 1
        while (j < exercisesList.length && (exercisesList[j].group || '').trim().toLowerCase() === groupKey.toLowerCase()) {
          groupItems.push(exercisesList[j])
          j++
        }
        blocks.push({
          type: 'group',
          groupName: groupKey,
          exercises: groupItems,
        })
        i = j
      } else {
        blocks.push({
          type: 'single',
          exercise: currentEx,
        })
        i++
      }
    }
    return blocks
  }

  const sortedExercises = useMemo(() => {
    if (selectedWorkoutDay === 'ALL') return []
    return workout.exercises || []
  }, [workout.exercises, selectedWorkoutDay])

  const structuredExercises = useMemo(() => {
    return getStructuredBlocks(sortedExercises)
  }, [sortedExercises])

  const totalExercises = sortedExercises.length
  const completedCount = useMemo(() => {
    return sortedExercises.filter((ex) => {
      const totalSets = parseInt(ex.sets) || 1
      const doneSets = exerciseProgress[ex.id] || 0
      return doneSets >= totalSets
    }).length
  }, [sortedExercises, exerciseProgress])

  const progressPercent = totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0
  const progressStorageKey = student?.id && selectedWorkoutDay && selectedWorkoutDay !== 'ALL'
    ? `dl_workout_progress_${student.id}_${selectedWorkoutDay}_${new Date().toISOString().slice(0, 10)}`
    : ''

  useEffect(() => {
    if (!progressStorageKey) return
    try {
      const saved = JSON.parse(localStorage.getItem(progressStorageKey) || '{}')
      setExerciseProgress(saved && typeof saved === 'object' ? saved : {})
    } catch {
      setExerciseProgress({})
    }
  }, [progressStorageKey])

  useEffect(() => {
    if (!progressStorageKey) return
    try {
      localStorage.setItem(progressStorageKey, JSON.stringify(exerciseProgress))
    } catch {}
  }, [progressStorageKey, exerciseProgress])

  useEffect(() => {
    let interval = null
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds((sec) => {
          if (sec === 10) {
            playBeep(false)
          }
          if (sec <= 1) {
            playBeep(true)
            setTimerActive(false)
            setActiveRestMenu(false)
            return 0
          }
          return sec - 1
        })
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [timerActive, timerSeconds])

  useEffect(() => {
    let interval = null
    if (sessionActive && !sessionPaused && !showFinishedScreen) {
      interval = setInterval(() => {
        setSessionSeconds((sec) => sec + 1)
      }, 1000)
    }
    return () => clearInterval(interval)
  }, [sessionActive, sessionPaused, showFinishedScreen])

  function startTimer(seconds) {
    setInitialTime(seconds)
    setTimerSeconds(seconds)
    setTimerActive(true)
    setActiveRestMenu(false)
  }

  function stopTimer() {
    setTimerActive(false)
    setTimerSeconds(0)
    setActiveRestMenu(false)
  }

  function handleSetClick(exercise, setIndex) {
    const totalSets = parseInt(exercise.sets) || 1
    const currentDone = exerciseProgress[exercise.id] || 0
    let nextDone = setIndex + 1
    if (currentDone === nextDone) {
      nextDone = setIndex
    }
    const updatedProgress = {
      ...exerciseProgress,
      [exercise.id]: nextDone,
    }
    setExerciseProgress(updatedProgress)
    const allDone = sortedExercises.every((ex) => {
      const sTotal = parseInt(ex.sets) || 1
      const sDone = updatedProgress[ex.id] || 0
      return sDone >= sTotal
    })
    if (allDone && totalExercises > 0) {
      setShowFinishedScreen(true)
    }
  }

  function startWorkoutSession() {
    setInWorkoutMode(true)
    setWorkoutActiveIndex(0)
    setSessionSeconds(0)
    setSessionActive(true)
    setSessionPaused(false)
    setShowFinishedScreen(false)
    setActiveRestMenu(false)
  }

  function formatSessionTime(totalSecs) {
    const mins = Math.floor(totalSecs / 60)
    const secs = totalSecs % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  function handleApplyUpdate() {
    setUpdatePassword('')
    setUpdateError('')
    setShowUpdatePassword(true)
  }

  async function submitApplyUpdate(event) {
    event.preventDefault()
    if (!student?.id || !student?.code || !updatePassword) return
    try {
      setLoadingUpdate(true)
      setUpdateError('')
      const freshData = await fetchSingleStudentData(student.id, student.code, updatePassword)
      if (freshData) {
        updateStudentSession({
          ...studentSession,
          student: freshData,
        })
        setUpdateAvailable(false)
        setShowUpdatePassword(false)
        setUpdatePassword('')
        setSyncMessage('Treinos atualizados com sucesso!')
        setTimeout(() => setSyncMessage(''), 3000)
      }
    } catch (err) {
      console.error('Erro ao baixar nova versão:', err)
      const message = String(err?.message || '').toLowerCase()
      setUpdateError(
        message.includes('inválid') || message.includes('invalid')
          ? 'Senha incorreta. Confira e tente de novo.'
          : 'Não foi possível baixar agora. Verifique sua conexão e tente de novo.'
      )
    } finally {
      setLoadingUpdate(false)
    }
  }

  function sendWhatsAppFeedback() {
    const studentName = student?.name || 'Aluno'
    const workoutTitle = workout.title || `Treino ${currentDay}`
    const exercisesList = (sortedExercises || [])
      .map((ex, idx) => {
        const groupTag = ex.group ? ` [${ex.group}]` : ''
        return `*${idx + 1}. ${ex.name}*${groupTag} (Séries: ${ex.sets}, Repetições: ${ex.reps})\nCarga: `
      })
      .join('\n\n')
    const message = encodeURIComponent(
      `Olá Danilo! Aqui estão as cargas e o feedback de *${studentName}* referentes ao *${workoutTitle}* (${currentDay}):\n\n${exercisesList}\n\nObservações / Dúvidas:`
    )
    const phone = WHATSAPP_NUMBER
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank', 'noopener,noreferrer')
  }

  function sendRealtimeDoubt() {
    const studentName = student?.name || 'Aluno'
    const message = encodeURIComponent(
      `Olá Danilo! Estou treinando aqui e gostaria de tirar uma dúvida ou sugerir alguma mudança. Está disponível? (${studentName})`
    )
    const phone = WHATSAPP_NUMBER
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank', 'noopener,noreferrer')
  }

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setSelectedVideo(null)
        setSelectedObs(null)
        setActiveRestMenu(false)
        setIsEvaluationOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  function exit() {
    logoutStudent()
    navigate('/aluno')
  }

  function openVideo(exercise) {
    const videoId = youtubeId(exercise.video)
    if (!videoId) {
      try {
        const url = new URL(exercise.video)
        const allowed = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']
        if (url.protocol !== 'https:' || !allowed.includes(url.hostname)) throw new Error('invalid')
        window.open(url.href, '_blank', 'noopener,noreferrer')
      } catch {
        setSyncMessage('Link de vídeo inválido. Avise o professor.')
        setTimeout(() => setSyncMessage(''), 3000)
      }
      return
    }
    setSelectedVideo({
      id: videoId,
      name: exercise.name,
    })
  }

  function closeVideo() {
    setSelectedVideo(null)
  }

  if (isLoadingAuth) {
    return (
      <div className="min-h-dvh bg-ink-950 flex items-center justify-center p-4 text-white">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={36} className="text-gold-400 animate-spin" />
          <p className="text-xs uppercase tracking-widest text-zinc-400 font-bold">Carregando dados...</p>
        </div>
      </div>
    )
  }

  if (!student) {
    return (
      <div className="min-h-dvh bg-ink-950 flex items-center justify-center p-4 text-white">
        <div className="w-full max-w-sm rounded-3xl border border-red-500/30 bg-ink-900 p-6 text-center shadow-2xl space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30">
            <AlertCircle size={28} />
          </div>
          <div>
            <h2 className="font-display text-xl uppercase">Sessão Expirada</h2>
            <p className="text-xs text-zinc-400 mt-1">Não foi possível localizar os seus dados de cadastro. Por favor, faça login novamente.</p>
          </div>
          <button
            onClick={exit}
            className="w-full rounded-xl bg-gold-400 py-3 text-xs font-bold uppercase text-ink-950 hover:bg-gold-300 transition shadow-lg"
          >
            Voltar ao Login
          </button>
        </div>
      </div>
    )
  }

  const eval1 = evaluations.find((e, index) => evaluationKey(e, index) === compareId1) || evaluations[0] || latestEvaluation
  const eval2 = evaluations.find((e, index) => evaluationKey(e, index) === compareId2) || latestEvaluation

  return (
    <div className="min-h-dvh bg-ink-950 pb-36 text-white relative">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-ink-950/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo className="h-10 w-10 shrink-0" showText={false} />
            <div>
              <h2 className="font-display text-sm tracking-wider uppercase text-gold-400 font-extrabold leading-none">
                Danilo Lopes
              </h2>
              <p className="text-[9px] uppercase tracking-[0.2em] text-zinc-400 font-medium mt-0.5">
                Consultoria de Treino
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {selectedWorkoutDay && !inWorkoutMode && (
              <button
                onClick={() => {
                  setSelectedWorkoutDay(null)
                  setShowFinishedScreen(false)
                  setActiveRestMenu(false)
                }}
                className="flex items-center gap-2 rounded-xl border border-gold-400/50 bg-ink-900 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-gold-400 transition hover:bg-gold-400 hover:text-ink-950 shadow-md"
                title="Voltar aos treinos"
              >
                <ArrowLeft size={16} />
                <span>Voltar</span>
              </button>
            )}
          </div>
        </div>
        <div className="mx-auto max-w-md px-4 pb-2.5 flex items-center justify-between border-t border-white/5 pt-2">
          <div>
            <p className="text-xs text-zinc-400">
              Aluno(a): <span className="text-white font-medium">{student?.name || 'aluno'}</span>
            </p>
            {syncedAt && (
              <p className="mt-0.5 flex items-center gap-1 text-[10px] text-gold-400/80">
                <RefreshCw size={9} />
                Atualizado às {syncedAt}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
            <ShieldCheck size={12} />
            <span>Painel Oficial</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-5 safe-bottom space-y-4">
        {syncMessage && (
          <p className="flex items-center gap-2 rounded-xl bg-gold-400/20 px-3.5 py-3 text-xs font-semibold text-gold-300 border border-gold-400/30 animate-fadeIn">
            <CheckCircle2 size={16} />
            {syncMessage}
          </p>
        )}

        {/* Banner Superior de Atualização Pendente */}
        {updateAvailable && (
          <div className="flex flex-col gap-2.5 rounded-2xl border border-gold-400/50 bg-gold-400/15 p-4 text-white shadow-lg animate-fadeIn">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-gold-400 shrink-0" />
              <p className="text-xs font-bold uppercase tracking-wider text-gold-300">
                Nova planilha disponível!
              </p>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed">
              O professor Danilo enviou novos ajustes e fichas de treino para você.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={() => setUpdateAvailable(false)}
                className="rounded-xl border border-white/15 py-2.5 text-xs font-bold uppercase text-zinc-300 hover:bg-white/5 transition"
              >
                Prosseguir sem atualizar
              </button>
              <button
                onClick={handleApplyUpdate}
                disabled={loadingUpdate}
                className="rounded-xl bg-gold-400 py-2.5 text-xs font-bold uppercase text-ink-950 font-bold hover:bg-gold-300 transition shadow disabled:opacity-50"
              >
                {loadingUpdate ? 'Baixando...' : 'Atualizar agora'}
              </button>
            </div>
          </div>
        )}

        {!selectedWorkoutDay ? (
          <div className="space-y-4">
            <div 
              onClick={() => setIsEvaluationOpen(true)}
              className="group relative w-full overflow-hidden rounded-2xl border border-gold-400/40 bg-gradient-to-br from-ink-900 to-ink-800 p-5 text-left transition-all duration-300 hover:border-gold-400 hover:shadow-xl hover:shadow-gold-400/10 cursor-pointer shadow-lg"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-400/20 text-gold-400 border border-gold-400/30">
                    <Activity size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] uppercase font-bold tracking-widest text-gold-400">
                      Avaliação Física
                    </p>
                    <h2 className="font-display text-lg uppercase text-white tracking-wide">
                      Composição Corporal
                    </h2>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-gold-400 bg-gold-400/10 px-2.5 py-1 rounded-full border border-gold-400/30 group-hover:bg-gold-400 group-hover:text-ink-950 transition">
                  {latestEvaluation ? 'Ver Detalhes →' : 'Aguardando →'}
                </span>
              </div>
              {latestEvaluation ? (
                <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
                  <div className="rounded-xl bg-ink-950/60 p-2 text-center border border-white/5">
                    <p className="text-[9px] uppercase tracking-wider text-zinc-400">Peso</p>
                    <p className="font-display text-base text-gold-400 font-bold">{latestEvaluation.weight} kg</p>
                  </div>
                  <div className="rounded-xl bg-ink-950/60 p-2 text-center border border-white/5">
                    <p className="text-[9px] uppercase tracking-wider text-zinc-400">% Gordura</p>
                    <p className="font-display text-base text-gold-400 font-bold">{latestEvaluation.fatPercentage}%</p>
                  </div>
                  <div className="rounded-xl bg-ink-950/60 p-2 text-center border border-white/5">
                    <p className="text-[9px] uppercase tracking-wider text-zinc-400">Gasto Diário</p>
                    <p className="font-display text-base text-gold-400 font-bold">{latestEvaluation.get} kcal</p>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-white/10 text-center py-2">
                  <p className="text-xs text-zinc-400">Nenhuma avaliação cadastrada pelo professor ainda.</p>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-gold-400/30 bg-ink-900/80 p-4 shadow-md flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-400/20 text-gold-400 border border-gold-400/30 mt-0.5">
                <Lightbulb size={20} />
              </div>
              <div>
                <p className="text-[10px] uppercase font-bold tracking-widest text-gold-400">Dica do Professor</p>
                <p className="text-xs text-zinc-300 mt-1 leading-relaxed italic">"{dailyTip}"</p>
              </div>
            </div>

            <button
              onClick={() => {
                setSelectedWorkoutDay('ALL')
                setShowFinishedScreen(false)
                setActiveRestMenu(false)
              }}
              className="group relative w-full overflow-hidden rounded-2xl border border-gold-400/50 bg-gradient-to-r from-gold-500/20 to-ink-900 p-4 text-left transition-all duration-300 hover:border-gold-400 hover:bg-gold-400/10 shadow-lg flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold-400 text-ink-950 font-bold shadow-md">
                  <FileText size={22} />
                </div>
                <div>
                  <h2 className="font-display text-base uppercase text-white tracking-wide group-hover:text-gold-300 transition-colors">
                    Todos os Exercícios
                  </h2>
                  <p className="text-xs text-zinc-400">Visualizar todas as planilhas cadastradas</p>
                </div>
              </div>
              <ChevronRight size={20} className="text-gold-400 transition-transform group-hover:translate-x-1" />
            </button>

            <div className="pt-2">
              <p className="text-[12px] uppercase tracking-[0.2em] text-gold-400 font-bold">
                Sua Rotina
              </p>
              <h1 className="mt-1 font-display text-2xl uppercase">
                Escolha o Treino
              </h1>
            </div>

            <div className="space-y-3.5 pt-2">
              {activeDays.map((dayKey) => {
                const wData = workouts[dayKey]
                return (
                  <button
                    key={dayKey}
                    onClick={() => {
                      setSelectedWorkoutDay(dayKey)
                      setShowFinishedScreen(false)
                      setActiveRestMenu(false)
                    }}
                    className="group relative w-full overflow-hidden rounded-2xl border border-white/10 bg-ink-800 p-4 text-left transition-all duration-300 hover:border-gold-400 hover:bg-ink-700/80 shadow-lg flex items-center gap-4"
                  >
                    <div className="flex shrink-0 flex-col items-center justify-center h-16 w-16 rounded-xl bg-ink-900 border-2 border-gold-400/40 text-gold-400 font-display text-2xl font-extrabold shadow-inner group-hover:bg-gold-400 group-hover:text-ink-950 transition-all duration-300">
                      <span className="text-[9px] uppercase tracking-widest font-bold opacity-80 leading-none mb-0.5">Treino</span>
                      {dayKey}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2 className="font-display text-xl uppercase text-white tracking-wide group-hover:text-gold-300 transition-colors leading-snug">
                        {wData?.title || `Treino ${dayKey}`}
                      </h2>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {wData?.exercises?.length || 0} exercícios • Foco principal
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ) : selectedWorkoutDay === 'ALL' ? (
          <div className="space-y-6 animate-fade-in">
            <div>
              <p className="text-[12px] uppercase tracking-[0.2em] text-gold-400 font-bold">Visão Geral</p>
              <h1 className="mt-1 font-display text-2xl uppercase">
                Todas as Fichas ({activeDays.join(' / ')})
              </h1>
              <p className="text-xs text-zinc-400 mt-1">Lista completa com os blocos conjugados organizados.</p>
            </div>

            <div className="space-y-5">
              {activeDays.map((dKey) => {
                const wData = workouts[dKey]
                const exList = wData?.exercises || []
                
                const allOrdered = exList
                const blocksForDay = getStructuredBlocks(allOrdered)

                return (
                  <div 
                    key={dKey} 
                    className="rounded-2xl border border-gold-400/30 bg-ink-900 p-4 shadow-xl space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-400 text-ink-950 font-display text-xl font-black shadow-md">
                          {dKey}
                        </div>
                        <div>
                          <h2 className="font-display text-xl uppercase text-white tracking-wider leading-none">
                            {wData?.title || `Treino ${dKey}`}
                          </h2>
                          {wData?.focus && (
                            <p className="text-[10px] uppercase font-bold text-gold-400/80 mt-1">
                              {wData.focus}
                            </p>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedObs({ 
                          title: `Treino ${dKey} - ${wData?.title || ''}`, 
                          notes: wData?.focus ? `Foco: ${wData.focus}` : 'Siga a ordem das séries e repetições indicadas.' 
                        })}
                        className="rounded-lg bg-gold-400/10 border border-gold-400/40 px-2.5 py-1 text-[10px] font-bold uppercase text-gold-300 hover:bg-gold-400 hover:text-ink-950 transition"
                      >
                        OBS
                      </button>
                    </div>

                    {blocksForDay.length === 0 ? (
                      <p className="text-xs text-zinc-500 italic py-2 text-center">
                        Nenhum exercício no Treino {dKey}.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {blocksForDay.map((block, bIdx) => {
                          if (block.type === 'group') {
                            return (
                              <div key={`all-block-${bIdx}`} className="rounded-2xl border-2 border-gold-400 bg-ink-950/80 p-3 space-y-2.5">
                                <div className="flex items-center justify-between border-b border-gold-400/30 pb-2">
                                  <div className="flex items-center gap-1.5 text-gold-400 font-bold text-xs uppercase tracking-wider">
                                    <Link2 size={15} />
                                    <span>{block.groupName}</span>
                                  </div>
                                  <span className="text-[9px] font-bold uppercase bg-gold-400/20 text-gold-300 px-2 py-0.5 rounded border border-gold-400/30">
                                    Conjugado
                                  </span>
                                </div>
                                <div className="space-y-2">
                                  {block.exercises.map((exercise, eIdx) => {
                                    const videoId = youtubeId(exercise.video)
                                    return (
                                      <div key={exercise.id || eIdx} className="flex items-center gap-3 rounded-xl border border-white/5 bg-ink-800 p-2">
                                        <div className="h-14 w-14 shrink-0 rounded-lg overflow-hidden border border-gold-400/40 bg-black relative">
                                          {exercise.video ? (
                                            <button
                                              type="button"
                                              onClick={() => openVideo(exercise)}
                                              className="h-full w-full relative flex items-center justify-center group"
                                            >
                                              {videoId ? (
                                                <img loading="lazy"
                                                  src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                                                  alt={exercise.name}
                                                  className="h-full w-full object-cover opacity-75 group-hover:scale-105 transition"
                                                />
                                              ) : (
                                                <div className="bg-ink-700 h-full w-full flex items-center justify-center text-gold-400">
                                                  <Play size={14} />
                                                </div>
                                              )}
                                              <div className="absolute inset-0 bg-black/30" />
                                              <div className="absolute flex h-6 w-6 items-center justify-center rounded-full bg-gold-400 text-ink-950 shadow-md">
                                                <Play size={12} fill="currentColor" className="ml-0.5" />
                                              </div>
                                            </button>
                                          ) : (
                                            <div className="h-full w-full flex items-center justify-center text-zinc-600 bg-ink-950">
                                              <Dumbbell size={16} />
                                            </div>
                                          )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                          <h3 className="font-display text-sm uppercase text-white tracking-wide truncate">
                                            {exercise.name}
                                          </h3>
                                          <p className="font-display text-xs text-gold-400 font-extrabold mt-0.5">
                                            {exercise.sets || '-'} séries <span className="text-zinc-500 font-normal">/</span> {exercise.reps || '-'} rep
                                          </p>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )
                          } else {
                            const exercise = block.exercise
                            const videoId = youtubeId(exercise.video)
                            return (
                              <div key={exercise.id || bIdx} className="flex items-center gap-3.5 rounded-xl border border-white/5 bg-ink-800 p-2.5">
                                <div className="h-16 w-16 shrink-0 rounded-lg overflow-hidden border border-gold-400/40 bg-black relative">
                                  {exercise.video ? (
                                    <button
                                      type="button"
                                      onClick={() => openVideo(exercise)}
                                      className="h-full w-full relative flex items-center justify-center group"
                                    >
                                      {videoId ? (
                                        <img loading="lazy"
                                          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                                          alt={exercise.name}
                                          className="h-full w-full object-cover opacity-75 group-hover:scale-105 transition"
                                        />
                                      ) : (
                                        <div className="bg-ink-700 h-full w-full flex items-center justify-center text-gold-400">
                                          <Play size={16} />
                                        </div>
                                      )}
                                      <div className="absolute inset-0 bg-black/30" />
                                      <div className="absolute flex h-7 w-7 items-center justify-center rounded-full bg-gold-400 text-ink-950 shadow-md">
                                        <Play size={14} fill="currentColor" className="ml-0.5" />
                                      </div>
                                    </button>
                                  ) : (
                                    <div className="h-full w-full flex items-center justify-center text-zinc-600 bg-ink-950">
                                      <Dumbbell size={18} />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <h3 className="font-display text-base uppercase text-white tracking-wide truncate">
                                    {exercise.name}
                                  </h3>
                                  <p className="font-display text-sm text-gold-400 font-extrabold mt-0.5">
                                    {exercise.sets || '-'} <span className="text-zinc-500 font-normal">/</span> {exercise.reps || '-'}
                                  </p>
                                </div>
                              </div>
                            )
                          }
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        ) : showFinishedScreen ? (
          <div className="py-8 text-center space-y-6 animate-fade-in">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-gold-400 to-gold-600 text-ink-950 shadow-2xl shadow-gold-400/30">
              <Trophy size={48} />
            </div>
            <div>
              <p className="text-xs uppercase font-bold tracking-widest text-gold-400">Missão Cumprida</p>
              <h2 className="font-display text-3xl uppercase tracking-wide mt-1">Treino Concluído!</h2>
              <p className="text-sm text-zinc-300 mt-2">Você completou {completedCount} de {totalExercises} exercícios com sucesso.</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-ink-900 p-5 max-w-xs mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Tempo Total:</span>
                <span className="font-display text-xl text-gold-400 font-bold">{formatSessionTime(sessionSeconds)}</span>
              </div>
              <div className="flex items-center justify-between border-t border-white/5 pt-3">
                <span className="text-xs text-zinc-400 uppercase tracking-wider">Aproveitamento:</span>
                <span className="font-display text-xl text-emerald-400 font-bold">{progressPercent}%</span>
              </div>
            </div>
            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={sendWhatsAppFeedback}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-4 text-xs font-bold uppercase tracking-wider text-ink-950 transition hover:bg-emerald-500 shadow-xl"
              >
                <MessageCircle size={18} fill="currentColor" />
                Enviar Feedback e Cargas ao Professor
              </button>
              <button
                type="button"
                onClick={() => {
                  setInWorkoutMode(false)
                  setShowFinishedScreen(false)
                }}
                className="w-full rounded-2xl border border-white/20 bg-ink-800 py-3.5 text-xs font-bold uppercase tracking-wider text-zinc-300 transition hover:bg-ink-700"
              >
                Voltar aos Treinos
              </button>
            </div>
          </div>
        ) : !inWorkoutMode ? (
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[12px] uppercase tracking-[0.2em] text-gold-400 font-bold">
                {workout.focus || `Treino ${currentDay}`}
              </p>
              <span className="text-xs font-bold text-zinc-400">
                {completedCount} de {totalExercises} concluídos
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl uppercase">
              {workout.title} ({currentDay})
            </h1>
            <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-ink-800 border border-white/5">
              <div
                className="h-full bg-gold-400 transition-all duration-300 shadow-sm shadow-gold-400/50"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <button
              type="button"
              onClick={startWorkoutSession}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-gold-500 to-gold-400 py-4 text-sm font-extrabold uppercase tracking-wider text-ink-950 transition hover:from-gold-400 hover:to-gold-300 shadow-xl shadow-gold-400/20 active:scale-[0.99]"
            >
              <FlameKindling size={20} />
              🔥 Iniciar Modo Treino Imersivo
            </button>
            <button
              type="button"
              onClick={sendWhatsAppFeedback}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600/20 border border-emerald-500/40 py-3.5 text-xs font-bold uppercase tracking-wider text-emerald-400 transition hover:bg-emerald-600/30 shadow-lg"
            >
              <MessageCircle size={18} />
              Enviar cargas e feedback no WhatsApp
            </button>
            <div className="mt-5 space-y-4">
              {structuredExercises.map((block, bIndex) => {
                if (block.type === 'group') {
                  return (
                    <div 
                      key={`block-${block.groupName}-${bIndex}`}
                      className="rounded-3xl border-2 border-gold-400 bg-ink-900/90 p-4 shadow-xl shadow-gold-400/10 space-y-4"
                    >
                      <div className="flex items-center justify-between border-b border-gold-400/30 pb-2.5">
                        <div className="flex items-center gap-2 text-gold-400">
                          <Link2 size={18} />
                          <h3 className="font-display text-lg uppercase tracking-wider font-extrabold text-gold-300">
                            {block.groupName}
                          </h3>
                        </div>
                        <span className="rounded-full bg-gold-400/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-gold-400 border border-gold-400/30">
                          Conjugado
                        </span>
                      </div>
                      <div className="space-y-3.5">
                        {block.exercises.map((exercise, indexInGroup) => {
                          const videoId = youtubeId(exercise.video)
                          const totalSets = parseInt(exercise.sets) || 1
                          const doneSets = exerciseProgress[exercise.id] || 0
                          const isAllDone = doneSets >= totalSets
                          return (
                            <article
                              key={exercise.id || `group-ex-${indexInGroup}`}
                              className={`rounded-2xl border p-3.5 relative transition-all duration-200 ${
                                isAllDone
                                  ? 'bg-ink-950/40 border-emerald-500/30 opacity-75'
                                  : 'bg-ink-800 border-white/15'
                              }`}
                            >
                              <div className="mb-2.5">
                                <p className="text-[10px] uppercase tracking-[0.18em] text-zinc-400 font-semibold">
                                  Exercício {indexInGroup + 1} do bloco
                                </p>
                                <h2 className={`mt-0.5 font-display text-xl uppercase leading-tight ${isAllDone ? 'line-through text-zinc-400' : 'text-white font-extrabold tracking-wide'}`}>
                                  {exercise.name}
                                </h2>
                              </div>
                              <div className="flex items-stretch gap-3 mb-3">
                                <div className="w-28 shrink-0 flex flex-col">
                                  {exercise.video ? (
                                    <button
                                      type="button"
                                      onClick={() => openVideo(exercise)}
                                      className="group relative h-full min-h-[130px] w-full overflow-hidden rounded-xl border border-gold-400/40 bg-ink-700 text-left transition hover:border-gold-400 flex items-center justify-center shadow-md"
                                    >
                                      {videoId ? (
                                        <>
                                          <img loading="lazy"
                                            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                                            alt={exercise.name}
                                            className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                          />
                                          <div className="absolute inset-0 bg-black/40 transition group-hover:bg-black/50" />
                                          <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-gold-400 text-ink-950 shadow-lg">
                                            <Play size={20} fill="currentColor" className="ml-0.5" />
                                          </div>
                                        </>
                                      ) : (
                                        <div className="flex flex-col items-center justify-center p-2 text-gold-300 text-center">
                                          <ExternalLink size={18} className="mb-1" />
                                          <span className="text-[10px] uppercase font-bold">Vídeo</span>
                                        </div>
                                      )}
                                    </button>
                                  ) : (
                                    <div className="flex h-full min-h-[130px] w-full items-center justify-center rounded-xl border border-white/10 bg-ink-900/50 text-zinc-600">
                                      <Play size={22} className="opacity-20" />
                                    </div>
                                  )}
                                </div>
                                <div className="flex-1 min-w-0 flex flex-col gap-2">
                                  <div className="grid grid-cols-2 gap-2">
                                    <div className="rounded-xl bg-ink-700 p-2 text-center border border-white/5 flex flex-col justify-center">
                                      <p className="text-[9px] uppercase tracking-widest text-zinc-400 font-bold">Séries</p>
                                      <p className="font-display text-lg text-gold-400 font-extrabold mt-0.5">{exercise.sets}</p>
                                    </div>
                                    <div className="rounded-xl bg-ink-700 p-2 text-center border border-white/5 flex flex-col justify-center">
                                      <p className="text-[9px] uppercase tracking-widest text-zinc-400 font-bold">Repetições</p>
                                      <p className="font-display text-lg text-gold-400 font-extrabold mt-0.5">{exercise.reps}</p>
                                    </div>
                                  </div>
                                  {exercise.notes ? (
                                    <div 
                                      onClick={() => setSelectedObs({ title: exercise.name, notes: exercise.notes })}
                                      className="flex items-start gap-1.5 rounded-xl bg-gold-400/10 border border-gold-400/25 p-2 text-[11px] leading-snug text-zinc-200 flex-1 cursor-pointer transition hover:bg-gold-400/20 active:scale-[0.99]"
                                      title="Toque para ler a observação completa"
                                    >
                                      <Lightbulb size={13} className="text-gold-400 shrink-0 mt-0.5" />
                                      <span className="line-clamp-2">{exercise.notes}</span>
                                    </div>
                                  ) : (
                                    <div className="flex-1 rounded-xl border border-dashed border-white/5 bg-ink-900/20 p-2 flex items-center justify-center text-[10px] text-zinc-600 uppercase">
                                      Sem observações
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="pt-2.5 border-t border-white/10 space-y-1.5">
                                <div className="flex items-center justify-center text-[10px] uppercase tracking-wider text-zinc-400 font-bold gap-1">
                                  <span>Séries ({doneSets}/{totalSets})</span>
                                  {isAllDone && <span className="text-emerald-400 font-extrabold ml-1">✓ Concluído</span>}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {Array.from({ length: totalSets }).map((_, sIdx) => {
                                    const isDone = sIdx < doneSets
                                    return (
                                      <button
                                        key={sIdx}
                                        type="button"
                                        onClick={() => handleSetClick(exercise, sIdx)}
                                        className={`flex-1 py-2 rounded-xl border text-xs font-display font-extrabold uppercase transition-all flex items-center justify-center gap-1 ${
                                          isDone
                                            ? 'bg-emerald-500 text-ink-950 border-emerald-400 shadow-md'
                                            : 'bg-ink-700 text-zinc-300 border-white/10 hover:border-gold-400/50 hover:text-gold-300'
                                        }`}
                                      >
                                        {!isDone && getSetIcon(sIdx)}
                                        <span>S{sIdx + 1}</span>
                                        {isDone && <CheckCircle2 size={13} />}
                                      </button>
                                    )
                                  })}
                                </div>
                              </div>
                            </article>
                          )
                        })}
                      </div>
                    </div>
                  )
                } else {
                  const exercise = block.exercise
                  const videoId = youtubeId(exercise.video)
                  const totalSets = parseInt(exercise.sets) || 1
                  const doneSets = exerciseProgress[exercise.id] || 0
                  const isAllDone = doneSets >= totalSets
                  return (
                    <article
                      key={exercise.id || `single-${bIndex}`}
                      className={`rounded-2xl border p-4 relative transition-all duration-200 ${
                        isAllDone
                          ? 'bg-ink-900/40 border-emerald-500/30 opacity-75'
                          : 'bg-ink-800 border-white/10'
                      }`}
                    >
                      <div className="mb-3.5">
                        <p className="text-[11px] uppercase tracking-[0.18em] text-zinc-400 font-semibold">
                          Exercício
                        </p>
                        <h2 className={`mt-1 font-display text-2xl uppercase leading-tight ${isAllDone ? 'line-through text-zinc-400' : 'text-white font-extrabold tracking-wide'}`}>
                          {exercise.name}
                        </h2>
                      </div>
                      <div className="flex items-stretch gap-3.5 mb-3.5">
                        <div className="w-32 shrink-0 flex flex-col">
                          {exercise.video ? (
                            <button
                              type="button"
                              onClick={() => openVideo(exercise)}
                              className="group relative h-full min-h-[148px] w-full overflow-hidden rounded-xl border-2 border-gold-400/40 bg-ink-700 text-left transition hover:border-gold-400 flex items-center justify-center shadow-md"
                            >
                              {videoId ? (
                                <>
                                  <img
                                    src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                                    alt={exercise.name}
                                    className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                  />
                                  <div className="absolute inset-0 bg-black/40 transition group-hover:bg-black/50" />
                                  <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-gold-400 text-ink-950 shadow-lg">
                                    <Play size={24} fill="currentColor" className="ml-0.5" />
                                  </div>
                                </>
                              ) : (
                                <div className="flex flex-col items-center justify-center p-2 text-gold-300 text-center">
                                  <ExternalLink size={20} className="mb-1" />
                                  <span className="text-[11px] uppercase font-bold">Vídeo</span>
                                </div>
                              )}
                            </button>
                          ) : (
                            <div className="flex h-full min-h-[148px] w-full items-center justify-center rounded-xl border border-white/10 bg-ink-900/50 text-zinc-600">
                              <Play size={24} className="opacity-20" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col gap-2.5">
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="rounded-xl bg-ink-700 p-2.5 text-center border border-white/5 flex flex-col justify-center">
                              <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Séries</p>
                              <p className="font-display text-xl text-gold-400 font-extrabold mt-0.5">{exercise.sets}</p>
                            </div>
                            <div className="rounded-xl bg-ink-700 p-2.5 text-center border border-white/5 flex flex-col justify-center">
                              <p className="text-[10px] uppercase tracking-widest text-zinc-400 font-bold">Repetições</p>
                              <p className="font-display text-xl text-gold-400 font-extrabold mt-0.5">{exercise.reps}</p>
                            </div>
                          </div>
                          {exercise.notes ? (
                            <div 
                              onClick={() => setSelectedObs({ title: exercise.name, notes: exercise.notes })}
                              className="flex items-start gap-1.5 rounded-xl bg-gold-400/10 border border-gold-400/25 p-2.5 text-[11px] leading-snug text-zinc-200 flex-1 cursor-pointer transition hover:bg-gold-400/20 active:scale-[0.99]"
                              title="Toque para ler a observação completa"
                            >
                              <Lightbulb size={14} className="text-gold-400 shrink-0 mt-0.5" />
                              <span className="line-clamp-3">{exercise.notes}</span>
                            </div>
                          ) : (
                            <div className="flex-1 rounded-xl border border-dashed border-white/5 bg-ink-900/20 p-2 flex items-center justify-center text-[10px] text-zinc-600 uppercase tracking-wider">
                              Sem observações
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="pt-3 border-t border-white/10 space-y-2">
                        <div className="flex items-center justify-center text-[11px] uppercase tracking-wider text-zinc-400 font-bold gap-1 text-center">
                          <span>Progresso das Séries</span>
                          <span className="text-gold-400 font-extrabold">({doneSets}/{totalSets})</span>
                          {isAllDone && <span className="text-emerald-400 font-extrabold flex items-center gap-1 ml-1">• Concluído <CheckCircle2 size={13} /></span>}
                        </div>
                        <div className="flex items-center gap-2">
                          {Array.from({ length: totalSets }).map((_, sIdx) => {
                            const isDone = sIdx < doneSets
                            return (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => handleSetClick(exercise, sIdx)}
                                className={`flex-1 py-2.5 rounded-xl border text-xs font-display font-extrabold uppercase transition-all flex items-center justify-center gap-1.5 ${
                                  isDone
                                    ? 'bg-emerald-500 text-ink-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                                    : 'bg-ink-700 text-zinc-300 border-white/10 hover:border-gold-400/50 hover:text-gold-300'
                                }`}
                              >
                                {!isDone && getSetIcon(sIdx)}
                                <span>S{sIdx + 1}</span>
                                {isDone && <CheckCircle2 size={14} />}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    </article>
                  )
                }
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center justify-between rounded-2xl bg-ink-900 border border-gold-400/40 p-3.5">
              <div className="flex items-center gap-2">
                <Timer size={18} className="text-gold-400 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-zinc-300">Tempo:</span>
                <span className="font-display text-lg text-gold-400 font-bold">{formatSessionTime(sessionSeconds)}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSessionPaused(!sessionPaused)}
                  className="rounded-lg border border-white/10 bg-ink-800 px-2.5 py-1.5 text-[11px] font-bold text-zinc-300 hover:text-white"
                >
                  {sessionPaused ? 'Continuar' : 'Pausar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInWorkoutMode(false)
                    stopTimer()
                  }}
                  className="rounded-lg border border-red-500/30 bg-red-500/20 px-2.5 py-1.5 text-[11px] font-bold text-red-300"
                >
                  Sair
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs font-bold text-zinc-400 px-1">
              <span>Bloco {workoutActiveIndex + 1} de {structuredExercises.length}</span>
              <span className="text-gold-400">{progressPercent}% concluído</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink-800 border border-white/5">
              <div
                className="h-full bg-gold-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {(() => {
              const currentBlock = structuredExercises[workoutActiveIndex]
              if (!currentBlock) return null
              if (currentBlock.type === 'group') {
                return (
                  <div className="rounded-3xl border-2 border-gold-400 bg-ink-900 p-5 shadow-2xl space-y-5">
                    <div className="flex items-center justify-between border-b border-gold-400/30 pb-3">
                      <div className="flex items-center gap-2 text-gold-400">
                        <Link2 size={20} />
                        <h2 className="font-display text-xl uppercase tracking-wider font-extrabold text-gold-300">
                          {currentBlock.groupName}
                        </h2>
                      </div>
                      <span className="rounded-full bg-gold-400/20 px-3 py-1 text-xs font-bold uppercase tracking-widest text-gold-400 border border-gold-400/30">
                        Treino Conjugado
                      </span>
                    </div>
                    <div className="space-y-5">
                      {currentBlock.exercises.map((exercise, idx) => {
                        const videoId = youtubeId(exercise.video)
                        const totalSets = parseInt(exercise.sets) || 1
                        const doneSets = exerciseProgress[exercise.id] || 0
                        const isAllDone = doneSets >= totalSets
                        return (
                          <div key={exercise.id || idx} className="rounded-2xl border border-white/15 bg-ink-800 p-4 space-y-3">
                            <div>
                              <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">
                                Exercício {idx + 1} do bloco
                              </p>
                              <h3 className="font-display text-xl uppercase text-white tracking-wide mt-0.5">
                                {exercise.name}
                              </h3>
                            </div>
                            {exercise.video && (
                              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-gold-400/30 bg-black">
                                {videoId ? (
                                  <button
                                    type="button"
                                    onClick={() => openVideo(exercise)}
                                    className="group relative h-full w-full flex items-center justify-center"
                                  >
                                    <img loading="lazy"
                                      src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                                      alt={exercise.name}
                                      className="absolute inset-0 h-full w-full object-cover opacity-80 group-hover:scale-105 transition"
                                    />
                                    <div className="absolute inset-0 bg-black/40" />
                                    <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-gold-400 text-ink-950 shadow-xl">
                                      <Play size={24} fill="currentColor" className="ml-0.5" />
                                    </div>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => openVideo(exercise)}
                                    className="h-full w-full flex items-center justify-center text-gold-400 text-xs uppercase font-bold"
                                  >
                                    <ExternalLink size={18} className="mr-2" /> Assistir Vídeo
                                  </button>
                                )}
                              </div>
                            )}
                            <div className="grid grid-cols-2 gap-2.5">
                              <div className="rounded-xl bg-ink-700 p-2.5 text-center border border-white/5">
                                <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-bold">Séries</p>
                                <p className="font-display text-xl text-gold-400 font-extrabold mt-0.5">{exercise.sets}</p>
                              </div>
                              <div className="rounded-xl bg-ink-700 p-2.5 text-center border border-white/5">
                                <p className="text-[9px] uppercase tracking-wider text-zinc-400 font-bold">Repetições</p>
                                <p className="font-display text-xl text-gold-400 font-extrabold mt-0.5">{exercise.reps}</p>
                              </div>
                            </div>
                            {exercise.notes && (
                              <div className="rounded-xl bg-gold-400/10 border border-gold-400/25 p-2.5 text-xs text-zinc-200">
                                <div className="flex items-center gap-1.5 text-gold-400 font-bold uppercase text-[10px] tracking-wider mb-1">
                                  <Lightbulb size={13} /> Execução
                                </div>
                                <p>{exercise.notes}</p>
                              </div>
                            )}
                            <div className="space-y-1.5 pt-1">
                              <div className="flex items-center justify-center text-[11px] font-bold uppercase text-zinc-400 gap-1">
                                <span>Séries ({doneSets}/{totalSets})</span>
                                {isAllDone && <span className="text-emerald-400 ml-1">✓ Feito</span>}
                              </div>
                              <div className="flex items-center gap-1.5">
                                {Array.from({ length: totalSets }).map((_, sIdx) => {
                                  const isDone = sIdx < doneSets
                                  return (
                                    <button
                                      key={sIdx}
                                      type="button"
                                      onClick={() => handleSetClick(exercise, sIdx)}
                                      className={`flex-1 py-2.5 rounded-xl border text-xs font-display font-extrabold uppercase transition-all flex items-center justify-center gap-1 ${
                                        isDone
                                          ? 'bg-emerald-500 text-ink-950 border-emerald-400 shadow-md'
                                          : 'bg-ink-700 text-gold-300 border-gold-400/40 hover:bg-gold-400 hover:text-ink-950'
                                      }`}
                                    >
                                      {!isDone && getSetIcon(sIdx)}
                                      <span>S{sIdx + 1}</span>
                                      {isDone && <CheckCircle2 size={14} />}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                      <button
                        type="button"
                        disabled={workoutActiveIndex === 0}
                        onClick={() => {
                          setWorkoutActiveIndex((prev) => Math.max(0, prev - 1))
                          setActiveRestMenu(false)
                        }}
                        className="flex items-center gap-1 rounded-xl border border-white/10 bg-ink-800 px-4 py-2.5 text-xs font-bold text-zinc-300 disabled:opacity-30 hover:border-gold-400/40 transition"
                      >
                        <ChevronLeft size={16} /> Anterior
                      </button>
                      {workoutActiveIndex < structuredExercises.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setWorkoutActiveIndex((prev) => Math.min(structuredExercises.length - 1, prev + 1))
                            setActiveRestMenu(false)
                          }}
                          className="flex items-center gap-1 rounded-xl bg-gold-400 px-5 py-2.5 text-xs font-bold uppercase text-ink-950 hover:bg-gold-300 transition shadow-md"
                        >
                          Próximo Bloco <ChevronRight size={16} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowFinishedScreen(true)}
                          className="flex items-center gap-1 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold uppercase text-ink-950 hover:bg-emerald-400 transition shadow-md animate-pulse"
                        >
                          Finalizar Treino <Trophy size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              } else {
                const exercise = currentBlock.exercise
                const videoId = youtubeId(exercise.video)
                const totalSets = parseInt(exercise.sets) || 1
                const doneSets = exerciseProgress[exercise.id] || 0
                const isAllDone = doneSets >= totalSets
                return (
                  <div className="rounded-2xl border border-gold-400/50 bg-ink-900 p-5 shadow-2xl space-y-4">
                    <div>
                      <h2 className="font-display text-2xl uppercase tracking-wide text-white">
                        {exercise.name}
                      </h2>
                    </div>
                    {exercise.video && (
                      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-gold-400/30 bg-black">
                        {videoId ? (
                          <button
                            type="button"
                            onClick={() => openVideo(exercise)}
                            className="group relative h-full w-full flex items-center justify-center"
                          >
                            <img
                              src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                              alt={exercise.name}
                              className="absolute inset-0 h-full w-full object-cover opacity-80 group-hover:scale-105 transition"
                            />
                            <div className="absolute inset-0 bg-black/40" />
                            <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-gold-400 text-ink-950 shadow-xl">
                              <Play size={28} fill="currentColor" className="ml-1" />
                            </div>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openVideo(exercise)}
                            className="h-full w-full flex items-center justify-center text-gold-400 text-xs uppercase font-bold"
                          >
                            <ExternalLink size={20} className="mr-2" /> Assistir Vídeo
                          </button>
                        )}
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-ink-800 p-3 text-center border border-white/5">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">Séries</p>
                        <p className="font-display text-2xl text-gold-400 font-extrabold mt-0.5">{exercise.sets}</p>
                      </div>
                      <div className="rounded-xl bg-ink-800 p-3 text-center border border-white/5">
                        <p className="text-[10px] uppercase tracking-wider text-zinc-400 font-bold">Repetições</p>
                        <p className="font-display text-2xl text-gold-400 font-extrabold mt-0.5">{exercise.reps}</p>
                      </div>
                    </div>
                    {exercise.notes && (
                      <div className="rounded-xl bg-gold-400/10 border border-gold-400/25 p-3 text-xs leading-relaxed text-zinc-200">
                        <div className="flex items-center gap-1.5 text-gold-400 font-bold uppercase text-[10px] tracking-wider mb-1">
                          <Lightbulb size={14} /> Foco / Execução
                        </div>
                        <p>{exercise.notes}</p>
                      </div>
                    )}
                    <div className="space-y-2 pt-2">
                      <div className="flex items-center justify-center text-xs font-bold uppercase tracking-wider text-zinc-400 gap-1 text-center">
                        <span>Progresso das Séries</span>
                        <span className="text-gold-400">({doneSets}/{totalSets})</span>
                        {isAllDone && <span className="text-emerald-400 font-extrabold ml-1">• Completo ✓</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        {Array.from({ length: totalSets }).map((_, sIdx) => {
                          const isDone = sIdx < doneSets
                          return (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => handleSetClick(exercise, sIdx)}
                              className={`flex-1 py-3 rounded-xl border text-sm font-display font-extrabold uppercase transition-all flex items-center justify-center gap-1.5 ${
                                isDone
                                  ? 'bg-emerald-500 text-ink-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
                                  : 'bg-ink-800 text-gold-300 border-gold-400/40 hover:bg-gold-400 hover:text-ink-950'
                              }`}
                            >
                              {!isDone && getSetIcon(sIdx)}
                              <span>Série {sIdx + 1}</span>
                              {isDone && <CheckCircle2 size={16} />}
                            </button>
                          )
                        })}
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                      <button
                        type="button"
                        disabled={workoutActiveIndex === 0}
                        onClick={() => {
                          setWorkoutActiveIndex((prev) => Math.max(0, prev - 1))
                          setActiveRestMenu(false)
                        }}
                        className="flex items-center gap-1 rounded-xl border border-white/10 bg-ink-800 px-4 py-2.5 text-xs font-bold text-zinc-300 disabled:opacity-30 hover:border-gold-400/40 transition"
                      >
                        <ChevronLeft size={16} /> Anterior
                      </button>
                      {workoutActiveIndex < structuredExercises.length - 1 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setWorkoutActiveIndex((prev) => Math.min(structuredExercises.length - 1, prev + 1))
                            setActiveRestMenu(false)
                          }}
                          className="flex items-center gap-1 rounded-xl bg-gold-400 px-5 py-2.5 text-xs font-bold uppercase text-ink-950 hover:bg-gold-300 transition shadow-md"
                        >
                          Próximo <ChevronRight size={16} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowFinishedScreen(true)}
                          className="flex items-center gap-1 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-extrabold uppercase text-ink-950 hover:bg-emerald-400 transition shadow-md animate-pulse"
                        >
                          Finalizar Treino <Trophy size={16} />
                        </button>
                      )}
                    </div>
                  </div>
                )
              }
            })()}
          </div>
        )}
      </main>

      {/* BARRA DE NAVEGAÇÃO INFERIOR FIXA */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-ink-950/95 border-t border-white/10 backdrop-blur-md px-1 py-2 pb-safe shadow-2xl">
        <div className="max-w-md mx-auto flex items-center justify-around">
          
          {/* 1. Início / Home */}
          <button
            type="button"
            onClick={() => {
              setSelectedWorkoutDay(null)
              setShowFinishedScreen(false)
              setInWorkoutMode(false)
              setActiveRestMenu(false)
            }}
            className={`flex flex-1 flex-col items-center justify-center py-1 rounded-xl transition ${
              !selectedWorkoutDay ? 'text-gold-400 font-bold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Home size={18} />
            <span className="text-[10px] uppercase mt-1 tracking-wider leading-none">Início</span>
          </button>

          {/* 2. Treinos (Abre Visão Geral / Todos os Exercícios) */}
          <button
            type="button"
            onClick={() => {
              setSelectedWorkoutDay('ALL')
              setShowFinishedScreen(false)
              setInWorkoutMode(false)
              setActiveRestMenu(false)
            }}
            className={`flex flex-1 flex-col items-center justify-center py-1 rounded-xl transition ${
              selectedWorkoutDay === 'ALL' ? 'text-gold-400 font-bold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Dumbbell size={18} />
            <span className="text-[10px] uppercase mt-1 tracking-wider leading-none">Treinos</span>
          </button>

          {/* 3. Timer / Descanso */}
          <button
            type="button"
            onClick={() => {
              if (timerActive) {
                stopTimer()
              } else {
                setActiveRestMenu(!activeRestMenu)
              }
            }}
            className={`flex flex-1 flex-col items-center justify-center py-1 rounded-xl transition ${
              timerActive ? 'text-gold-400 animate-pulse font-bold' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Timer size={18} />
            <span className="text-[10px] uppercase mt-1 tracking-wider leading-none truncate max-w-[50px] text-center">
              {timerActive ? `${timerSeconds}s` : 'Timer'}
            </span>
          </button>

          {/* 4. Evolução / Avaliação */}
          <button
            type="button"
            onClick={() => setIsEvaluationOpen(true)}
            className="flex flex-1 flex-col items-center justify-center py-1 rounded-xl text-zinc-400 hover:text-white transition"
          >
            <Activity size={18} />
            <span className="text-[10px] uppercase mt-1 tracking-wider leading-none">Evolução</span>
          </button>

          {/* 5. Mensagens (WhatsApp Direto) */}
          <button
            type="button"
            onClick={sendRealtimeDoubt}
            className="flex flex-1 flex-col items-center justify-center py-1 rounded-xl text-emerald-400 hover:text-emerald-300 transition"
          >
            <MessageCircle size={18} />
            <span className="text-[10px] uppercase mt-1 tracking-wider leading-none">Zap</span>
          </button>

          {/* 6. Atualizar (Aparece apenas quando houver atualização disponível) */}
          {updateAvailable && (
            <button
              type="button"
              onClick={handleApplyUpdate}
              disabled={loadingUpdate}
              className="relative flex flex-1 flex-col items-center justify-center py-1 rounded-xl text-gold-400 font-bold animate-pulse transition"
              title="Baixar novo treino"
            >
              <span className="absolute top-0 right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-gold-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-gold-500"></span>
              </span>
              <Sparkles size={18} className="text-gold-400" />
              <span className="text-[10px] uppercase mt-1 tracking-wider leading-none text-gold-300">
                {loadingUpdate ? 'Baixando' : 'Atualizar'}
              </span>
            </button>
          )}

          {/* 7. Sair */}
          <button
            type="button"
            onClick={exit}
            className="flex flex-1 flex-col items-center justify-center py-1 rounded-xl text-zinc-400 hover:text-red-400 transition"
            title="Sair da conta"
          >
            <LogOut size={18} />
            <span className="text-[10px] uppercase mt-1 tracking-wider leading-none">Sair</span>
          </button>

        </div>
      </nav>

      {/* Menu Seletor de Tempo (Flutuando acima da barra) */}
      {activeRestMenu && !timerActive && (
        <div className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 rounded-2xl border border-gold-400/50 bg-ink-900/95 p-2 shadow-2xl backdrop-blur animate-fade-in">
          {[30, 45, 60, 90].map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => startTimer(sec)}
              className="rounded-xl border border-gold-400/30 bg-ink-800 px-3 py-1.5 text-xs font-bold text-gold-300 hover:bg-gold-400 hover:text-ink-950 transition"
            >
              {sec}s
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveRestMenu(false)}
            className="rounded-xl bg-white/10 p-1.5 text-zinc-300 hover:text-white transition"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {showUpdatePassword && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
          <form onSubmit={submitApplyUpdate} className="w-full max-w-sm rounded-3xl border border-gold-400/40 bg-ink-900 p-6 shadow-2xl text-white">
            <h3 className="font-display text-xl uppercase">Atualizar treino</h3>
            <p className="mt-2 text-sm text-zinc-300">Confirme sua senha para baixar a nova planilha.</p>
            <label className="mt-5 block text-xs uppercase tracking-[0.18em] text-gold-400">
              Senha
              <input
                type="password"
                autoComplete="current-password"
                value={updatePassword}
                onChange={(e) => setUpdatePassword(e.target.value)}
                className="mt-2 w-full rounded-xl border border-white/15 bg-ink-800 px-4 py-3 text-base text-white outline-none focus:border-gold-400/50"
                autoFocus
              />
            </label>
            {updateError && <p className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{updateError}</p>}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setShowUpdatePassword(false)} className="rounded-xl border border-white/15 py-3 text-xs font-bold uppercase text-zinc-300">Cancelar</button>
              <button type="submit" disabled={loadingUpdate || !updatePassword} className="rounded-xl bg-gold-400 py-3 text-xs font-bold uppercase text-ink-950 disabled:opacity-50">{loadingUpdate ? 'Baixando...' : 'Atualizar'}</button>
            </div>
          </form>
        </div>
      )}

      {/* Modais de Avaliação, Vídeos e Observações */}
      {isEvaluationOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsEvaluationOpen(false)
            }
          }}
        >
          <div className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-3xl border border-gold-400/40 bg-ink-900 p-6 shadow-2xl animate-fade-in text-white">
            <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-400/20 text-gold-400 border border-gold-400/30">
                  <Activity size={22} />
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-gold-400 font-bold">Danilo Lopes Consultoria</p>
                  <h3 className="font-display text-xl uppercase tracking-wide">Avaliação Física</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEvaluationOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:text-gold-400 hover:border-gold-400/40 transition"
              >
                <X size={18} />
              </button>
            </div>
            {evaluations.length > 0 && (
              <div className="flex rounded-xl bg-ink-950 p-1 border border-white/10 mb-5">
                <button
                  type="button"
                  onClick={() => setEvalTab('details')}
                  className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition ${
                    evalTab === 'details' ? 'bg-gold-400 text-ink-950 shadow-md' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Ficha Atual / Histórico
                </button>
                <button
                  type="button"
                  onClick={() => setEvalTab('compare')}
                  className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-lg transition flex items-center justify-center gap-1.5 ${
                    evalTab === 'compare' ? 'bg-gold-400 text-ink-950 shadow-md' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <TrendingUp size={14} /> Comparativo
                </button>
              </div>
            )}
            {evaluations.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <Activity size={40} className="mx-auto text-gold-400/40 animate-pulse" />
                <p className="text-sm font-medium text-zinc-300">Nenhuma avaliação física cadastrada.</p>
              </div>
            ) : evalTab === 'details' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between bg-ink-950/60 p-3 rounded-xl border border-white/5">
                  <span className="text-xs text-zinc-400 font-medium">Selecionar Data:</span>
                  <select
                    value={selectedEvaluationId}
                    onChange={(e) => setSelectedEvaluationId(e.target.value)}
                    className="bg-ink-800 border border-gold-400/40 rounded-lg px-3 py-1.5 text-xs text-gold-300 font-bold uppercase focus:outline-none"
                  >
                    {evaluations.map((ev, idx) => {
                      const evKey = evaluationKey(ev, idx)
                      return (
                        <option key={evKey} value={evKey}>
                          {ev.date || `Avaliação ${idx + 1}`}
                        </option>
                      )
                    })}
                  </select>
                </div>
                {(() => {
                  const evShow = evaluations.find((e, index) => evaluationKey(e, index) === selectedEvaluationId) || latestEvaluation
                  if (!evShow) return null
                  return (
                    <div className="space-y-5">
                      <div>
                        <p className="text-xs uppercase font-bold tracking-widest text-gold-400 mb-2.5 flex items-center gap-1.5">
                          <Scale size={14} /> Composição Corporal ({evShow.date})
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl bg-ink-800 p-3 border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Peso Total</p>
                            <p className="font-display text-lg text-white font-bold">{evShow.weight} kg</p>
                          </div>
                          <div className="rounded-xl bg-ink-800 p-3 border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Altura</p>
                            <p className="font-display text-lg text-white font-bold">{formatHeight(evShow.height)}</p>
                          </div>
                          <div className="rounded-xl bg-ink-800 p-3 border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400">% de Gordura (%BF)</p>
                            <p className="font-display text-lg text-gold-400 font-bold">{evShow.fatPercentage}%</p>
                          </div>
                          <div className="rounded-xl bg-ink-800 p-3 border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Massa Magra</p>
                            <p className="font-display text-lg text-emerald-400 font-bold">{evShow.leanMass} kg</p>
                          </div>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs uppercase font-bold tracking-widest text-gold-400 mb-2.5 flex items-center gap-1.5">
                          <Flame size={14} /> Metabolismo & Calorias
                        </p>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="rounded-xl bg-ink-800 p-3 border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Taxa Metabólica Basal (TMB)</p>
                            <p className="font-display text-base text-white font-bold">{evShow.tmb} kcal</p>
                          </div>
                          <div className="rounded-xl bg-ink-800 p-3 border border-white/5">
                            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Gasto Energético Total (GET)</p>
                            <p className="font-display text-base text-gold-400 font-bold">{evShow.get} kcal</p>
                          </div>
                        </div>
                      </div>
                      {evShow.circumferences && (
                        <div>
                          <p className="text-xs uppercase font-bold tracking-widest text-gold-400 mb-2.5 flex items-center gap-1.5">
                            <UserCheck size={14} /> Circunferências (cm)
                          </p>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="rounded-xl bg-ink-800 p-2.5 border border-white/5">
                              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Tórax</p>
                              <p className="font-display text-sm text-white font-bold mt-0.5">{evShow.circumferences.chest} cm</p>
                            </div>
                            <div className="rounded-xl bg-ink-800 p-2.5 border border-white/5">
                              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Braço</p>
                              <p className="font-display text-sm text-white font-bold mt-0.5">{evShow.circumferences.arm} cm</p>
                            </div>
                            <div className="rounded-xl bg-ink-800 p-2.5 border border-white/5">
                              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Cintura</p>
                              <p className="font-display text-sm text-white font-bold mt-0.5">{evShow.circumferences.waist} cm</p>
                            </div>
                            <div className="rounded-xl bg-ink-800 p-2.5 border border-white/5">
                              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Quadril</p>
                              <p className="font-display text-sm text-white font-bold mt-0.5">{evShow.circumferences.hips} cm</p>
                            </div>
                            <div className="rounded-xl bg-ink-800 p-2.5 border border-white/5">
                              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Coxa</p>
                              <p className="font-display text-sm text-white font-bold mt-0.5">{evShow.circumferences.thigh} cm</p>
                            </div>
                            <div className="rounded-xl bg-ink-800 p-2.5 border border-white/5">
                              <p className="text-[9px] uppercase tracking-wider text-zinc-400">Panturrilha</p>
                              <p className="font-display text-sm text-white font-bold mt-0.5">{evShow.circumferences.calf} cm</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-zinc-400">Selecione duas datas para comparar a sua evolução corporal:</p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-gold-400">Data Inicial (Antiga):</label>
                    <select
                      value={compareId1}
                      onChange={(e) => setCompareId1(e.target.value)}
                      className="w-full bg-ink-800 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-bold uppercase focus:outline-none"
                    >
                      {evaluations.map((ev, idx) => {
                        const evKey = evaluationKey(ev, idx)
                        return <option key={evKey} value={evKey}>{ev.date}</option>
                      })}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] uppercase font-bold text-emerald-400">Data Final (Recente):</label>
                    <select
                      value={compareId2}
                      onChange={(e) => setCompareId2(e.target.value)}
                      className="w-full bg-ink-800 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-bold uppercase focus:outline-none"
                    >
                      {evaluations.map((ev, idx) => {
                        const evKey = evaluationKey(ev, idx)
                        return <option key={evKey} value={evKey}>{ev.date}</option>
                      })}
                    </select>
                  </div>
                </div>
                {eval1 && eval2 && (
                  <div className="space-y-3 pt-2">
                    <div className="rounded-2xl bg-ink-950 p-4 border border-gold-400/30 space-y-3">
                      <h4 className="font-display text-sm uppercase text-gold-400 tracking-wide text-center">Resumo da Evolução</h4>
                      
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-zinc-400 uppercase font-bold">Peso Total</span>
                          <div className="flex items-center gap-3">
                            <span className="text-zinc-400">{eval1.weight} kg</span>
                            <span>→</span>
                            <span className="text-white font-bold">{eval2.weight} kg</span>
                            {(() => {
                              const diff = (parseFloat(eval2.weight) - parseFloat(eval1.weight)).toFixed(1)
                              if (diff > 0) return <span className="text-red-400 flex items-center font-bold">+{diff}kg <ArrowUpRight size={14} /></span>
                              if (diff < 0) return <span className="text-emerald-400 flex items-center font-bold">{diff}kg <ArrowDownRight size={14} /></span>
                              return <span className="text-zinc-400 flex items-center">0kg <Minus size={14} /></span>
                            })()}
                          </div>
                        </div>
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-zinc-400 uppercase font-bold">% de Gordura</span>
                          <div className="flex items-center gap-3">
                            <span className="text-zinc-400">{eval1.fatPercentage}%</span>
                            <span>→</span>
                            <span className="text-white font-bold">{eval2.fatPercentage}%</span>
                            {(() => {
                              const diff = (parseFloat(eval2.fatPercentage) - parseFloat(eval1.fatPercentage)).toFixed(1)
                              if (diff > 0) return <span className="text-red-400 flex items-center font-bold">+{diff}% <ArrowUpRight size={14} /></span>
                              if (diff < 0) return <span className="text-emerald-400 flex items-center font-bold">{diff}% <ArrowDownRight size={14} /></span>
                              return <span className="text-zinc-400 flex items-center">0% <Minus size={14} /></span>
                            })()}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-zinc-400 uppercase font-bold">Massa Magra</span>
                          <div className="flex items-center gap-3">
                            <span className="text-zinc-400">{eval1.leanMass} kg</span>
                            <span>→</span>
                            <span className="text-white font-bold">{eval2.leanMass} kg</span>
                            {(() => {
                              const diff = (parseFloat(eval2.leanMass) - parseFloat(eval1.leanMass)).toFixed(1)
                              if (diff > 0) return <span className="text-emerald-400 flex items-center font-bold">+{diff}kg <ArrowUpRight size={14} /></span>
                              if (diff < 0) return <span className="text-red-400 flex items-center font-bold">{diff}kg <ArrowDownRight size={14} /></span>
                              return <span className="text-zinc-400 flex items-center">0kg <Minus size={14} /></span>
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className="mt-6 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => setIsEvaluationOpen(false)}
                className="w-full rounded-xl bg-gold-400 py-3 text-xs font-bold uppercase text-ink-950 transition hover:bg-gold-300 shadow-lg"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedVideo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeVideo()
            }
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="min-w-0 pr-3">
                <p className="text-[10px] uppercase tracking-[0.18em] text-gold-400">Demonstração</p>
                <h3 className="mt-1 truncate font-display text-lg uppercase text-white">{selectedVideo.name}</h3>
              </div>
              <button
                type="button"
                onClick={closeVideo}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 text-zinc-300 transition hover:border-gold-400/40 hover:text-gold-400"
                aria-label="Fechar vídeo"
              >
                <X size={18} />
              </button>
            </div>
            <div className="aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube.com/embed/${selectedVideo.id}?autoplay=1&rel=0`}
                title={selectedVideo.name}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="flex items-center justify-between px-4 py-3">
              <p className="text-xs text-zinc-500">Assista à execução correta do movimento.</p>
              <button
                type="button"
                onClick={closeVideo}
                className="rounded-xl bg-gold-400 px-4 py-2 text-xs font-semibold uppercase text-ink-950 transition hover:bg-gold-300"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedObs && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedObs(null)
            }
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-gold-400/40 bg-ink-900 p-5 shadow-2xl animate-fade-in">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <Lightbulb size={18} className="text-gold-400" />
                <h3 className="font-display text-lg uppercase tracking-wide text-gold-400">{selectedObs.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedObs(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-zinc-300 hover:text-gold-400 hover:border-gold-400/40 transition"
              >
                <X size={16} />
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto pr-1">
              <p className="text-sm leading-relaxed text-zinc-200 whitespace-pre-wrap">{selectedObs.notes}</p>
            </div>
            <div className="mt-5 pt-3 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedObs(null)}
                className="w-full rounded-xl bg-gold-400 py-3 text-xs font-bold uppercase text-ink-950 transition hover:bg-gold-300 shadow-lg"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
