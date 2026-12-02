import React, { useState } from "react";
import { University } from "../data/comprehensiveUniversitiesData";
import { Sparkles, FileText, Calculator, Award, Compass, Send, CheckCircle2, RefreshCw } from "lucide-react";
import { getStoredOpenRouterKey } from "../utils/keyObfuscation";
import { fetchWithAuth, extractApiErrorMessage } from "../utils/apiAuth";

interface UniversityAiCounselorProps {
  university: University | null;
  apiKey?: string;
  selectedModel?: string;
  theme: "light" | "dark";
}

export const UniversityAiCounselor: React.FC<UniversityAiCounselorProps> = ({
  university,
  apiKey,
  selectedModel = "google/gemini-2.5-flash",
  theme
}) => {
  const [activeSubTab, setActiveSubTab] = useState<"sop" | "odds" | "scholarships" | "roadmap">("sop");
  
  // Form inputs
  const [userGpa, setUserGpa] = useState<string>("3.8");
  const [userTestScore, setUserTestScore] = useState<string>("SAT 1480 / GRE 325");
  const [userMajor, setUserMajor] = useState<string>("Computer Science & AI");
  const [userBackground, setUserBackground] = useState<string>("Published 1 research paper in machine learning and completed 2 internships in software engineering.");
  
  const [aiOutput, setAiOutput] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const isDark = theme === "dark";

  const handleGenerateCounseling = async () => {
    if (!university) return;
    setIsGenerating(true);
    setAiOutput("");

    const keyToUse = getStoredOpenRouterKey() || apiKey || "";

    let promptSystem = "";
    let promptUser = "";

    if (activeSubTab === "sop") {
      promptSystem = "You are an Ivy League Admissions Counselor & Professional SOP Editor. Write a compelling, tailored, 3-paragraph Statement of Purpose (SOP) draft tailored to the target university.";
      promptUser = `Target University: ${university.name} (${university.country})\nTarget Major: ${userMajor}\nApplicant GPA: ${userGpa}\nTest Score: ${userTestScore}\nBackground/Projects: ${userBackground}`;
    } else if (activeSubTab === "odds") {
      promptSystem = "You are an Admissions Statistician. Calculate estimated admission odds percentage, evaluate strengths vs gaps, and provide 3 concrete action steps to boost acceptance probability.";
      promptUser = `Target University: ${university.name} (Acceptance rate: ${university.acceptance_rate || "competitive"})\nTarget Major: ${userMajor}\nApplicant GPA: ${userGpa}\nTest Score: ${userTestScore}\nBackground: ${userBackground}`;
    } else if (activeSubTab === "scholarships") {
      promptSystem = "You are a Financial Aid & International Scholarship Advisor. Detail top government, institutional, and private scholarships available for students at this university with eligibility tips.";
      promptUser = `University: ${university.name}\nCountry: ${university.country}\nTuition: ${university.avg_tuition_usd}\nField of Study: ${userMajor}`;
    } else {
      promptSystem = "You are a Study Abroad Academic Navigator. Create a step-by-step month-by-month application roadmap covering exam prep, document gathering, visa processing, and housing.";
      promptUser = `University: ${university.name}\nCountry: ${university.country}\nTarget Intake: Fall 2026`;
    }

    try {
      const res = await fetchWithAuth("/api/openrouter/chat", {
        method: "POST",
        body: JSON.stringify({
          model: selectedModel || "openrouter/free",
          messages: [
            { role: "system", content: promptSystem },
            { role: "user", content: promptUser }
          ]
        })
      }, keyToUse);

      if (!res.ok) {
        const { message: errMsg } = await extractApiErrorMessage(res, "AI Admissions Counselor error");
        throw new Error(errMsg);
      }

      const data = await res.json();
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!text) throw new Error("Empty response from AI Admissions Counselor.");
      setAiOutput(text);
    } catch (err: any) {
      setAiOutput(`⚠️ Counseling Error: ${err?.message || "Failed to reach AI endpoint. Configure an API key or retry."}`);
    } finally {
      setIsGenerating(false);
    }
  };

  if (!university) {
    return (
      <div className="p-8 text-center text-xs text-zinc-500">
        Please select a university to unlock AI Admissions Counseling & SOP Generator.
      </div>
    );
  }

  return (
    <div className={`p-4 rounded-xl border space-y-4 ${isDark ? "bg-zinc-950 border-zinc-800" : "bg-white border-slate-200"}`}>
      {/* Sub Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-zinc-800 pb-2">
        <button
          onClick={() => setActiveSubTab("sop")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeSubTab === "sop"
              ? "bg-indigo-600 text-white shadow-xs"
              : isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-900" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <FileText className="w-3.5 h-3.5" /> SOP Generator
        </button>

        <button
          onClick={() => setActiveSubTab("odds")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeSubTab === "odds"
              ? "bg-emerald-600 text-white shadow-xs"
              : isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-900" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Calculator className="w-3.5 h-3.5" /> Admission Odds
        </button>

        <button
          onClick={() => setActiveSubTab("scholarships")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeSubTab === "scholarships"
              ? "bg-amber-600 text-white shadow-xs"
              : isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-900" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Award className="w-3.5 h-3.5" /> Scholarships
        </button>

        <button
          onClick={() => setActiveSubTab("roadmap")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
            activeSubTab === "roadmap"
              ? "bg-cyan-600 text-white shadow-xs"
              : isDark ? "text-zinc-400 hover:text-white hover:bg-zinc-900" : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          <Compass className="w-3.5 h-3.5" /> Application Roadmap
        </button>
      </div>

      {/* Input Form for Personalization */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div>
          <label className="text-[10px] font-bold text-zinc-400 block mb-1">Your GPA / Percentage</label>
          <input
            type="text"
            value={userGpa}
            onChange={(e) => setUserGpa(e.target.value)}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
              isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-slate-50 border-slate-200"
            }`}
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-400 block mb-1">Test Scores (SAT / GRE / IELTS)</label>
          <input
            type="text"
            value={userTestScore}
            onChange={(e) => setUserTestScore(e.target.value)}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
              isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-slate-50 border-slate-200"
            }`}
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-zinc-400 block mb-1">Target Major / Program</label>
          <input
            type="text"
            value={userMajor}
            onChange={(e) => setUserMajor(e.target.value)}
            className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
              isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-slate-50 border-slate-200"
            }`}
          />
        </div>
      </div>

      <div>
        <label className="text-[10px] font-bold text-zinc-400 block mb-1">Short Experience / Background Summary</label>
        <textarea
          rows={2}
          value={userBackground}
          onChange={(e) => setUserBackground(e.target.value)}
          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none resize-none ${
            isDark ? "bg-zinc-900 border-zinc-700 text-white" : "bg-slate-50 border-slate-200"
          }`}
        />
      </div>

      <button
        onClick={handleGenerateCounseling}
        disabled={isGenerating}
        className="w-full py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md hover:opacity-95 transition-all"
      >
        {isGenerating ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" /> Synthesizing AI Admissions Strategy...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4" /> Generate {activeSubTab.toUpperCase()} Strategy for {university.name}
          </>
        )}
      </button>

      {/* Output Area */}
      {aiOutput && (
        <div className={`p-4 rounded-xl border text-xs whitespace-pre-wrap leading-relaxed space-y-2 ${
          isDark ? "bg-zinc-900/90 border-zinc-800 text-zinc-200" : "bg-slate-50 border-slate-200 text-slate-800"
        }`}>
          {aiOutput}
        </div>
      )}
    </div>
  );
};
