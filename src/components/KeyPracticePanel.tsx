"use client";

import { useEffect, useMemo, useState } from "react";
import { panelButton, primaryButton } from "@/components/styles";
import {
  createPracticeTarget,
  DIRECTION_LABEL,
  evaluatePracticeInput,
  isPracticeRotationKey,
  KEY_MAPPING,
  type PracticeStage,
  type PracticeTarget,
} from "@/game/keyPractice";
import { useGameStore } from "@/store/gameStore";

type PracticeStatus = "idle" | "running" | "finished";

const STAGE_TARGETS: Record<PracticeStage, number> = {
  1: 6,
  2: 8,
  3: 999,
};

const SESSION_SECONDS = [60, 120, 180] as const;

function keyLabel(code: string): string {
  return code.startsWith("Key") ? code.slice(3) : code;
}

function nextStage(current: PracticeStage): PracticeStage {
  if (current === 1) return 2;
  if (current === 2) return 3;
  return 3;
}

export function KeyPracticePanel() {
  const phase = useGameStore((state) => state.phase);
  const playablePractice = phase === "ready" || phase === "gameover";
  const [status, setStatus] = useState<PracticeStatus>("idle");
  const [sessionSec, setSessionSec] = useState<(typeof SESSION_SECONDS)[number]>(120);
  const [remainingSec, setRemainingSec] = useState<number>(sessionSec);
  const [stage, setStage] = useState<PracticeStage>(1);
  const [target, setTarget] = useState<PracticeTarget>(() => createPracticeTarget(1));
  const [stageHits, setStageHits] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState("시작을 누르면 X/Y/Z 축 연습이 시작됩니다.");

  useEffect(() => {
    if (status !== "running") return;
    const interval = window.setInterval(() => {
      setRemainingSec((value) => {
        if (value <= 1) {
          setStatus("finished");
          setFeedback("연습 종료. 다시 시작해서 반복 훈련해 보세요.");
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [status]);

  useEffect(() => {
    if (status !== "running") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isPracticeRotationKey(event.code)) return;
      event.preventDefault();

      const result = evaluatePracticeInput(target, event.code);
      if (result === "correct") {
        const nextCorrect = correct + 1;
        const nextStreak = streak + 1;
        const base = stage === 1 ? 10 : stage === 2 ? 20 : 30;
        const gained = base + Math.min(20, nextStreak * 2);
        const nextStageHits = stageHits + 1;
        const shouldAdvance = nextStageHits >= STAGE_TARGETS[stage];

        setCorrect(nextCorrect);
        setStreak(nextStreak);
        setBestStreak((value) => Math.max(value, nextStreak));
        setScore((value) => value + gained);
        setFeedback(`성공! ${event.code.replace("Key", "")} 입력으로 과제를 달성했습니다.`);

        if (shouldAdvance && stage < 3) {
          const advanced = nextStage(stage);
          setStage(advanced);
          setStageHits(0);
          setTarget(createPracticeTarget(advanced));
          setFeedback(`단계 상승! 이제 ${advanced}단계(+/- 방향 정확도)를 익힙니다.`);
        } else {
          setStageHits(nextStageHits);
          setTarget(createPracticeTarget(stage));
        }
        return;
      }

      setWrong((value) => value + 1);
      setStreak(0);
      setFeedback(
        `실패. 현재 과제 키를 다시 맞춰보세요: ${target.acceptedCodes.map(keyLabel).join(" / ")}`,
      );
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
    };
  }, [correct, stage, stageHits, status, streak, target]);

  const attempts = correct + wrong;
  const accuracy = attempts === 0 ? 0 : Math.round((correct / attempts) * 100);
  const progress = Math.round(((sessionSec - remainingSec) / sessionSec) * 100);

  const taskLabel = useMemo(() => {
    if (stage === 1) {
      return `${target.axis.toUpperCase()}축 선택: ${target.acceptedCodes.map(keyLabel).join(" / ")}`;
    }
    return `${target.axis.toUpperCase()}축 ${DIRECTION_LABEL[target.direction]} 방향: ${keyLabel(target.acceptedCodes[0])}`;
  }, [stage, target]);

  const start = () => {
    if (!playablePractice) return;
    setStatus("running");
    setRemainingSec(sessionSec);
    setStage(1);
    setTarget(createPracticeTarget(1));
    setStageHits(0);
    setCorrect(0);
    setWrong(0);
    setStreak(0);
    setBestStreak(0);
    setScore(0);
    setFeedback("1단계 시작: 축을 보고 알맞은 키(Q/A/W/S/E/D)를 누르세요.");
  };

  return (
    <section
      id="key-practice-panel"
      className="scroll-mt-4 rounded-xl border border-[#ffb15a]/40 bg-[#ffb15a]/[0.06] p-3"
    >
      <h2 className="text-sm font-semibold text-[#f3efe6]">키 연습</h2>
      <p className="mt-1 text-xs text-[#9aa3b5]">
        1~3분 드릴: 1단계는 축 선택, 2~3단계는 +/- 방향 정확도를 익힙니다.
      </p>
      {!playablePractice ? (
        <p className="mt-1 text-xs text-[#ffb15a]">연습은 게임 준비/종료 화면에서만 시작할 수 있습니다.</p>
      ) : (
        <p className="mt-1 text-xs text-[#c9c3b6]">아래에서 시간을 고른 뒤 연습 시작을 누르세요.</p>
      )}

      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        {SESSION_SECONDS.map((seconds) => (
          <button
            key={seconds}
            type="button"
            className={sessionSec === seconds ? primaryButton : panelButton}
            disabled={status === "running"}
            onClick={() => setSessionSec(seconds)}
          >
            {seconds / 60}분
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={primaryButton}
          onClick={start}
          disabled={status === "running" || !playablePractice}
        >
          {status === "running" ? "진행 중" : status === "finished" ? "다시 시작" : "연습 시작"}
        </button>
      </div>

      <div className="mt-3 rounded-lg border border-white/10 bg-[#0d1017] p-3 text-sm">
        <p className="text-xs text-[#9aa3b5]">현재 과제</p>
        <p className="mt-1 font-mono text-[#f3efe6]">{status === "running" ? taskLabel : "연습 시작 후 표시"}</p>
        <p className="mt-1 text-xs text-[#c9c3b6]">{feedback}</p>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#c9c3b6]">
        <p>단계: {stage} / 3</p>
        <p>남은 시간: {remainingSec}s</p>
        <p>정확도: {accuracy}%</p>
        <p>진행도: {progress}%</p>
        <p>점수: {score}</p>
        <p>최고 연속 성공: {bestStreak}</p>
      </div>

      <div className="mt-3 text-xs">
        <p className="mb-1 font-semibold text-[#9aa3b5]">현재 키 매핑</p>
        <div className="grid grid-cols-[3rem_1fr_1fr] gap-y-1 text-[#c9c3b6]">
          <p className="font-semibold text-[#9aa3b5]">축</p>
          <p className="font-semibold text-[#9aa3b5]">- 방향</p>
          <p className="font-semibold text-[#9aa3b5]">+ 방향</p>
          {KEY_MAPPING.map((item) => (
            <div key={item.axis} className="contents">
              <p className="font-mono uppercase text-[#f3efe6]">{item.axis}</p>
              <p className="font-mono text-[#f3efe6]">{keyLabel(item.minus)}</p>
              <p className="font-mono text-[#f3efe6]">{keyLabel(item.plus)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
