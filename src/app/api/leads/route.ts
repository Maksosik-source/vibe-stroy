import { NextResponse } from "next/server";
import { estimate, homes, maxArea, messengers, minArea, money, options, tiers, validPhone, zones } from "@/lib/estimate";

function choice<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return choices.some((item) => item === value);
}

function selections<T extends string>(value: unknown, choices: readonly T[]): value is T[] {
  return Array.isArray(value) && value.length <= choices.length && new Set(value).size === value.length
    && value.every((item) => choice(item, choices));
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ ok: false, error: "Некорректные данные заявки." }, { status: 400 });
  }

  const { name, phone, messenger, home, area, tier, extras, rooms } = body as Record<string, unknown>;
  if (
    typeof name !== "string" || name.trim().length < 2 || name.length > 80 || /[\r\n]/.test(name)
    || typeof phone !== "string" || phone.length > 30 || !validPhone(phone)
    || !choice(messenger, messengers)
    || !choice(home, homes.map(({ id }) => id))
    || !choice(tier, tiers.map(({ id }) => id))
    || typeof area !== "number" || !Number.isInteger(area) || area < minArea || area > maxArea
    || !selections(extras, options.map(({ id }) => id))
    || !selections(rooms, zones.map(({ id }) => id))
  ) {
    return NextResponse.json({ ok: false, error: "Проверьте контактные данные и параметры сметы." }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_ID;
  if (!token || !chatId) return NextResponse.json({ ok: true, demo: true });

  const result = estimate({ home, area, tier, extras, rooms });
  const normalizedPhone = `+7${phone.replace(/\D/g, "").slice(-10)}`;
  const text = [
    "Новая заявка · VIBE STROY", "", `Имя: ${name.trim()}`, `Телефон: ${normalizedPhone}`,
    `Мессенджер для ответа: ${messenger}`, "", `Тип жилья: ${result.home.label}`,
    `Площадь: ${area} м²`, `Тариф: ${result.tier.label}`,
    `Дополнительные опции: ${result.extras.map(({ label }) => label).join(", ") || "—"}`,
    `Дополнительные работы по зонам: ${result.rooms.map(({ label }) => label).join(", ") || "—"}`,
    "", `Предварительная смета: от ${money(result.total)}`,
    `Стоимость за м²: ${money(result.perMeter)}`, `Ориентировочный срок: ${result.days} рабочих дней`,
  ].join("\n");

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (response.ok && (await response.json()).ok === true) {
      return NextResponse.json({ ok: true });
    }
  } catch {
    // Return a retryable error without exposing credentials or personal data.
  }
  return NextResponse.json({ ok: false, error: "Не удалось передать заявку. Попробуйте ещё раз." }, { status: 502 });
}
