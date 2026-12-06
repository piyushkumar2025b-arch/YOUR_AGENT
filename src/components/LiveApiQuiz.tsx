import React, { useState, useEffect } from "react";
import {
  Brain,
  HelpCircle,
  Trophy,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Clock,
  Sparkles,
  Flame,
  Award,
  ChevronRight,
  RotateCcw
} from "lucide-react";

interface QuizQuestion {
  category: string;
  type: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
  allAnswers?: string[];
}

const CATEGORIES = [
  { id: 0, name: "Any Category" },
  { id: 18, name: "Science: Computers" },
  { id: 19, name: "Science: Mathematics" },
  { id: 17, name: "Science & Nature" },
  { id: 9, name: "General Knowledge" },
  { id: 15, name: "Video Games" },
  { id: 23, name: "History" },
  { id: 11, name: "Film & Cinema" }
];

const DIFFICULTIES = ["any", "easy", "medium", "hard"];

// Helper to decode HTML entities in API text
function decodeHtml(html: string) {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}

// Web Audio sound synthesizer for quiz SFX
function playQuizSfx(type: "correct" | "wrong" | "victory") {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (type === "correct") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.15); // E5
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.25);
    } else if (type === "wrong") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, ctx.currentTime); // A3
      osc.frequency.exponentialRampToValueAtTime(146.83, ctx.currentTime + 0.2); // D3
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } else if (type === "victory") {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
        gain.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.1);
        gain.gain.linearRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.1);
        osc.stop(ctx.currentTime + i * 0.1 + 0.2);
      });
    }
  } catch (e) {
    // Audio Context blocked or unavailable
  }
}

