"use client";

import { ArrowUpRight } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { estimate, homes, maxArea, messengers, minArea, money, options, tiers, validPhone, type EstimateInput } from "@/lib/estimate";

function toggle<T>(values: T[], item: T) {
  return values.includes(item) ? values.filter((value) => value !== item) : [...values, item];
}

/** Плавно «досчитывает» число до нового значения (ease-out, 600 мс). */
function useTween(value: number) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600;
    const begin = performance.now();
    const start = from.current;
    let raf = 0;
    function step(now: number) {
      const t = duration ? Math.min(1, (now - begin) / duration) : 1;
      from.current = start + (value - start) * (1 - Math.pow(1 - t, 3));
      setShown(from.current);
      if (t < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return shown;
}

export default function Calculator({ input, update }: { input: EstimateInput; update: (patch: Partial<EstimateInput>) => void }) {
  const result = estimate(input);
  const total = useTween(result.total);
  const perMeter = useTween(result.perMeter);
  const [status, setStatus] = useState<{ kind: "idle" | "pending" | "demo" | "sent" | "error"; message?: string }>({ kind: "idle" });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status.kind === "pending") return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const phone = String(form.get("phone") ?? "").trim();
    if (name.length < 2 || !validPhone(phone)) {
      setStatus({ kind: "error", message: "Введите имя и российский номер телефона из 11 цифр." });
      return;
    }
    setStatus({ kind: "pending" });
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, name, phone, messenger: form.get("messenger") }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setStatus({ kind: "error", message: data.error || "Не удалось передать заявку. Попробуйте ещё раз." });
        return;
      }
      setStatus(data.demo
        ? { kind: "demo", message: "Демонстрационный режим. Смета рассчитана, заявка не отправлена." }
        : { kind: "sent", message: "Заявка передана студии. Мы свяжемся с вами в выбранном мессенджере." });
    } catch {
      setStatus({ kind: "error", message: "Не удалось передать заявку. Проверьте соединение и попробуйте ещё раз." });
    }
  }

  return (
    <section id="estimate" className="estimate" aria-labelledby="estimate-title">
      <div>
        <h2 id="estimate-title" tabIndex={-1}>Калькулятор <em>сметы</em></h2>
        <form className="estimate-grid" onSubmit={submit} onChange={() => { if (status.kind !== "pending") setStatus({ kind: "idle" }); }}>
          <div className="estimate-controls">
            <fieldset>
              <legend>Тип объекта</legend>
              <div className="segmented">
                {homes.map(({ id, label }) => <label key={id}><input type="radio" name="home" checked={input.home === id}
                  onChange={() => update({ home: id })} /><span>{label}</span></label>)}
              </div>
            </fieldset>
            <div className="area-control">
              <div className="area-heading"><label htmlFor="area">Площадь квартиры</label><output htmlFor="area">{input.area} м²</output></div>
              <input id="area" type="range" min={minArea} max={maxArea} value={input.area}
                aria-valuetext={`${input.area} м²`} style={{ "--progress": `${(input.area - minArea) / (maxArea - minArea) * 100}%` } as CSSProperties}
                onChange={(event) => update({ area: event.currentTarget.valueAsNumber })} />
              <div className="range-labels" aria-hidden="true"><span>{minArea} м²</span><span>{maxArea} м²</span></div>
            </div>
            <fieldset>
              <legend>Класс ремонта</legend>
              <div className="estimate-rows">
                {tiers.map(({ id, label, rate }) => (
                  <label className="estimate-row" key={id}><input type="radio" name="tier" checked={input.tier === id} onChange={() => update({ tier: id })} />
                    <span>{label}</span><small>от {money(rate)}/м²</small></label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Дополнительные опции</legend>
              <div className="estimate-rows">
                {options.map(({ id, label, rate }) => (
                  <label className="estimate-row" key={id}><input type="checkbox" checked={input.extras.includes(id)}
                    onChange={() => update({ extras: toggle(input.extras, id) })} /><span>{label}</span><small>+{money(rate)}/м²</small></label>
                ))}
              </div>
            </fieldset>
            {input.rooms.length > 0 && <fieldset>
              <legend>Дополнительные работы по зонам</legend>
              <div className="estimate-rows">
                {result.rooms.map(({ id, label, price }) => (
                  <label className="estimate-row" key={id}><input type="checkbox" checked onChange={() => update({ rooms: toggle(input.rooms, id) })} />
                    <span>{label}</span><small>+{money(price)}</small></label>
                ))}
              </div>
            </fieldset>}
          </div>
          <div className="estimate-card">
            <div aria-live="polite" aria-atomic="true">
              <h3>Предварительная смета</h3>
              <p className="total"><span>от</span> <span className="sr-only">{money(result.total)}</span><span aria-hidden="true" className="total-value">{money(Math.round(total))}</span></p>
              <dl>
                <div><dt>Стоимость за 1 м²</dt><dd><span className="sr-only">{money(result.perMeter)}</span><span aria-hidden="true" className="tnum">{money(Math.round(perMeter))}</span></dd></div>
                <div><dt>Ориентировочный срок</dt><dd>от {result.days} раб. дн.</dd></div>
              </dl>
            </div>
            <div className="contact-fields">
              <label>Ваше имя<input name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder="Имя" /></label>
              <label>Телефон<input name="phone" type="tel" autoComplete="tel" required maxLength={30} placeholder="+7 (___) ___-__-__" /></label>
            </div>
            <fieldset className="messenger">
              <legend>Куда отправить смету</legend>
              <div className="segmented">{messengers.map((item, index) => (
                <label key={item}><input type="radio" name="messenger" value={item} defaultChecked={index === 0} /><span>{item}</span></label>
              ))}</div>
            </fieldset>
            <button className="button button-gold" type="submit" disabled={status.kind === "pending" || status.kind === "sent"}>
              {status.kind === "pending" ? "Отправляем…" : status.kind === "sent" ? "Заявка передана" : "Получить смету в мессенджер"} <ArrowUpRight size={18} />
            </button>
            {status.message && <p className="form-status" data-error={status.kind === "error"} role={status.kind === "error" ? "alert" : "status"}>{status.message}</p>}
          </div>
        </form>
      </div>
    </section>
  );
}

