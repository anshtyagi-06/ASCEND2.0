import { Bookmark, ListChecks, Search } from "lucide-react";
import QuizRunner from "@/components/quiz-runner";
import { ActionForm, ConfirmAction, IconSubmit, ModalForm } from "@/components/forms";
import { Badge, Empty, Panel, SectionTitle, StatCard } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getQuestions } from "@/lib/queries";
import { addQuestion, deleteQuestion, importQuestions, toggleQuestionBookmark, updateQuestion } from "@/lib/actions";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  "GATE ECE",
  "Engineering Mathematics",
  "Digital Electronics",
  "Signals and Systems",
  "Network Theory",
  "Analog Circuits",
  "Computer Architecture",
  "Programming",
  "DSA",
  "Python",
  "AI/ML",
];

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; difficulty?: string; origin?: string }>;
}) {
  const user = await requireUser();
  const [questions, params] = await Promise.all([getQuestions(user.id), searchParams]);
  const query = (params.q ?? "").trim().toLowerCase();
  const category = params.category ?? "all";
  const difficulty = params.difficulty ?? "all";
  const origin = params.origin ?? "all";

  const filtered = questions.filter((question) => {
    const matchesQuery =
      !query ||
      question.question.toLowerCase().includes(query) ||
      question.subject.toLowerCase().includes(query) ||
      question.topic.toLowerCase().includes(query) ||
      question.source.toLowerCase().includes(query);
    return (
      matchesQuery &&
      (category === "all" || question.category === category) &&
      (difficulty === "all" || question.difficulty === difficulty) &&
      (origin === "all" || question.origin === origin)
    );
  });

  const byOrigin = ["user", "ai", "official"].map((name) => ({ name, count: questions.filter((question) => question.origin === name).length }));
  const bookmarks = questions.filter((question) => question.bookmarked).length;

  const questionFields = (question?: (typeof questions)[number]) => [
    { name: "question", label: "Question", type: "textarea" as const, required: true, full: true, rows: 3, defaultValue: question?.question },
    { name: "category", label: "Category", type: "select" as const, defaultValue: question?.category ?? "GATE ECE", options: CATEGORIES.map((name) => ({ value: name, label: name })) },
    { name: "subject", label: "Subject", defaultValue: question?.subject },
    { name: "topic", label: "Topic", defaultValue: question?.topic },
    { name: "difficulty", label: "Difficulty", type: "select" as const, defaultValue: question?.difficulty ?? "medium", options: ["easy", "medium", "hard"].map((name) => ({ value: name, label: name })) },
    { name: "option0", label: "Option A", defaultValue: question?.options[0] },
    { name: "option1", label: "Option B", defaultValue: question?.options[1] },
    { name: "option2", label: "Option C", defaultValue: question?.options[2] },
    { name: "option3", label: "Option D", defaultValue: question?.options[3] },
    { name: "correctIndex", label: "Correct option index (0-3)", type: "number" as const, min: 0, max: 3, defaultValue: question?.correctIndex ?? 0 },
    { name: "marks", label: "Marks", type: "number" as const, min: 1, max: 2, defaultValue: question?.marks ?? 1 },
    { name: "explanation", label: "Explanation", type: "textarea" as const, full: true, rows: 3, defaultValue: question?.explanation },
    { name: "origin", label: "Origin", type: "select" as const, defaultValue: question?.origin ?? "user", options: [
      { value: "user", label: "User created" },
      { value: "ai", label: "AI generated practice" },
      { value: "official", label: "Verified official question" },
    ] },
    { name: "year", label: "Year (only if official)", defaultValue: question?.year },
    { name: "source", label: "Source", defaultValue: question?.source ?? "Owner authored" },
    { name: "notes", label: "Personal notes", type: "textarea" as const, full: true, rows: 2, defaultValue: question?.notes },
  ];

  return (
    <div className="space-y-7">
      <header className="relative overflow-hidden rounded-3xl border border-white/8 bg-gradient-to-br from-graphite/80 via-midnight/70 to-void/90 p-6 sm:p-8" data-reveal>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-electric/20 blur-3xl" />
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-30" />
        <p className="font-display text-[0.62rem] tracking-[0.3em] text-cyber uppercase">Question Bank &amp; Practice Engine</p>
        <h1 className="mt-3 text-2xl font-semibold sm:text-3xl">
          <span className="text-gradient">Practice, review mistakes, track accuracy</span>
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
          One central bank for GATE ECE, engineering mathematics, digital electronics, signals &amp; systems, network theory, analog circuits,
          computer architecture, programming, DSA, Python and AI/ML. Every question is labelled user / AI-generated / official — nothing is
          misrepresented as an official past paper.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Badge tone="cyan">{questions.length} questions</Badge>
          <Badge tone="violet">{bookmarks} bookmarked</Badge>
          {byOrigin.map((entry) => (
            <Badge key={entry.name} tone="blue">
              {entry.name}: {entry.count}
            </Badge>
          ))}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Questions stored" value={questions.length} sub="Searchable and filterable" accent="#4285FF" icon={<ListChecks className="h-4 w-4" />} />
        <StatCard label="Official questions" value={byOrigin.find((entry) => entry.name === "official")?.count ?? 0} sub="Only labelled official when verified" accent="#26D9FF" />
        <StatCard label="Bookmarked" value={bookmarks} sub="Marked for revision" accent="#C05BFF" icon={<Bookmark className="h-4 w-4" />} />
        <StatCard label="Categories covered" value={new Set(questions.map((question) => question.category)).size} sub={`of ${CATEGORIES.length} categories`} accent="#8657FF" />
      </div>

      <section>
        <SectionTitle title="Practice engine" subtitle="Random practice, subject-wise practice, timed quizzes, mistake review and bookmarked-only revision." />
        <QuizRunner
          questions={questions.map((q) => ({
            id: q.id,
            category: q.category,
            subject: q.subject,
            topic: q.topic,
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            difficulty: q.difficulty,
            marks: q.marks,
            origin: q.origin,
            source: q.source,
            bookmarked: q.bookmarked,
          }))}
        />
      </section>

      <Panel>
        <SectionTitle
          title="Question bank"
          subtitle="Add, edit, delete, search, filter and bookmark questions. Import a JSON array to bulk-load your own questions."
          right={
            <div className="flex flex-wrap gap-2">
              <ModalForm trigger="Add question" title="Add a question" action={addQuestion} submitLabel="Save question" fields={questionFields()} />
              <ModalForm
                trigger="Import JSON"
                title="Import questions from JSON"
                description="Paste an array of objects: question, options[], correctIndex, explanation, category, subject, topic, difficulty, marks, source, origin."
                action={importQuestions}
                submitLabel="Import"
                columns={1}
                fields={[{ name: "payload", label: "JSON payload", type: "textarea", rows: 10, required: true, full: true }]}
              />
            </div>
          }
        />
        <form method="GET" className="flex flex-wrap items-end gap-2">
          <div className="min-w-[200px] flex-1">
            <label className="label" htmlFor="q-search">Search</label>
            <input id="q-search" name="q" defaultValue={params.q ?? ""} placeholder="Search question text, subject, topic, source…" className="field" />
          </div>
          <div>
            <label className="label" htmlFor="q-category">Category</label>
            <select id="q-category" name="category" defaultValue={category} className="field max-w-[190px]">
              <option value="all">All categories</option>
              {CATEGORIES.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="q-difficulty">Difficulty</label>
            <select id="q-difficulty" name="difficulty" defaultValue={difficulty} className="field max-w-[140px]">
              <option value="all">All</option>
              {["easy", "medium", "hard"].map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="q-origin">Origin</label>
            <select id="q-origin" name="origin" defaultValue={origin} className="field max-w-[170px]">
              <option value="all">All origins</option>
              <option value="user">User created</option>
              <option value="ai">AI generated</option>
              <option value="official">Official</option>
            </select>
          </div>
          <button type="submit" className="inline-flex items-center gap-2 rounded-xl border border-electric/40 bg-gradient-to-r from-electric/25 to-neon/25 px-4 py-2 text-sm text-soft transition-all hover:border-electric/70">
            <Search className="h-4 w-4" /> Filter
          </button>
        </form>
        <p className="mt-2 text-[0.66rem] text-muted">Showing {filtered.length} of {questions.length} questions.</p>
      </Panel>

      {filtered.length === 0 ? (
        <Empty title="No questions match this filter" hint="Adjust the filters or add a new question to the bank." />
      ) : (
        <div className="space-y-3">
          {filtered.map((question) => (
            <article key={question.id} className="glass rounded-2xl p-5" data-reveal>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[0.62rem]">
                    <Badge tone="cyan">{question.category}</Badge>
                    {question.subject ? <span className="text-muted">{question.subject}</span> : null}
                    {question.topic ? <span className="text-muted">· {question.topic}</span> : null}
                    <Badge tone={question.difficulty === "easy" ? "success" : question.difficulty === "hard" ? "danger" : "warn"}>{question.difficulty}</Badge>
                    <Badge tone={question.origin === "official" ? "success" : question.origin === "user" ? "blue" : "violet"}>
                      {question.origin === "official" ? "official" : question.origin === "user" ? "user created" : "AI generated"}
                    </Badge>
                    <span className="text-muted">{question.marks} mark{question.marks === 1 ? "" : "s"}</span>
                    {question.year ? <span className="text-muted">· {question.year}</span> : null}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-soft/95">{question.question}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <IconSubmit action={toggleQuestionBookmark} payload={{ id: question.id }} title="Bookmark / unbookmark">
                    <Bookmark className="h-3 w-3" />
                  </IconSubmit>
                  <ModalForm
                    trigger="Edit"
                    title="Edit question"
                    action={updateQuestion}
                    submitLabel="Save changes"
                    tone="ghost"
                    fields={questionFields(question)}
                  >
                    <input type="hidden" name="id" value={question.id} />
                  </ModalForm>
                  <ConfirmAction action={deleteQuestion} payload={{ id: question.id }} confirmText="Delete this question?" />
                </div>
              </div>

              <details className="mt-3">
                <summary className="cursor-pointer text-[0.68rem] text-cyber">Show options, answer &amp; explanation</summary>
                <ol className="mt-3 space-y-1.5">
                  {question.options.map((option, index) => (
                    <li
                      key={`${question.id}-${index}`}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        index === question.correctIndex ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-100" : "border-white/8 text-muted"
                      }`}
                    >
                      {String.fromCharCode(65 + index)}. {option}
                    </li>
                  ))}
                </ol>
                {question.explanation ? <p className="mt-3 text-xs leading-relaxed text-muted">{question.explanation}</p> : null}
                <p className="mt-2 text-[0.62rem] text-muted/80">Source: {question.source || "not specified"}</p>
                {question.notes ? <p className="mt-1 text-[0.66rem] text-muted">Your note: {question.notes}</p> : null}
              </details>
            </article>
          ))}
        </div>
      )}

      <Panel>
        <SectionTitle title="Quick add" subtitle="Fast entry for practice questions you write yourself." />
        <ActionForm
          action={addQuestion}
          columns={2}
          submitLabel="Add to bank"
          fields={[
            { name: "question", label: "Question", type: "textarea", required: true, full: true, rows: 2 },
            { name: "category", label: "Category", type: "select", defaultValue: "GATE ECE", options: CATEGORIES.map((name) => ({ value: name, label: name })) },
            { name: "subject", label: "Subject" },
            { name: "option0", label: "Option A" },
            { name: "option1", label: "Option B" },
            { name: "option2", label: "Option C" },
            { name: "option3", label: "Option D" },
            { name: "correctIndex", label: "Correct index (0-3)", type: "number", min: 0, max: 3, defaultValue: 0 },
            { name: "difficulty", label: "Difficulty", type: "select", defaultValue: "medium", options: ["easy", "medium", "hard"].map((name) => ({ value: name, label: name })) },
            { name: "explanation", label: "Explanation", type: "textarea", full: true, rows: 2 },
          ]}
        >
          <input type="hidden" name="origin" value="user" />
          <input type="hidden" name="source" value="Owner authored" />
          <input type="hidden" name="marks" value="1" />
        </ActionForm>
      </Panel>
    </div>
  );
}