export const LiveApiQuiz: React.FC<{ theme?: "light" | "dark" }> = ({ theme = "dark" }) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedCat, setSelectedCat] = useState<number>(18); // Default Computers
  const [selectedDiff, setSelectedDiff] = useState<string>("any");
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>({});
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [quizFinished, setQuizFinished] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [timerActive, setTimerActive] = useState<boolean>(false);

  const fetchQuizQuestions = async () => {
    setLoading(true);
    setErrorMsg(null);
    setQuizFinished(false);
    setCurrentIndex(0);
    setUserAnswers({});
    setScore(0);
    setStreak(0);
    setTimerActive(false);
    try {
      const params = new URLSearchParams({ amount: "10" });
      if (selectedCat !== 0) params.set("category", String(selectedCat));
      if (selectedDiff !== "any") params.set("difficulty", selectedDiff);

      const res = await fetch(`/api/trivia/questions?${params.toString()}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Trivia service responded with status ${res.status}. Please retry in a moment.`);
      }
      const data = await res.json();

      if (data.results && data.results.length > 0) {
        const prepared = data.results.map((q: QuizQuestion) => {
          const decQuestion = decodeHtml(q.question);
          const decCorrect = decodeHtml(q.correct_answer);
          const decIncorrect = q.incorrect_answers.map((ans) => decodeHtml(ans));
          const all = [...decIncorrect, decCorrect].sort(() => Math.random() - 0.5);

          return {
            ...q,
            question: decQuestion,
            correct_answer: decCorrect,
            incorrect_answers: decIncorrect,
            allAnswers: all
          };
        });
        setQuestions(prepared);
        setTimeLeft(20);
        setTimerActive(true);
      } else {
        throw new Error("No quiz questions returned for this category/difficulty combination.");
      }
    } catch (err: any) {
      console.warn("Trivia proxy error:", err);
      setQuestions([]);
      setErrorMsg(err?.message || "Failed to fetch live trivia questions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuizQuestions();
  }, [selectedCat, selectedDiff]);

  // Question Timer Countdown
  useEffect(() => {
    if (!timerActive || quizFinished) return;
    if (timeLeft <= 0) {
      handleSelectAnswer("__TIMEOUT__");
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timerActive, timeLeft, quizFinished]);

  const handleSelectAnswer = (ans: string) => {
    if (userAnswers[currentIndex] !== undefined) return; // already answered

    const currentQ = questions[currentIndex];
    const isCorrect = ans === currentQ.correct_answer;

    setUserAnswers((prev) => ({ ...prev, [currentIndex]: ans }));

    if (isCorrect) {
      playQuizSfx("correct");
      setScore((prev) => prev + 1);
      setStreak((prev) => prev + 1);
    } else {
      playQuizSfx("wrong");
      setStreak(0);
    }

    setTimerActive(false);
  };

  const handleNextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setTimeLeft(20);
      setTimerActive(true);
    } else {
      setQuizFinished(true);
      setTimerActive(false);
      playQuizSfx("victory");
    }
  };

  const currentQ = questions[currentIndex];

  const isDark = theme !== "light";

  return (
    <div className={`flex-1 flex flex-col h-full overflow-y-auto ${isDark ? "bg-zinc-950 text-zinc-100" : "bg-slate-50 text-slate-900"}`}>
      {/* HEADER BAR */}
      <div className={`p-4 md:p-6 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0 ${
        isDark ? "bg-zinc-900/80 border-zinc-800" : "bg-white border-slate-200"
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 shrink-0">
            <Brain className="w-6 h-6" />
          </div>
          <div>
            <h2 className={`text-lg font-bold flex flex-wrap items-center gap-2 ${isDark ? "text-white" : "text-slate-900"}`}>
              Live API Knowledge Quiz Arena
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono border ${
                isDark ? "bg-amber-500/20 text-amber-300 border-amber-500/30" : "bg-amber-50 text-amber-700 border-amber-200"
              }`}>
                OpenTDB Live API
              </span>
            </h2>
            <p className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Challenge your mind with live trivia fetched from global trivia databases</p>
          </div>
        </div>

        {/* CONTROLS */}
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Quiz Category"
            value={selectedCat}
            onChange={(e) => setSelectedCat(Number(e.target.value))}
            className={`px-3 py-1.5 border rounded-xl text-xs focus:outline-none focus:border-amber-500 cursor-pointer ${
              isDark ? "bg-zinc-900 border-zinc-800 text-zinc-200" : "bg-slate-50 border-slate-300 text-slate-800"
            }`}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Quiz Difficulty"
            value={selectedDiff}
            onChange={(e) => setSelectedDiff(e.target.value)}
            className={`px-3 py-1.5 border rounded-xl text-xs uppercase focus:outline-none focus:border-amber-500 cursor-pointer ${
              isDark ? "bg-zinc-900 border-zinc-800 text-zinc-200" : "bg-slate-50 border-slate-300 text-slate-800"
            }`}
          >
            {DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <button
            onClick={fetchQuizQuestions}
            disabled={loading}
            className={`p-2 rounded-xl border cursor-pointer transition-all ${
              isDark ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border-zinc-700" : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300"
            }`}
            title="Fetch New Quiz Questions"
            aria-label="Fetch new quiz questions"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* MAIN QUIZ ARENA */}
      <div className="p-4 md:p-8 max-w-3xl mx-auto w-full flex-1 flex flex-col justify-center space-y-6">
        {loading ? (
          <div className="h-64 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-amber-500 animate-spin" />
            <p className={`text-xs font-mono ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Fetching live trivia questions from OpenTDB...</p>
          </div>
        ) : errorMsg ? (
          <div className={`border rounded-3xl p-8 text-center space-y-4 shadow-xl ${
            isDark ? "bg-zinc-900/90 border-rose-500/30" : "bg-white border-rose-200"
          }`}>
            <XCircle className="w-10 h-10 text-rose-500 mx-auto" />
            <div className="space-y-1">
              <h3 className={`text-base font-bold ${isDark ? "text-white" : "text-slate-900"}`}>Unable to load live trivia</h3>
              <p className={`text-xs ${isDark ? "text-rose-300" : "text-rose-700"}`}>{errorMsg}</p>
            </div>
            <button
              onClick={fetchQuizQuestions}
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold rounded-xl shadow cursor-pointer inline-flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Retry Live Quiz
            </button>
          </div>
        ) : quizFinished ? (
          /* QUIZ FINISHED RESULTS CARD */
          <div className={`border rounded-3xl p-8 text-center space-y-6 shadow-2xl animate-fadeIn ${
            isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="p-4 rounded-3xl bg-amber-500/10 text-amber-400 border border-amber-500/20 w-16 h-16 mx-auto flex items-center justify-center">
              <Trophy className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className={`text-2xl font-black ${isDark ? "text-white" : "text-slate-900"}`}>Quiz Completed!</h3>
              <p className={`text-xs ${isDark ? "text-zinc-400" : "text-slate-600"}`}>Here is your final performance breakdown</p>
            </div>

            <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
              <div className={`border p-4 rounded-2xl ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                <span className={`text-[10px] uppercase block ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Score</span>
                <span className="text-2xl font-black text-amber-500 font-mono">
                  {score} / {questions.length}
                </span>
              </div>
              <div className={`border p-4 rounded-2xl ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                <span className={`text-[10px] uppercase block ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Accuracy</span>
                <span className="text-2xl font-black text-emerald-500 font-mono">
                  {Math.round((score / questions.length) * 100)}%
                </span>
              </div>
              <div className={`border p-4 rounded-2xl ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-slate-50 border-slate-200"}`}>
                <span className={`text-[10px] uppercase block ${isDark ? "text-zinc-500" : "text-slate-500"}`}>Max Streak</span>
                <span className="text-2xl font-black text-purple-500 font-mono">{streak} 🔥</span>
              </div>
            </div>

            <button
              type="button"
              onClick={fetchQuizQuestions}
              className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-zinc-950 text-xs font-bold rounded-2xl shadow-xl shadow-amber-500/20 flex items-center gap-2 mx-auto cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" /> Start New Quiz Round
            </button>
          </div>
        ) : currentQ ? (
          /* ACTIVE QUESTION CARD */
          <div className={`border rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative overflow-hidden ${
            isDark ? "bg-zinc-900/90 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            {/* STATS HEADER */}
            <div className={`flex items-center justify-between text-xs border-b pb-4 ${
              isDark ? "text-zinc-400 border-zinc-800/80" : "text-slate-600 border-slate-200"
            }`}>
              <span className={`font-mono font-bold ${isDark ? "text-zinc-300" : "text-slate-800"}`}>
                Question {currentIndex + 1} <span className={isDark ? "text-zinc-600" : "text-slate-400"}>/ {questions.length}</span>
              </span>

              <div className="flex items-center gap-4">
                {streak > 1 && (
                  <span className="text-amber-500 font-bold font-mono flex items-center gap-1">
                    <Flame className="w-4 h-4 text-amber-500" /> {streak} Streak!
                  </span>
                )}

                <span className={`font-mono font-bold flex items-center gap-1 ${
                  timeLeft <= 5 ? "text-rose-500 animate-pulse" : isDark ? "text-zinc-300" : "text-slate-700"
                }`}>
                  <Clock className="w-4 h-4" /> {timeLeft}s
                </span>
              </div>
            </div>

            {/* CATEGORY & DIFFICULTY BADGES */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                isDark ? "bg-amber-500/10 text-amber-300 border-amber-500/20" : "bg-amber-50 text-amber-800 border-amber-200"
              }`}>
                {currentQ.category}
              </span>
              <span className={`px-2.5 py-1 rounded-lg text-[11px] font-mono uppercase border ${
                isDark ? "bg-zinc-800 text-zinc-400 border-zinc-700" : "bg-slate-100 text-slate-600 border-slate-300"
              }`}>
                {currentQ.difficulty}
              </span>
            </div>

            {/* QUESTION TEXT */}
            <h3 className={`text-lg md:text-xl font-bold leading-relaxed ${isDark ? "text-white" : "text-slate-900"}`}>
              {currentQ.question}
            </h3>

            {/* ANSWER OPTIONS */}
            <div className="space-y-3 pt-2">
              {currentQ.allAnswers?.map((ans, idx) => {
                const isSelected = userAnswers[currentIndex] === ans;
                const isAnswered = userAnswers[currentIndex] !== undefined;
                const isCorrectAns = ans === currentQ.correct_answer;

                let btnStyle = isDark
                  ? "bg-zinc-950 border-zinc-800 text-zinc-200 hover:border-amber-500/50"
                  : "bg-slate-50 border-slate-200 text-slate-800 hover:border-amber-500";
                if (isAnswered) {
                  if (isCorrectAns) {
                    btnStyle = isDark
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-300 font-bold"
                      : "bg-emerald-50 border-emerald-500 text-emerald-800 font-bold";
                  } else if (isSelected) {
                    btnStyle = isDark
                      ? "bg-rose-500/20 border-rose-500 text-rose-300 font-bold"
                      : "bg-rose-50 border-rose-500 text-rose-800 font-bold";
                  } else {
                    btnStyle = isDark
                      ? "bg-zinc-950/40 border-zinc-800 text-zinc-600 opacity-60"
                      : "bg-slate-100 border-slate-200 text-slate-400 opacity-70";
                  }
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSelectAnswer(ans)}
                    disabled={isAnswered}
                    className={`w-full p-4 rounded-2xl border text-left text-xs font-medium transition-all flex items-center justify-between cursor-pointer ${btnStyle}`}
                  >
                    <span>{ans}</span>
                    {isAnswered && (
                      <div>
                        {isCorrectAns && <CheckCircle2 className="w-5 h-5 text-emerald-500" />}
                        {isSelected && !isCorrectAns && <XCircle className="w-5 h-5 text-rose-500" />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* NEXT BUTTON */}
            {userAnswers[currentIndex] !== undefined && (
              <div className={`pt-4 border-t flex justify-end ${isDark ? "border-zinc-800" : "border-slate-200"}`}>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-bold rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span>{currentIndex < questions.length - 1 ? "Next Question" : "View Final Score"}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
