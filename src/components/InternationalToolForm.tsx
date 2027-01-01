import { useRef, useState, type SubmitEvent } from 'react';
import { internationalCopy } from '../data/international';
import { tarotArt } from '../data/tarot-art';
import { analyticsHeaders, track } from '../lib/analytics';
import { browserSeed, browserTimezone } from '../lib/daily-browser';
import type { DailyReading } from '../lib/daily';
import { localizedCardName } from '../lib/localized-tarot';
import { siteLanguages, type InternationalLocale, type InternationalTool } from '../lib/site-locales';
import type { Reading } from '../lib/tools';
import { useClientReady } from '../lib/use-client-ready';

type InternationalResult = Reading | DailyReading;
const zoneExamples = [
  'Asia/Taipei',
  'Asia/Hong_Kong',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Europe/Madrid',
  'America/Mexico_City',
  'America/Bogota',
  'America/Buenos_Aires',
  'America/New_York',
  'UTC',
];
const defaultLines = [7, 8, 7, 8, 7, 8];

function ChineseName({ text }: { text: string }) {
  return <span lang="zh-Hans">{text}</span>;
}

function ToolResult({ result, locale }: { result: InternationalResult; locale: InternationalLocale }) {
  const copy = internationalCopy[locale];
  const labels = copy.prompts;
  if (result.kind === 'tarot') {
    const daily = 'daily' in result ? result.daily : undefined;
    return (
      <>
        {daily && (
          <p>
            <time dateTime={daily.date}>{daily.date}</time> · {daily.timezone}
          </p>
        )}
        <div className="international-result-grid">
          {result.cards.map((card, i) => {
            const name = localizedCardName(card.id, locale, card.en);
            return (
              <article key={card.id}>
                <img
                  src={tarotArt[card.id]}
                  alt=""
                  width={144}
                  height={240}
                  loading="lazy"
                  style={card.reversed ? { transform: 'rotate(180deg)' } : undefined}
                />
                <h3>{name}</h3>
                <p>
                  {result.cards.length === 1 ? labels.reflection : labels.positions[i]} ·{' '}
                  {card.reversed ? labels.reversed : labels.upright}
                </p>
              </article>
            );
          })}
        </div>
        {daily && <p>{labels.dailyPrompt}</p>}
      </>
    );
  }
  if (result.kind === 'iching') {
    return (
      <>
        <div className="international-result-grid">
          {(
            [
              ['original', labels.original],
              ['changed', labels.changed],
            ] as const
          ).map(([key, title]) => (
            <article key={key}>
              <h3>{title}</h3>
              <p>
                #{result[key].number} · <ChineseName text={result[key].zh} />
              </p>
            </article>
          ))}
        </div>
        <p>
          {labels.line}: {result.lines.join(' · ')}
        </p>
        <p>
          {labels.moving}: {result.moving.length ? result.moving.join(', ') : '—'}
        </p>
      </>
    );
  }
  if (result.kind === 'bazi') {
    const dayMaster = result.dayMaster;
    return (
      <>
        <p>
          {labels.master}: <ChineseName text={dayMaster.stem} /> ({dayMaster.pinyin})
        </p>
        <div className="international-result-grid">
          {result.pillars.map((pillar, i) => (
            <article key={pillar.key}>
              <h3>{labels.pillars[i]}</h3>
              <p>
                {pillar.value ? (
                  <>
                    <ChineseName text={pillar.value} /> · {pillar.pinyin}
                  </>
                ) : (
                  '—'
                )}
              </p>
            </article>
          ))}
        </div>
        <h3>{labels.elements}</h3>
        <p>{result.elements.map((element, i) => labels.elementNames[i] + ' ' + element.count).join(' · ')}</p>
        {!result.input.time && <p>{labels.omittedHour}</p>}
        {result.input.solarTime && <p>{labels.correctedClock}</p>}
        {result.warnings.some((warning) => warning.startsWith('Late Zi hour')) && <p>{labels.lateZi}</p>}
      </>
    );
  }
  return (
    <div className="international-result-grid">
      {result.palaces.map((palace) => (
        <article key={palace.branch}>
          <h3>
            {labels.palace} · <ChineseName text={palace.name} />
          </h3>
          {palace.isBody && <p>{labels.bodyPalace}</p>}
          <p>
            {labels.stars}:{' '}
            {palace.stars.length ? (
              <ChineseName text={palace.stars.map((star) => star.name).join(' · ')} />
            ) : (
              labels.noMajorStars
            )}
          </p>
        </article>
      ))}
    </div>
  );
}

