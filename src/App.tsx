import React, { useEffect, useRef, useState } from "react";
import ThreeScrollScene from "./components/ThreeScrollScene";
import { SCENES } from "./scenes";
import "./styles.css";

export default function App() {
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(SCENES[0].id);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      setMouse({
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(e.clientY / window.innerHeight) * 2 + 1,
      });
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((x) => x.isIntersecting)
          .sort((a, b) => (b.intersectionRatio ?? 0) - (a.intersectionRatio ?? 0))[0];
        if (visible?.target?.id) setActive(visible.target.id);
      },
      { threshold: [0.35, 0.55, 0.75] }
    );

    SCENES.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });

    return () => obs.disconnect();
  }, []);

  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <>
      <header className="nav">
        <div className="brand">PaperPlane</div>
        <nav className="links">
          {SCENES.map((s) => (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              className={active === s.id ? "active" : ""}
            >
              {s.label}
            </button>
          ))}
        </nav>
      </header>

      <div className="canvasLayer">
        <ThreeScrollScene mouse={mouse} />
      </div>

      <main id="scrollRoot" className="content">
  {SCENES.map((s, idx) => (
    <section key={s.id} id={s.id} className="sec">
      <div className="secInner">
        <h1>{s.ui.title}</h1>
        <p>{s.ui.subtitle}</p>
        {idx === 0 && <div className="hint">Scroll ↓</div>}
      </div>
    </section>
  ))}
</main>

      {/* <main className="content">
        {SCENES.map((s, idx) => (
          <section key={s.id} id={s.id} className="sec">
            <div className="secInner">
              <h1>{s.ui.title}</h1>
              <p>{s.ui.subtitle}</p>
              {idx === 0 && <div className="hint">Scroll ↓</div>}
            </div>
          </section>
        ))}
      </main> */}
    </>
  );
}