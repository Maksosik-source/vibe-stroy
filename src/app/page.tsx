"use client";

import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, Menu, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { initialEstimate } from "@/lib/estimate";
import Calculator from "./showroom/calculator";
import { moveTilt, resetTilt } from "./showroom/motion";
import RoomTour from "./showroom/room-tour";
import Timelapse from "./showroom/timelapse";

const links = [
  { href: "#film", label: "Таймлапс" },
  { href: "#plan", label: "3D-план" },
  { href: "#standards", label: "Инженерия" },
];

const standards = [
  { title: "Сантехника и коллекторы", text: "Разводим отдельную линию к каждому прибору и опрессовываем трубы перед закрытием." },
  { title: "Электрика и свет", text: "Разделяем нагрузку по группам, проверяем линии и оставляем доступ к блокам питания подсветки." },
  { title: "Плитка и запил 45°", text: "Согласовываем раскладку, запиливаем наружные углы и проверяем плоскость облицовки." },
];

function Brand({ animated = false }: { animated?: boolean }) {
  const [story, setStory] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!animated || hovered) return;
    const timer = window.setInterval(() => setStory((value) => !value), 4000);
    return () => window.clearInterval(timer);
  }, [animated, hovered]);

  return (
    <a href="#top" className="brand" aria-label="VIBE STROY — на главную"
      data-story={animated && (hovered || story)}
      onPointerEnter={(event) => { if (animated && event.pointerType === "mouse") { setStory(false); setHovered(true); } }}
      onPointerLeave={() => setHovered(false)}>
      <span className="brand-word" aria-hidden="true">
        VIBE<span className="brand-divider" /> ST<span className="swap letter"><span>RO</span><span>OR</span></span>Y
      </span>
      <span className="swap brand-caption" aria-hidden="true"><span>Архитектура и ремонт</span><span>История вашего дома</span></span>
    </a>
  );
}

function Header() {
  const [open, setOpen] = useState(false);
  return (
    <header className="header">
      <div className="shell header-inner">
        <Brand animated />
        <nav id="site-navigation" className={open ? "nav is-open" : "nav"} aria-label="Основная навигация">
          {links.map(({ href, label }) => <a href={href} key={href} onClick={() => setOpen(false)}>{label}</a>)}
        </nav>
        <div className="header-actions">
          <a className="phone" href="tel:+74951284490">+7 (495) 128-44-90</a>
          <a href="#estimate" className="button button-outline header-cta">Рассчитать смету <ArrowUpRight size={15} /></a>
          <button type="button" className="menu-toggle" aria-controls="site-navigation" aria-expanded={open}
            aria-label={open ? "Закрыть меню" : "Открыть меню"} onClick={() => setOpen(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero-grid">
        <div className="hero-copy">
          <p className="hero-brand">VIBE STROY <span /> Москва и МО</p>
          <h1 id="hero-title">
            <span className="sr-only">VIBE STROY — </span>
            Строим пространство, <span className="hero-connector">в котором начинается</span> <em>ваша история</em>
          </h1>
          <a className="button button-gold" href="#estimate">Рассчитать смету <ArrowUpRight size={18} /></a>
          <ul className="hero-facts">
            <li><strong>5 лет</strong><span>Гарантия по договору</span></li>
            <li><strong>24/7</strong><span>Фотоотчёты</span></li>
            <li><strong>По этапам</strong><span>Оплата после приёмки</span></li>
          </ul>
        </div>
        <div className="hero-visual edge-fade" onPointerMove={moveTilt} onPointerLeave={resetTilt}>
          <div className="hero-image">
            <Image src="/images/hero.jpg" alt="Гостиная с вечерним городом и контурной подсветкой потолка" fill unoptimized loading="eager" />
          </div>
        </div>
        <a className="hero-next" href="#film"><ArrowDownRight size={17} /> От бетона до жизни</a>
      </div>
    </section>
  );
}

function Standards() {
  return (
    <section id="standards" className="standards" aria-labelledby="standards-title">
      <h2 id="standards-title">Инженерия <em>в деталях</em></h2>
      <div className="standards-photo edge-fade">
        <Image src="/images/bath.jpg" alt="Душевая с тёплой подсветкой и облицовкой керамогранитом" fill sizes="(max-width: 760px) 100vw, 43vw" />
      </div>
      <div className="standard-list">
        {standards.map(({ title, text }, index) => (
          <details key={title} name="engineering" open={index === 0}>
            <summary>{title}<Plus size={18} /></summary>
            <p>{text}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  const [input, setInput] = useState(initialEstimate);
  return (
    <div id="top">
      <Header />
      <main>
        <Hero />
        <Timelapse />
        <RoomTour selected={input.rooms} onAdd={(room) => setInput((current) =>
          current.rooms.includes(room) ? current : { ...current, rooms: [...current.rooms, room] })} />
        <div className="section-pad">
          <div className="shell atelier-grid">
            <Standards />
            <Calculator input={input} update={(patch) => setInput((current) => ({ ...current, ...patch }))} />
          </div>
        </div>
      </main>
      <footer className="footer">
        <div className="shell footer-inner">
          <Brand /><p>Ремонт квартир под ключ в Москве и МО</p>
          <a className="phone" href="tel:+74951284490">+7 (495) 128-44-90</a>
        </div>
      </footer>
    </div>
  );
}