export default function InternationalToolForm({
  kind,
  locale,
}: {
  kind: InternationalTool;
  locale: InternationalLocale;
}) {
  const ready = useClientReady();
  const copy = internationalCopy[locale];
  const labels = copy.prompts;
  const [unknownTime, setUnknownTime] = useState(false);
  const [solarTime, setSolarTime] = useState(false);
  const [manualLines, setManualLines] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<InternationalResult>();
  const requestInFlight = useRef(false);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const birth = kind === 'bazi' || kind === 'ziwei';

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || requestInFlight.current) return;
    const fields = new FormData(event.currentTarget);
    const field = (name: string) => String(fields.get(name) ?? '').trim();
    const correctSolarTime = solarTime && !unknownTime;
    if (kind === 'bazi' && (!field('timezone') || (correctSolarTime && !field('longitude')))) {
      setError(copy.invalid);
      return;
    }
    const resultLocale = locale === 'zh-Hant' ? 'zh' : 'en';
    const payload = {
      bazi: () => ({
        date: field('date'),
        time: unknownTime ? null : field('time'),
        timezone: field('timezone'),
        dayBoundary: field('dayBoundary'),
        solarTime: correctSolarTime,
        ...(correctSolarTime ? { longitude: Number(field('longitude')) } : {}),
      }),
      ziwei: () => ({ date: field('date'), time: field('time'), sex: field('sex') }),
      tarot: () => ({ count: Number(field('count')), reversals: fields.has('reversals') }),
      iching: () => (manualLines ? { lines: defaultLines.map((_, i) => Number(field('line-' + i))) } : {}),
      daily: () => ({ action: 'reveal', timezone: browserTimezone(), seed: browserSeed() }),
    };
    requestInFlight.current = true;
    setBusy(true);
    setError('');
    const operation = crypto.randomUUID();
    track('tool_started', { tool: kind, operation, action: kind === 'daily' ? 'daily-reveal' : 'calculate' });
    try {
      const response = await fetch('/api/v1/' + kind, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...analyticsHeaders({ operation }) },
        credentials: 'omit',
        body: JSON.stringify({ ...payload[kind](), locale: resultLocale }),
      });
      if (!response.ok) {
        setError(
          response.status === 429
            ? copy.rateLimited
            : response.status === 400
              ? copy.invalid
              : copy.unavailable,
        );
        return;
      }
      const parsed = await response.json();
      const next = (kind === 'daily' ? parsed.result : parsed) as InternationalResult | undefined;
      if (
        !next ||
        next.kind !== (kind === 'daily' ? 'tarot' : kind) ||
        (kind === 'daily' && !('daily' in next))
      )
        throw new Error('Unexpected tool response');
      setResult(next);
      track(kind === 'daily' ? 'daily_revealed' : 'result_viewed', {
        tool: kind,
        operation,
        status: 'complete',
      });
      requestAnimationFrame(() => resultHeading.current?.focus());
    } catch {
      setError(copy.unavailable);
    } finally {
      setBusy(false);
      requestInFlight.current = false;
    }
  }

  return (
    <div lang={siteLanguages[locale].tag}>
      <form className="international-form" onSubmit={submit} aria-busy={busy}>
        <fieldset className="tool-inputs" disabled={!ready || busy}>
          {birth && (
            <label>
              {labels.date}
              <input type="date" name="date" min="1901-01-01" max="2099-12-31" required />
            </label>
          )}
          {kind === 'bazi' && (
            <label className="international-check">
              <input
                type="checkbox"
                checked={unknownTime}
                onChange={(e) => setUnknownTime(e.target.checked)}
              />
              {labels.timeUnknown}
            </label>
          )}
          {birth && !unknownTime && (
            <label>
              {labels.time}
              <input type="time" name="time" required />
            </label>
          )}
          {kind === 'bazi' && (
            <>
              <label>
                {labels.zone}
                <input
                  name="timezone"
                  dir="ltr"
                  type="text"
                  required
                  maxLength={80}
                  list="birth-zones"
                  aria-describedby="birth-zone-tip"
                />
              </label>
              <datalist id="birth-zones">
                {zoneExamples.map((zone) => (
                  <option key={zone} value={zone} />
                ))}
              </datalist>
              <small id="birth-zone-tip">{labels.zoneTip}</small>
              <label>
                {labels.boundary}
                <select name="dayBoundary">
                  <option value="midnight">{labels.midnight}</option>
                  <option value="zi">{labels.ziHour}</option>
                </select>
              </label>
              {!unknownTime && (
                <label className="international-check">
                  <input
                    type="checkbox"
                    checked={solarTime}
                    onChange={(e) => setSolarTime(e.target.checked)}
                  />
                  {labels.solar}
                </label>
              )}
              {solarTime && !unknownTime && (
                <label>
                  {labels.longitude}
                  <input name="longitude" type="number" step="any" min="-180" max="180" required />
                </label>
              )}
            </>
          )}
          {kind === 'ziwei' && (
            <label>
              {labels.sex}
              <select name="sex" defaultValue="" required>
                <option value="" disabled>
                  —
                </option>
                <option value="female">{labels.female}</option>
                <option value="male">{labels.male}</option>
              </select>
            </label>
          )}
          {kind === 'tarot' && (
            <>
              <label>
                {labels.cards}
                <select name="count">
                  <option value="1">{labels.one}</option>
                  <option value="3">{labels.three}</option>
                </select>
              </label>
              <label className="international-check">
                <input type="checkbox" name="reversals" defaultChecked />
                {labels.reverse}
              </label>
            </>
          )}
          {kind === 'iching' && (
            <>
              <label className="international-check">
                <input
                  type="checkbox"
                  checked={manualLines}
                  onChange={(e) => setManualLines(e.target.checked)}
                />
                {labels.manual}
              </label>
              {manualLines && (
                <div className="international-lines">
                  {defaultLines.map((line, i) => (
                    <label key={i}>
                      {i + 1} · {labels.line}
                      <select name={'line-' + i} defaultValue={line}>
                        {[6, 7, 8, 9].map((value) => (
                          <option key={value}>{value}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
          <button type="submit" className="button primary">
            {copy.tools[kind].action}
          </button>
        </fieldset>
        {busy && <p role="status">{copy.loading}</p>}
        {error && (
          <p className="international-error" role="alert">
            {error}
          </p>
        )}
        <noscript>{copy.javascript}</noscript>
      </form>
      {result && (
        <section className="international-result" aria-labelledby="international-result-title">
          <h2 id="international-result-title" tabIndex={-1} ref={resultHeading}>
            {copy.resultHeading}
          </h2>
          <ToolResult result={result} locale={locale} />
        </section>
      )}
    </div>
  );
}
