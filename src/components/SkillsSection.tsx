import { SKILL_GROUPS } from '../data/portfolioData';

export function SkillsSection() {
  return (
    <section
      id="skills"
      className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 py-16 scroll-mt-24 border-t border-white/10"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
        <div className="max-w-2xl">
          <p className="text-xs font-mono tracking-[0.2em] uppercase text-red-500">03. Capabilities</p>
          <h2 className="mt-3 font-[family-name:var(--font-display)] text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
            Skills &amp; Creative Tools
          </h2>
        </div>
        <p className="text-sm text-zinc-400 max-w-md">
          An honest snapshot of my current learning areas, beginner manual coding foundations, and
          AI-assisted prototyping toolkit — no inflated scores.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {SKILL_GROUPS.map((group, idx) => (
          <div
            key={group.id}
            className="bg-[#0B0C10]/90 border border-white/10 p-6 sm:p-7 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
                <span className="font-mono text-xs text-red-400 tabular-nums">0{idx + 1}</span>
                <span className="text-xs text-zinc-400 text-right">{group.levelNote}</span>
              </div>

              <h3 className="mt-5 font-[family-name:var(--font-display)] text-xl font-bold text-white">
                {group.title}
              </h3>

              <ul className="mt-6 divide-y divide-white/8">
                {group.items.map((item) => (
                  <li
                    key={item}
                    className="py-2.5 flex items-center justify-between text-sm text-zinc-200"
                  >
                    <span>{item}</span>
                    <span aria-hidden="true" className="w-2 h-[1.5px] bg-red-600/80" />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
