// PageAnswer.tsx -- first block of every forecast-quality page: the question, the answer in plain
// words, the sample with its interval (or the plain statement that none is published), and what the
// page does not show. Callers compute every figure from the page's own data file.
// Place it as a direct child of the page root: page-answer.css also puts a "swipe sideways" cue on
// the wide tables that follow it.
import type { ReactNode } from "react";
import "./page-answer.css";

export interface PageAnswerProps {
  question: string;
  answer: ReactNode;
  sample: ReactNode;
  notShown: ReactNode;
}

export function PageAnswer({ question, answer, sample, notShown }: PageAnswerProps) {
  return (
    <section className="pa" aria-label="The answer in short">
      <dl>
        <div><dt>Question</dt><dd>{question}</dd></div>
        <div className="pa-main"><dt>Answer</dt><dd>{answer}</dd></div>
        <div><dt>Sample and interval</dt><dd>{sample}</dd></div>
        <div><dt>Not shown here</dt><dd>{notShown}</dd></div>
      </dl>
    </section>
  );
}
