"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isChoiceCorrect, isShortAnswerCorrect } from "../logic";
import type { BlockActivityProps } from "../types";

const CHOICE_LETTERS = ["A", "B", "C", "D"] as const;

/**
 * Reusable Standard Problem & Answer block renderer.
 * Supports:
 * 1. Multiple-choice problem & answer (with optional reading passage)
 * 2. Short-answer typed problem & answer (with optional progressive clues)
 *
 * Designed as the foundational plugin in the Block Activity Registry so more
 * complex interactive block types can be added later without changing the core engine.
 */
export function ProblemAnswerActivity({
  block,
  face,
  alreadyCompleted,
  onValidityChange,
  onAttemptRecorded,
  onRequestSubmit,
}: BlockActivityProps) {
  const isChoiceMode = Array.isArray(block.choices) && block.choices.length > 0;
  const clues = block.clues ?? block.riddle?.clues ?? [];
  const expectedAnswer = block.expectedAnswer ?? block.riddle?.answer ?? "";

  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(() => {
    if (alreadyCompleted && block.choices) {
      return block.choices.find((c) => c.ok)?.id ?? null;
    }
    return null;
  });
  const [wrongChoiceIds, setWrongChoiceIds] = useState<string[]>([]);
  const [answerInput, setAnswerInput] = useState(() =>
    alreadyCompleted && expectedAnswer ? expectedAnswer : "",
  );
  const [shortAnswerSolved, setShortAnswerSolved] = useState(
    () => alreadyCompleted && !isChoiceMode,
  );
  const [feedback, setFeedback] = useState<string | null>(
    alreadyCompleted ? "Completed — you can review or continue." : null,
  );
  const [revealedClues, setRevealedClues] = useState(0);

  // Reset local interaction state when switching to a different block
  useEffect(() => {
    if (alreadyCompleted) {
      const okChoice = block.choices?.find((c) => c.ok)?.id ?? null;
      setSelectedChoiceId(okChoice);
      setWrongChoiceIds([]);
      setAnswerInput(!isChoiceMode ? expectedAnswer : "");
      setShortAnswerSolved(!isChoiceMode);
      setFeedback("Completed — you can review or continue.");
      setRevealedClues(0);
      onValidityChange(true);
    } else {
      setSelectedChoiceId(null);
      setWrongChoiceIds([]);
      setAnswerInput("");
      setShortAnswerSolved(false);
      setFeedback(null);
      setRevealedClues(0);
      onValidityChange(false);
    }
  }, [block.id, alreadyCompleted, isChoiceMode, expectedAnswer, block.choices, onValidityChange]);

  const handleSelectChoice = (choiceId: string, choiceText: string) => {
    setSelectedChoiceId(choiceId);
    const correct = isChoiceCorrect(block, choiceId);
    if (correct) {
      setFeedback("Nice work — that is the right answer.");
      onAttemptRecorded(true);
      onValidityChange(true);
    } else {
      setWrongChoiceIds((prev) =>
        prev.includes(choiceId) ? prev : [...prev, choiceId],
      );
      setFeedback("Not quite yet. Try another answer.");
      onAttemptRecorded(false, choiceText);
      onValidityChange(false);
    }
  };

  const handleCheckShortAnswer = (e?: FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = answerInput.trim();
    if (!trimmed) {
      setFeedback("Type your answer first.");
      return;
    }

    if (isShortAnswerCorrect(trimmed, expectedAnswer)) {
      setShortAnswerSolved(true);
      setFeedback("Correct — well solved.");
      onAttemptRecorded(true);
      onValidityChange(true);
      // Allow Enter key on solved answer to submit immediately
      if (shortAnswerSolved) {
        onRequestSubmit();
      }
    } else {
      setShortAnswerSolved(false);
      setFeedback("Not quite yet. Check the clue or try a different word.");
      onAttemptRecorded(false, trimmed);
      onValidityChange(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {block.passage && block.passage.length > 0 && (
        <div
          className="rounded-2xl px-4 py-3.5 text-[15px] leading-relaxed"
          style={{
            backgroundColor: "rgba(255, 255, 255, 0.52)",
            border: `1px solid ${face.accentBorder}`,
            color: face.ink,
          }}
        >
          {block.passage.map((sentence, idx) => (
            <p key={idx} className={idx > 0 ? "mt-2" : ""}>
              {sentence}
            </p>
          ))}
        </div>
      )}

      <p
        className="text-[16px] font-semibold leading-snug"
        style={{ color: face.ink }}
      >
        {block.instr}
      </p>

      {isChoiceMode ? (
        <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={block.title}>
          {block.choices!.map((choice, idx) => {
            const isSelected = selectedChoiceId === choice.id;
            const isCorrectPick = isSelected && Boolean(choice.ok);
            const isWrongTried = wrongChoiceIds.includes(choice.id);

            return (
              <button
                key={choice.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectChoice(choice.id, choice.text)}
                className="group flex w-full items-center gap-3 rounded-full px-4 py-3 text-left text-[15px] font-semibold transition-transform duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  backgroundColor: isCorrectPick
                    ? face.ink
                    : isWrongTried
                      ? "rgba(248, 113, 113, 0.24)"
                      : "rgba(255, 255, 255, 0.72)",
                  color: isCorrectPick ? face.bg : face.ink,
                  border: isCorrectPick
                    ? `2px solid ${face.ink}`
                    : isWrongTried
                      ? "2px solid rgba(185, 28, 28, 0.45)"
                      : `1.5px solid ${face.accentBorder}`,
                }}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums"
                  style={{
                    backgroundColor: isCorrectPick
                      ? face.bg
                      : "rgba(0, 0, 0, 0.08)",
                    color: face.ink,
                  }}
                >
                  {isCorrectPick ? "✓" : CHOICE_LETTERS[idx] ?? idx + 1}
                </span>
                <span className="flex-1 leading-snug">{choice.text}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleCheckShortAnswer} className="flex flex-col gap-3">
          <label
            htmlFor={`answer-input-${block.id}`}
            className="text-xs font-bold uppercase tracking-[0.14em]"
            style={{ color: face.ink, opacity: 0.75 }}
          >
            Your Answer
          </label>
          <div className="flex items-center gap-2">
            <input
              id={`answer-input-${block.id}`}
              type="text"
              value={answerInput}
              onChange={(e) => {
                setAnswerInput(e.target.value);
                if (shortAnswerSolved) {
                  setShortAnswerSolved(false);
                  onValidityChange(false);
                }
              }}
              placeholder={block.answerPlaceholder ?? "Type your answer..."}
              autoComplete="off"
              className="w-full rounded-full px-4 py-3 text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.85)",
                color: face.ink,
                border: `1.5px solid ${face.accentBorder}`,
              }}
            />
            <button
              type="submit"
              className="shrink-0 whitespace-nowrap rounded-full px-4 py-3 text-sm font-bold transition-transform duration-150 active:scale-[0.98]"
              style={{
                backgroundColor: face.ink,
                color: face.bg,
              }}
            >
              Check
            </button>
          </div>

          {clues.length > 0 && (
            <div className="flex flex-col gap-2 pt-1">
              {revealedClues < clues.length && (
                <button
                  type="button"
                  onClick={() => setRevealedClues((c) => Math.min(clues.length, c + 1))}
                  className="self-start text-xs font-bold underline underline-offset-4 opacity-85 hover:opacity-100"
                  style={{ color: face.ink }}
                >
                  Need a clue? ({clues.length - revealedClues} left)
                </button>
              )}
              {revealedClues > 0 && (
                <ul className="flex flex-col gap-1.5 text-sm">
                  {clues.slice(0, revealedClues).map((clue, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl px-3.5 py-2 font-medium"
                      style={{
                        backgroundColor: "rgba(255, 255, 255, 0.48)",
                        color: face.ink,
                      }}
                    >
                      Clue {idx + 1}: {clue}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </form>
      )}

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          className="text-sm font-bold"
          style={{ color: face.ink }}
        >
          {feedback}
        </p>
      )}
    </div>
  );
}
