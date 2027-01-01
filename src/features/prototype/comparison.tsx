import { useLayoutEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { BackLink } from "@/components/back-link";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { MatchScore } from "./match-score";
import {
  answeredCount,
  comparableApplications,
  currentPerson,
  MAX_REASON_LENGTH,
  SHORTLIST_SIZE,
  workSampleQuestions,
  type Application,
} from "./model";
import { MissingAnswer } from "./work-sample";
import { Empty, NotFound, PageTitle } from "./shell";
import { usePrototype } from "./store";

const dateFormat = new Intl.DateTimeFormat("pl-PL", { dateStyle: "medium" });
const scopes = [
  { key: "all", label: "Wszyscy", test: () => true },
  { key: "with", label: "Z odpowiedziami", test: (x: Application) => Boolean(x.workSample) },
  { key: "without", label: "Bez odpowiedzi", test: (x: Application) => !x.workSample },
];
const scoreBands = [
  { key: "high", label: "90 i więcej", test: (x: Application) => x.score >= 90 },
  { key: "mid", label: "80–89", test: (x: Application) => x.score >= 80 && x.score < 90 },
  { key: "low", label: "poniżej 80", test: (x: Application) => x.score < 80 },
];
const byDate = {
  key: "date",
  label: "data zgłoszenia",
  text: "według daty zgłoszenia, nie oceny",
  value: () => 0,
};
const sorts = [
  byDate,
  {
    key: "score",
    label: "Match Score",
    text: "od najwyższego Match Score",
    value: (x: Application) => x.score,
  },
  {
    key: "answers",
    label: "liczba odpowiedzi",
    text: "od największej liczby odpowiedzi",
    value: (x: Application) => answeredCount(x.workSample),
  },
];
function answersTag(count: number) {
  if (!count) return "bez odpowiedzi";
  return count === workSampleQuestions.length
    ? "komplet odpowiedzi"
    : `odpowiedzi: ${count} z ${workSampleQuestions.length}`;
}
const steps = ["Wybór ze zgłoszeń", "Porównanie przykładów", "Co się zmieniło"];

/** Links from the candidate list to the comparison of each own offer. */
export function ComparisonLinks({ jobId }: { jobId?: string }) {
  const { state } = usePrototype();
  const person = currentPerson(state)!;
  const jobs = state.jobs
    .filter((job) => job.companyId === person.companyId && (!jobId || job.id === jobId))
    .map((job) => ({ job, count: comparableApplications(state, job.id).length }))
    .filter(
      ({ job, count }) => count >= 2 || state.shortlists.some((list) => list.jobId === job.id),
    );
  if (!jobs.length) return null;
  return (
    <section className="comparison-entry" aria-label="Porównanie kandydatów">
      {jobs.map(({ job, count }) => (
        <div className="prototype-panel" key={job.id}>
          <div>
            <h2>Od kogo zacząć?</h2>
            <p>
              {job.title} · otwarte zgłoszenia: {count}
            </p>
          </div>
          <Link className={buttonVariants()} to={`/app/porownanie/${job.id}`}>
            Porównaj kandydatów
          </Link>
        </div>
      ))}
    </section>
  );
}

/** Toggle buttons with counts; the caller decides whether one or several can be on. */
function FilterGroup({
  label,
  options,
  active,
  onToggle,
}: {
  label: string;
  options: { key: string; label: string; count?: number }[];
  active: string[];
  onToggle: (key: string) => void;
}) {
  return (
    <div className="comparison-filter" role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      {options.map((option) => (
        <Button
          key={option.key}
          size="xs"
          variant={active.includes(option.key) ? "default" : "outline"}
          aria-pressed={active.includes(option.key)}
          onClick={() => onToggle(option.key)}
        >
          {option.label}
          {option.count !== undefined && ` (${option.count})`}
        </Button>
      ))}
    </div>
  );
}

function Names({
  title,
  items,
  reasons,
}: {
  title: string;
  items: Application[];
  reasons?: Record<string, string>;
}) {
  return (
    <section className="record-sheet">
      <h2>{title}</h2>
      {items.length ? (
        <ul>
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/app/kandydaci/${item.id}`}>{item.candidateName}</Link>
              {reasons && (
                <p className={reasons[item.id] ? undefined : "record-caption"}>
                  {reasons[item.id] || "Nie zapisano powodu."}
                </p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="record-caption">Nikt</p>
      )}
    </section>
  );
}

export function ComparisonPage() {
  const { jobId } = useParams();
  const { state, run } = usePrototype();
  const person = currentPerson(state)!;
  const [selected, setSelected] = useState<string[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [scope, setScope] = useState("all");
  const [bands, setBands] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState(byDate.key);
  const [confirming, setConfirming] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const job = state.jobs.find((x) => x.id === jobId && x.companyId === person.companyId);
  const saved = state.shortlists.find((x) => x.jobId === jobId);
  const step = !saved ? 0 : !saved.second.length ? 1 : 2;

  useLayoutEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);

  if (!job) return <NotFound />;
  const applications = comparableApplications(state, job.id);
  // Filters only hide rows; they never reorder them or clear a choice.
  const inScope = scopes.find((x) => step === 1 && x.key === scope)?.test ?? (() => true);
  const inBands = (item: Application) =>
    !bands.length || scoreBands.some((band) => bands.includes(band.key) && band.test(item));
  // Applications arrive by date and the sort is stable, so equal values keep that order.
  const sort = sorts.find((x) => x.key === sortKey) ?? byDate;
  const visible = applications
    .filter((x) => inScope(x) && inBands(x))
    .sort((a, b) => sort.value(b) - sort.value(a));
  const hiddenChoices = selected.filter((id) => !visible.some((x) => x.id === id)).length;
  const groups = [
    { label: "Z odpowiedziami", items: visible.filter((x) => x.workSample) },
    { label: "Bez odpowiedzi", items: visible.filter((x) => !x.workSample) },
  ].filter((group) => group.items.length);
  const size = Math.min(SHORTLIST_SIZE, applications.length);
  const byIds = (ids: string[]) => state.applications.filter((x) => ids.includes(x.id));

  function toggle(id: string, checked: boolean) {
    setSelected((current) => (checked ? [...current, id] : current.filter((x) => x !== id)));
  }
  function save() {
    const round = step === 0 ? "first" : "second";
    moveFocus.current = true;
    if (run({ type: "shortlist", jobId: job!.id, round, applicationIds: selected, reasons })) {
      setSelected([]);
      setReasons({});
      setBands([]);
      setSortKey(byDate.key);
    } else moveFocus.current = false;
  }
  const choice = (item: Application) => {
    const checked = selected.includes(item.id);
    return (
      <label className="comparison-choice">
        <Checkbox
          checked={checked}
          disabled={!checked && selected.length >= size}
          onCheckedChange={(value) => toggle(item.id, value)}
          aria-label={`Wybierz: ${item.candidateName}`}
        />
        <span aria-hidden="true">Wybieram</span>
      </label>
    );
  };

  return (
    <div className="comparison">
      <BackLink to="/app/kandydaci">Kandydaci</BackLink>
      <PageTitle>Od kogo zacząć?</PageTitle>
      <ol className="comparison-steps" aria-label="Etapy porównania">
        {steps.map((label, index) => (
          <li key={label} aria-current={index === step ? "step" : undefined}>
            {index + 1}. {label}
          </li>
        ))}
      </ol>
      <h2 ref={heading} tabIndex={-1} className="comparison-heading">
        {
          [
            `Wybierz osoby do rozmowy (maks. ${size})`,
            `Wybierz jeszcze raz (maks. ${size})`,
            "Jak przykłady zmieniły wybór",
          ][step]
        }
      </h2>
      {step === 0 && (
        <p className="comparison-lead">
          {job.title} · otwarte zgłoszenia: {applications.length}. Kolejność {sort.text}. Na razie
          widzisz tylko zgłoszenia. Przykłady pracy pokażemy po zapisaniu wyboru.
        </p>
      )}
      {step === 1 && (
        <p className="comparison-lead">
          {job.title} · otwarte zgłoszenia: {applications.length}. Każdy dostał te same trzy
          pytania. W każdej grupie kolejność {sort.text}. Podział mówi tylko, czy osoba
          odpowiedziała na co najmniej jedno pytanie. Wybierz tylko osoby, które Cię przekonują; nie
          musi ich być {size}.
        </p>
      )}
      {step < 2 && !applications.length && <Empty>Brak otwartych zgłoszeń na tę ofertę.</Empty>}

      {step < 2 && applications.length > 0 && (
        <div className="comparison-filters">
          {step === 1 && (
            <FilterGroup
              label="Pokaż"
              options={scopes.map((x) => ({
                ...x,
                count: applications.filter((item) => x.test(item) && inBands(item)).length,
              }))}
              active={[scope]}
              onToggle={setScope}
            />
          )}
          <FilterGroup
            label="Match Score"
            options={scoreBands.map((x) => ({
              ...x,
              count: applications.filter((item) => x.test(item) && inScope(item)).length,
            }))}
            active={bands}
            onToggle={(key) =>
              setBands((current) =>
                current.includes(key) ? current.filter((x) => x !== key) : [...current, key],
              )
            }
          />
          <FilterGroup
            label="Sortuj"
            options={sorts.filter((x) => step === 1 || x.key !== "answers")}
            active={[sort.key]}
            onToggle={setSortKey}
          />
          <p role="status" className="sr-only">
            Widoczne zgłoszenia: {visible.length} z {applications.length}, kolejność {sort.text}
          </p>
        </div>
      )}
      {step < 2 && applications.length > 0 && !visible.length && (
        <Empty>Brak zgłoszeń dla wybranych filtrów.</Empty>
      )}

      {step === 0 && visible.length > 0 && (
        <ul className="comparison-panel comparison-list" aria-label="Zgłoszenia">
          {visible.map((item) => (
            <li key={item.id} className="comparison-row comparison-row-application">
              <div className="comparison-person">
                <strong>{item.candidateName}</strong>
                <p>{dateFormat.format(new Date(item.events[0].at))}</p>
                <MatchScore score={item.score} />
              </div>
              <div className="comparison-answer">
                <p>{item.answer}</p>
                <details>
                  <summary>
                    Treść CV<span className="sr-only">: {item.candidateName}</span>
                  </summary>
                  <p>{item.cv}</p>
                </details>
              </div>
              {choice(item)}
            </li>
          ))}
        </ul>
      )}

      {step === 1 && visible.length > 0 && (
        <div className="comparison-panel">
          <div className="comparison-columns" aria-hidden="true">
            <span>Kandydat</span>
            {workSampleQuestions.map(({ key, short }) => (
              <span key={key}>{short}</span>
            ))}
            <span>Wybór</span>
          </div>
          {groups.map((group) => (
            <section key={group.label} className="comparison-group">
              <h3>
                {group.label} · {group.items.length}
              </h3>
              <ul className="comparison-list" aria-label={group.label}>
                {group.items.map((item) => (
                  <li key={item.id} className="comparison-row comparison-row-sample">
                    <div className="comparison-person">
                      <strong>{item.candidateName}</strong>
                      <p>{dateFormat.format(new Date(item.events[0].at))}</p>
                      <MatchScore score={item.score} />
                      <ul className="comparison-tags">
                        <li>{answersTag(answeredCount(item.workSample))}</li>
                      </ul>
                    </div>
                    <div>
                      <dl>
                        {workSampleQuestions.map(({ key, short }) => (
                          <div key={key}>
                            <dt>{short}</dt>
                            <dd>{item.workSample?.[key] || <MissingAnswer />}</dd>
                          </div>
                        ))}
                      </dl>
                      <details className="comparison-application">
                        <summary>
                          Zgłoszenie i CV<span className="sr-only">: {item.candidateName}</span>
                        </summary>
                        <h3>Dlaczego pasujesz do tej roli?</h3>
                        <p>{item.answer}</p>
                        <h3>Treść CV</h3>
                        <p>{item.cv}</p>
                      </details>
                    </div>
                    {choice(item)}
                    {selected.includes(item.id) && (
                      <div className="comparison-reason">
                        <label htmlFor={`reason-${item.id}`}>
                          Co Cię przekonało? <span>(nieobowiązkowe)</span>
                          <span className="sr-only">: {item.candidateName}</span>
                        </label>
                        <Input
                          id={`reason-${item.id}`}
                          maxLength={MAX_REASON_LENGTH}
                          value={reasons[item.id] ?? ""}
                          onChange={(event) =>
                            setReasons({ ...reasons, [item.id]: event.target.value })
                          }
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {step < 2 && applications.length > 0 && (
        <div className="comparison-bar">
          <p role="status">
            Wybrano {selected.length}, maks. {size}
            {hiddenChoices > 0 && ` (ukryte przez filtr: ${hiddenChoices})`}
          </p>
          <Button disabled={!selected.length} onClick={save}>
            {step === 0 ? "Zapisz i pokaż przykłady" : "Zapisz drugi wybór"}
          </Button>
        </div>
      )}

      {step === 2 && saved && (
        <>
          <div className="comparison-result">
            <Names
              title="Bez zmian"
              items={byIds(saved.second.filter((x) => saved.first.includes(x)))}
              reasons={saved.reasons}
            />
            <Names
              title="Nowe osoby"
              items={byIds(saved.second.filter((x) => !saved.first.includes(x)))}
              reasons={saved.reasons}
            />
            <Names
              title="Już nie wybrane"
              items={byIds(saved.first.filter((x) => !saved.second.includes(x)))}
            />
          </div>
          <p className="comparison-lead">
            Wybór nie zmienia etapu rekrutacji. Zaproszenie wyślesz po otwarciu kandydata.
          </p>
        </>
      )}
      {saved && (
        <Button variant="outline" onClick={() => setConfirming(true)}>
          Zacznij wybór od nowa
        </Button>
      )}
      <p className="record-caption comparison-note">
        Prototyp: kandydaci, wyniki i odpowiedzi są przykładowe. AI nie ocenia przykładów.
      </p>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Zacząć wybór od nowa?"
        description="Usuniemy oba zapisane wybory dla tej oferty. Zgłoszenia i odpowiedzi zostaną."
        label="Zacznij od nowa"
        pending={false}
        onConfirm={() => {
          if (run({ type: "reset_shortlist", jobId: job.id })) {
            setSelected([]);
            setReasons({});
          }
          setConfirming(false);
        }}
      />
    </div>
  );
}
