"use client";
import { useMemo } from "react";
import { Card, PageHeader, Section } from "@/components/ui";
import { useStore } from "@/lib/store";

const ACCOUNTS = [
  ["Coursera", "https://www.coursera.org/"], ["YouTube", "https://www.youtube.com/"], ["GeeksforGeeks", "https://www.geeksforgeeks.org/"],
  ["LeetCode", "https://leetcode.com/"], ["NPTEL", "https://onlinecourses.nptel.ac.in/"], ["Striver", "https://takeuforward.org/"],
  ["Codeforces", "https://codeforces.com/"], ["GitHub", "https://github.com/"], ["LinkedIn", "https://www.linkedin.com/"],
];

const BEST: { subject: string; items: [string, string, string][] }[] = [
  { subject: "DSA", items: [["Princeton Algorithms I", "https://www.coursera.org/learn/algorithms-part1", "Best structured course"], ["VisuAlgo", "https://visualgo.net/en", "Step-by-step visualiser"], ["See Algorithms", "https://see-algorithms.com/", "Animated algorithms"], ["Python Tutor", "https://pythontutor.com/", "See code run line by line"]] },
  { subject: "CNS", items: [["Stanford Cryptography I", "https://www.coursera.org/learn/crypto", "Dan Boneh, rigorous"], ["CrypTool", "https://www.cryptool.org/en/cto/", "Play with ciphers"]] },
  { subject: "ML", items: [["Andrew Ng ML Specialization", "https://www.coursera.org/specializations/machine-learning-introduction", "Best first course"], ["MLU-Explain", "https://mlu-explain.github.io/", "Visual explainers"], ["TensorFlow Playground", "https://playground.tensorflow.org/", "Neural nets in the browser"], ["Transformer Explainer", "https://poloclub.github.io/transformer-explainer/", "How LLMs work"], ["Karpathy Zero to Hero", "https://karpathy.ai/zero-to-hero.html", "Build neural nets from scratch"]] },
  { subject: "OOSE", items: [["Refactoring.Guru", "https://refactoring.guru/design-patterns", "Design patterns, illustrated"], ["System Design Primer", "https://github.com/donnemartin/system-design-primer", "Architecture basics"]] },
  { subject: "ES", items: [["Wokwi", "https://wokwi.com/", "Simulate Arduino/ESP32 online"]] },
];

export default function Sources() {
  const res = useStore((s) => s.content.resources) as Record<string, string[]>;
  const lists = useMemo(() => Object.entries(res), [res]);
  const linkCls = "flex min-h-11 items-center justify-center rounded-xl border border-line bg-card px-3 text-center text-[15px] font-medium";
  return (
    <div>
      <PageHeader title="Sources" sub="Your accounts and the best free picks per subject" back={{ href: "/study", label: "Study" }} />
      <Section title="Quick launch (opens in a new tab)">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {ACCOUNTS.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer" className={linkCls}>{n}</a>)}
        </div>
      </Section>
      <div className="md:grid md:grid-cols-2 md:gap-4">
        {BEST.map((b) => (
          <Section key={b.subject} title={b.subject}>
            <Card className="flex flex-col gap-1 p-2">
              {b.items.map(([n, u, w]) => (
                <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="flex min-h-11 flex-col justify-center rounded-xl px-2 hover:bg-soft">
                  <span className="text-[15px] font-medium text-accent">{n}</span><span className="text-[13px] text-muted">{w}</span>
                </a>
              ))}
            </Card>
          </Section>
        ))}
      </div>
      {lists.map(([k, v]) => Array.isArray(v) && (
        <Section key={k} title={k[0].toUpperCase() + k.slice(1)}>
          <Card><ul className="flex list-disc flex-col gap-1 pl-5 text-sm">{v.map((t, i) => <li key={i}>{t}</li>)}</ul></Card>
        </Section>
      ))}
    </div>
  );
}
