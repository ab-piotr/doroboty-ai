import { Textarea } from "@/components/ui/textarea";
import { MIN_APPLICATION_ANSWER_LENGTH, workSampleQuestions, type WorkSample } from "./model";

const hints: Record<keyof WorkSample, string> = {
  task: "Jaki był problem i kogo dotyczył.",
  ownPart: "Tylko Twoja część: decyzje, działania. Napisz też, co zrobili inni.",
  result: "Liczba, jeśli ją znasz. Może być też to, co się nie udało.",
};

/** Every question is optional; only a started answer that is too short is an error. */
export function workSampleStatus(value: WorkSample) {
  const started = workSampleQuestions.some(({ key }) => value[key].trim());
  const short = workSampleQuestions
    .filter(({ key }) => {
      const { length } = value[key].trim();
      return length > 0 && length < MIN_APPLICATION_ANSWER_LENGTH;
    })
    .map(({ key }) => key);
  return { started, short };
}

export function WorkSampleFields({
  value,
  onChange,
  attempted,
  disabled,
}: {
  value: WorkSample;
  onChange: (value: WorkSample) => void;
  attempted: boolean;
  disabled: boolean;
}) {
  const { short } = workSampleStatus(value);
  return (
    <section
      className="application-form-section work-sample-form"
      aria-labelledby="work-sample-title"
    >
      <div>
        <h3 id="work-sample-title">Jeden przykład Twojej pracy</h3>
        <p className="application-help">
          Nieobowiązkowe. Możesz odpowiedzieć na wszystkie pytania albo tylko na część. Każdy
          kandydat widzi te same trzy, a rekruter czyta odpowiedzi obok siebie.
        </p>
      </div>
      {workSampleQuestions.map(({ key, label }) => {
        const invalid = attempted && short.includes(key);
        return (
          <div className="work-sample-question" key={key}>
            <label htmlFor={`sample-${key}`}>{label}</label>
            <p className="application-help" id={`sample-${key}-hint`}>
              {hints[key]}
            </p>
            <Textarea
              id={`sample-${key}`}
              rows={3}
              maxLength={2000}
              disabled={disabled}
              aria-invalid={invalid || undefined}
              aria-describedby={`sample-${key}-hint${invalid ? ` sample-${key}-error` : ""}`}
              value={value[key]}
              onChange={(event) => onChange({ ...value, [key]: event.target.value })}
            />
            {invalid && (
              <p className="error-message" role="alert" id={`sample-${key}-error`}>
                Napisz co najmniej {MIN_APPLICATION_ANSWER_LENGTH} znaków (obecnie:{" "}
                {value[key].trim().length}).
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** Questions with the submitted answers, shown next to the application itself. */
export function WorkSampleAnswers({ value }: { value?: WorkSample }) {
  return (
    <section className="work-sample-answers" aria-labelledby="work-sample-answers-title">
      <h3 id="work-sample-answers-title">Przykład pracy</h3>
      <dl>
        {workSampleQuestions.map(({ key, label }) => (
          <div key={key}>
            <dt>{label}</dt>
            <dd>{value?.[key] || <MissingAnswer />}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function MissingAnswer() {
  return (
    <span className="comparison-missing">
      <span aria-hidden="true">—</span>
      <span className="sr-only">brak odpowiedzi</span>
    </span>
  );
}
