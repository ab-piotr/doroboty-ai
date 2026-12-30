import { describe, expect, it } from "vitest";
import { comparableApplications, initialState, transition, stateSchema, type State } from "./model";
const time = "2026-11-03T10:00:00.000Z";
function as(state: State, id: string) {
  return transition(state, { type: "select_person", id });
}
function submitted() {
  const s = as(initialState(), "candidate-anna");
  return transition(
    s,
    {
      type: "submit",
      jobId: s.jobs[0].id,
      notes: "Original notes",
      generated: "Generated copy",
      answer: "Approved application with sufficient context.",
      consent: true,
    },
    time,
    "application-anna",
  );
}
describe("coherent browser scenario", () => {
  it("requires approval and prevents duplicate applications", () => {
    const s = as(initialState(), "candidate-anna");
    const input = {
      type: "submit" as const,
      jobId: s.jobs[0].id,
      notes: "",
      generated: "",
      answer: "Approved application with sufficient context.",
      consent: false,
    };
    expect(() => transition(s, input, time)).toThrow("Zatwierdź");
    expect(() => transition(submitted(), { ...input, consent: true }, time)).toThrow("już wysłana");
    expect(s.applications).toHaveLength(initialState().applications.length);
  });
  it("preserves approved sources while profile and notes evolve", () => {
    const s = submitted();
    const app = s.applications.at(-1)!;
    const changed = transition(s, {
      type: "profile",
      value: {
        name: "Updated Name",
        headline: "Updated Headline",
        bio: "Changed",
        location: "Wrocław",
      },
    });
    expect(changed.applications.at(-1)).toEqual(app);
    expect(app.candidateName).toBe("Anna Kowalska");
    expect(app.sourceNotes).toBe("Original notes");
    expect(app.generatedAnswer).toBe("Generated copy");
  });
  it("supports employer review through conversation and continuation without skipping stages", () => {
    let s = as(submitted(), "employer-brightlabs");
    expect(() =>
      transition(
        s,
        { type: "stage", applicationId: "application-anna", stage: "continued", note: "" },
        time,
      ),
    ).toThrow();
    for (const stage of [
      "reviewed",
      "interview_invited",
      "first_conversation_held",
      "continued",
      "hired",
    ] as const)
      s = transition(
        s,
        { type: "stage", applicationId: "application-anna", stage, note: "Employer note" },
        time,
      );
    expect(s.applications.at(-1)?.stage).toBe("hired");
    expect(s.applications.at(-1)?.events).toHaveLength(6);
  });
  it("rejects another employer’s stage writes and another candidate’s withdrawal", () => {
    expect(() =>
      transition(
        as(submitted(), "employer-northstar"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    expect(() =>
      transition(
        as(submitted(), "candidate-marek"),
        { type: "withdraw", applicationId: "application-anna" },
        time,
      ),
    ).toThrow();
  });
  it("makes withdrawal terminal and keeps drafts and saved jobs person-specific", () => {
    let s = submitted();
    s = transition(s, { type: "withdraw", applicationId: "application-anna" }, time);
    expect(() =>
      transition(
        as(s, "employer-brightlabs"),
        { type: "stage", applicationId: "application-anna", stage: "reviewed", note: "" },
        time,
      ),
    ).toThrow();
    s = transition(s, {
      type: "draft",
      jobId: s.jobs[1].id,
      notes: "Notes",
      generated: "Output",
      answer: "Edited",
    });
    s = transition(s, { type: "toggle_saved", jobId: s.jobs[1].id });
    expect(s.drafts[0].candidateId).toBe("candidate-anna");
    expect(s.saved[0].candidateId).toBe("candidate-anna");
  });
  it("validates broken references, duplicate submissions and invalid histories on import", () => {
    const s = submitted();
    s.applications.push({ ...s.applications.at(-1)!, id: "another-id" });
    expect(stateSchema.safeParse(s).success).toBe(false);
    const broken = submitted();
    broken.applications.at(-1)!.events.push({ stage: "hired", at: time, note: "" });
    broken.applications.at(-1)!.stage = "hired";
    expect(stateSchema.safeParse(broken).success).toBe(false);
    const unknown = initialState();
    unknown.jobs[0].companyId = "missing";
    expect(stateSchema.safeParse(unknown).success).toBe(false);
  });
  it("only publishes own-company jobs and keeps submitted job snapshots unchanged", () => {
    const state = as(submitted(), "employer-brightlabs");
    const updated = { ...state.jobs[0], title: "Updated public role" };
    const result = transition(state, { type: "publish", job: updated });
    expect(result.jobs[0].title).toBe("Updated public role");
    expect(result.applications.at(-1)?.jobTitle).toBe("AI Product Manager");
    expect(() =>
      transition(as(state, "employer-northstar"), { type: "publish", job: updated }),
    ).toThrow();
    expect(() =>
      transition(state, { type: "publish", job: { ...updated, salaryMin: 500, salaryMax: 1 } }),
    ).toThrow();
  });
});

describe("work sample and recruiter comparison", () => {
  const value = {
    task: "Klienci czekali zbyt długo na odpowiedź.",
    ownPart: "Rozmawiałam z klientami i ustaliłam zakres.",
    result: "Czas odpowiedzi skrócił się o połowę.",
  };
  const employer = (state = initialState()) => as(state, "employer-brightlabs");
  const jobId = initialState().jobs[0].id;
  const ids = (state: State) => comparableApplications(state, jobId).map((x) => x.id);
  const choose = (state: State, round: "first" | "second", applicationIds: string[]) =>
    transition(state, { type: "shortlist", jobId, round, applicationIds });

  it("stores all, some or no answers with the application and rejects a too short one", () => {
    const action = {
      type: "submit" as const,
      jobId: initialState().jobs[1].id,
      notes: "",
      generated: "",
      answer: "Prowadziłam podobne wdrożenia przez dwa lata.",
      consent: true,
    };
    const candidate = as(initialState(), "candidate-anna");
    const last = (state: State) => state.applications.at(-1)?.workSample;
    expect(last(transition(candidate, { ...action, workSample: value }))).toEqual(value);
    expect(last(transition(candidate, action))).toBeUndefined();
    const some = { ...value, result: "" };
    expect(last(transition(candidate, { ...action, workSample: some }))).toEqual(some);
    const none = { task: "", ownPart: "", result: "" };
    expect(() => transition(candidate, { ...action, workSample: none })).toThrow();
    const partial = { ...value, ownPart: "krótko" };
    expect(() => transition(candidate, { ...action, workSample: partial })).toThrow();
    const draft = transition(candidate, { ...action, type: "draft", workSample: partial });
    expect(draft.drafts.at(-1)?.workSample).toEqual(partial);
  });
  it("lists open applications by submission date, not score", () => {
    const list = comparableApplications(submitted(), jobId);
    const dates = list.map((x) => x.events[0].at);
    expect(list).toHaveLength(61);
    expect(dates).toEqual([...dates].sort());
    const scores = list.map((x) => x.score);
    expect(scores).not.toEqual([...scores].sort((a, b) => b - a));
  });
  it("requires one to five people per round, in order, and keeps the first unchanged", () => {
    const s = employer();
    const open = ids(s);
    expect(() => choose(s, "second", open.slice(0, 5))).toThrow("pierwszy wybór");
    expect(() => choose(s, "first", [])).toThrow("co najmniej jedną");
    expect(() => choose(s, "first", open.slice(0, 6))).toThrow("5");
    expect(choose(s, "first", [open[0], open[0]]).shortlists[0].first).toEqual([open[0]]);
    const first = choose(s, "first", open.slice(0, 5));
    expect(() => choose(first, "first", open.slice(1, 6))).toThrow("już zapisany");
    const second = choose(first, "second", open.slice(2, 7));
    expect(second.shortlists).toEqual([
      { jobId, first: open.slice(0, 5), second: open.slice(2, 7), reasons: {} },
    ]);
    const reasoned = transition(first, {
      type: "shortlist",
      jobId,
      round: "second",
      applicationIds: open.slice(0, 2),
      reasons: { [open[0]]: " Jasny własny udział ", [open[1]]: " ", [open[5]]: "Niewybrana" },
    });
    expect(reasoned.shortlists[0].second).toEqual(open.slice(0, 2));
    expect(reasoned.shortlists[0].reasons).toEqual({ [open[0]]: "Jasny własny udział" });
    expect(transition(second, { type: "reset_shortlist", jobId }).shortlists).toEqual([]);
  });
  it("rejects another company and closed applications", () => {
    const s = initialState();
    expect(() => choose(as(s, "employer-northstar"), "first", ids(s).slice(0, 5))).toThrow(
      "własnej firmy",
    );
    const closed = transition(employer(), {
      type: "stage",
      applicationId: "application-example",
      stage: "rejected",
      note: "",
    });
    expect(ids(closed)).not.toContain("application-example");
    expect(() => choose(closed, "first", ids(s).slice(0, 5))).toThrow();
  });
  it("loads saves created before the comparison and rejects broken references", () => {
    const { shortlists, ...old } = initialState();
    expect(shortlists).toEqual([]);
    expect(stateSchema.parse(old).shortlists).toEqual([]);
    const broken = { ...initialState(), shortlists: [{ jobId, first: ["missing"], second: [] }] };
    expect(stateSchema.safeParse(broken).success).toBe(false);
  });
});
