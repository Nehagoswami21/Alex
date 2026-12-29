import React, { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar';
import SetupView from './components/SetupView';
import InterviewRoom from './components/InterviewRoom';
import ReportCardView from './components/ReportCardView';
import AnalyticsView from './components/AnalyticsView';
import { alexApi } from './services/alexApi';
import { buildProctoringReport } from './utils/postureAnalyzer';

const DEFAULT_CONFIG = {
  candidate_name: '',
  role_title: '',
  track: 'backend',
  difficulty: 'all',
  question_count: 5,
  timer_minutes: 0,
  proctored_mode: true,
  auto_start_camera: true,
  resume_interview_mode: false,
  job_description: '',
  resume_text: '',
};

export default function App() {
  const [activeView, setActiveView] = useState('setup');
  const [language, setLanguage] = useState('en');
  const [backendStatus, setBackendStatus] = useState({ connected: false, mode: 'Offline Engine' });

  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [focusConcepts, setFocusConcepts] = useState([]);
  const [customGeminiKey, setCustomGeminiKey] = useState('');

  const [session, setSession] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [drafts, setDrafts] = useState({});
  const [answersByQuestion, setAnswersByQuestion] = useState({});
  const [report, setReport] = useState(null);

  const [sessionsList, setSessionsList] = useState([]);
  const [analytics, setAnalytics] = useState({
    sessions: 0,
    answers: 0,
    avg_score: 0,
    avg_edge_cases: 0,
  });

  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [evalError, setEvalError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(null);

  const proctorSamplesRef = useRef([]);
  const speechSamplesRef = useRef([]);
  const [telemetry, setTelemetry] = useState({ tabSwitches: 0, cameraUsed: false });

  const refreshPersistence = useCallback(async () => {
    const [list, stats] = await Promise.all([alexApi.listSessions(), alexApi.getAnalytics()]);
    setSessionsList(list);
    setAnalytics(stats);
    return list;
  }, []);

  useEffect(() => {
    alexApi.checkHealth().then(setBackendStatus);
    refreshPersistence().then((list) => {
      if (list.length > 0) {
        alexApi.getSessionReport(list[0].id).then((loaded) => {
          if (loaded) setReport((curr) => curr || loaded);
        });
      }
    });
  }, [refreshPersistence]);

  useEffect(() => {
    if (activeView !== 'interview' || typeof secondsLeft !== 'number' || secondsLeft <= 0) {
      return undefined;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => (typeof prev === 'number' && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [activeView, secondsLeft]);

  const currentQuestion = session?.questions?.[currentIndex] || null;
  const activeDraft = currentQuestion
    ? drafts[currentQuestion.id] || { answerText: '', codeNotes: '' }
    : { answerText: '', codeNotes: '' };

  const updateDraft = (patch) => {
    if (!currentQuestion) return;
    setDrafts((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...(prev[currentQuestion.id] || { answerText: '', codeNotes: '' }),
        ...patch,
      },
    }));
  };

  const handleProctorSample = useCallback((reading) => {
    proctorSamplesRef.current.push(reading);
    if (proctorSamplesRef.current.length > 240) {
      proctorSamplesRef.current = proctorSamplesRef.current.slice(-240);
    }
  }, []);

  const handleSpeechSample = useCallback((delivery) => {
    speechSamplesRef.current.push(delivery);
  }, []);

  const handleTabSwitch = useCallback(() => {
    setTelemetry((prev) => ({ ...prev, tabSwitches: prev.tabSwitches + 1 }));
  }, []);

  const handleCameraStateChange = useCallback((active) => {
    if (active) {
      setTelemetry((prev) => ({ ...prev, cameraUsed: true }));
    }
  }, []);

  const handleStartSession = async () => {
    setStarting(true);
    setEvalError('');
    try {
      const created = await alexApi.createSession({
        ...config,
        language,
        focus_concepts: focusConcepts,
      });
      proctorSamplesRef.current = [];
      speechSamplesRef.current = [];
      setTelemetry({ tabSwitches: 0, cameraUsed: false });
      setSession({
        ...created,
        auto_start_camera: Boolean(config.proctored_mode && config.auto_start_camera),
      });
      setCurrentIndex(0);
      setDrafts({});
      setAnswersByQuestion({});
      setReport(null);
      setSecondsLeft(config.timer_minutes > 0 ? config.timer_minutes * 60 : null);
      setActiveView('interview');
      await refreshPersistence();
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (overrideAnswerText) => {
    const finalText = typeof overrideAnswerText === 'string' ? overrideAnswerText : activeDraft.answerText;
    if (!session || !currentQuestion || !finalText.trim()) return null;
    setEvaluating(true);
    setEvalError('');
    try {
      const result = await alexApi.submitAnswer(session, {
        question: currentQuestion,
        answer_text: finalText,
        code_notes: activeDraft.codeNotes,
        customGeminiKey,
      });
      setAnswersByQuestion((prev) => ({
        ...prev,
        [currentQuestion.id]: result,
      }));
      await refreshPersistence();
      return result;
    } catch (err) {
      setEvalError(err?.message || 'Unable to evaluate answer.');
      return null;
    } finally {
      setEvaluating(false);
    }
  };

  const handleSubmitFollowUp = async (followUpAnswer) => {
    if (!session || !currentQuestion) return;
    const currentEval = answersByQuestion[currentQuestion.id];
    if (!currentEval) return;
    const updated = await alexApi.submitFollowUp(session, {
      question: currentQuestion,
      follow_up_answer: followUpAnswer,
      currentEval,
    });
    setAnswersByQuestion((prev) => ({
      ...prev,
      [currentQuestion.id]: updated,
    }));
    await refreshPersistence();
  };

  const handleFinishSession = async () => {
    if (!session) return;
    setCompleting(true);
    try {
      const proctoringSummary = buildProctoringReport({
        samples: proctorSamplesRef.current,
        speechSamples: speechSamplesRef.current,
        tabSwitches: telemetry.tabSwitches,
        cameraEnabled: telemetry.cameraUsed,
        proctoredMode: Boolean(session.proctored_mode),
      });
      const generated = await alexApi.completeSession(session, proctoringSummary);
      setReport(generated);
      setActiveView('report');
      await refreshPersistence();
    } finally {
      setCompleting(false);
    }
  };

  const handleInspectReport = async (sessionId) => {
    const loaded = await alexApi.getSessionReport(sessionId);
    if (loaded) {
      setReport(loaded);
      setActiveView('report');
    }
  };

  const handleDeleteSession = async (sessionId) => {
    const updated = await alexApi.deleteSession(sessionId);
    setSessionsList(updated);
    const stats = await alexApi.getAnalytics();
    setAnalytics(stats);
    if (report?.session?.id === sessionId) {
      setReport(null);
    }
  };

  const handleClearDemo = async () => {
    const updated = await alexApi.clearDemoSessions();
    setSessionsList(updated);
    const stats = await alexApi.getAnalytics();
    setAnalytics(stats);
    if (report?.session?.is_demo) {
      setReport(null);
    }
  };

  const handleLoadDemo = async () => {
    const updated = await alexApi.loadDemoSessions();
    setSessionsList(updated);
    const stats = await alexApi.getAnalytics();
    setAnalytics(stats);
    if (updated.length > 0) {
      const sample = await alexApi.getSessionReport(updated[0].id);
      if (sample) setReport(sample);
    }
  };

  const handlePracticeWeakTopics = (concepts) => {
    setFocusConcepts(concepts);
    setConfig((prev) => ({ ...prev, track: 'all', question_count: 5 }));
    setActiveView('setup');
  };

  return (
    <div className="spatial-bg min-h-screen text-slate-100">
      <Navbar
        activeView={activeView}
        onNavigate={setActiveView}
        hasSession={Boolean(session)}
        hasReport={Boolean(report)}
        backendStatus={backendStatus}
        language={language}
        onLanguageChange={setLanguage}
        sessionCount={sessionsList.length}
      />

      <main className="pb-14">
        {activeView === 'setup' && (
          <SetupView
            config={config}
            onChange={setConfig}
            language={language}
            onLanguageChange={setLanguage}
            customGeminiKey={customGeminiKey}
            onKeyChange={setCustomGeminiKey}
            onStart={handleStartSession}
            loading={starting}
            focusConcepts={focusConcepts}
            onClearFocusConcepts={() => setFocusConcepts([])}
            recentSessionsCount={sessionsList.length}
            hasSampleReport={Boolean(report)}
            onViewSampleReport={() => setActiveView('report')}
            onGoAnalytics={() => setActiveView('analytics')}
          />
        )}

        {activeView === 'interview' && (
          <InterviewRoom
            session={session}
            currentIndex={currentIndex}
            onSelectIndex={setCurrentIndex}
            answersByQuestion={answersByQuestion}
            language={language}
            answerText={activeDraft.answerText}
            onAnswerChange={(answerText) => updateDraft({ answerText })}
            codeNotes={activeDraft.codeNotes}
            onCodeNotesChange={(codeNotes) => updateDraft({ codeNotes })}
            onSubmitAnswer={handleSubmitAnswer}
            evaluating={evaluating}
            evalError={evalError}
            onClearError={() => setEvalError('')}
            onNext={() =>
              setCurrentIndex((i) => Math.min((session?.questions?.length || 1) - 1, i + 1))
            }
            onFinish={handleFinishSession}
            completing={completing}
            secondsLeft={secondsLeft}
            telemetry={telemetry}
            onProctorSample={handleProctorSample}
            onSpeechSample={handleSpeechSample}
            onTabSwitch={handleTabSwitch}
            onCameraStateChange={handleCameraStateChange}
            onSubmitFollowUp={handleSubmitFollowUp}
          />
        )}

        {activeView === 'report' && (
          <ReportCardView
            report={report}
            onPracticeWeakTopics={handlePracticeWeakTopics}
            onNewSession={() => setActiveView('setup')}
            onGoAnalytics={() => setActiveView('analytics')}
            onExportMd={() => alexApi.exportReportMarkdown(report)}
            onExportJson={() => alexApi.exportReportJson(report)}
          />
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            sessions={sessionsList}
            analytics={analytics}
            onInspectReport={handleInspectReport}
            onDeleteSession={handleDeleteSession}
            onClearDemo={handleClearDemo}
            onLoadDemo={handleLoadDemo}
            onExportCsv={() => alexApi.exportAnalyticsCsv(sessionsList)}
            onStartNew={() => setActiveView('setup')}
          />
        )}
      </main>
    </div>
  );
}
