"use client";
import { useMemo } from "react";
import { useStore, today } from "@/lib/store";
import { Card, PageHeader, Section, Bar, Chip, Empty } from "@/components/ui";

const COLS = ["queued", "applied", "interview", "offer", "rejected"];
const GOAL = 14;
const day = 86400000;
const ago = (d: string) => Math.floor((new Date(today()).getTime() - new Date(d).getTime()) / day);

export default function ApplicationsPage() {
  const jobs = useStore((s) => s.jobs);
  const stale = useMemo(() => jobs.filter((j) => j.status === "applied" && j.appliedOn && ago(j.appliedOn) > 7), [jobs]);
  const week = useMemo(() => jobs.filter((j) => j.appliedOn && ago(j.appliedOn) >= 0 && ago(j.appliedOn) < 7).length, [jobs]);

  return (
    <div>
      <PageHeader title="Applications" sub="Pipeline" back={{ href: "/career", label: "Career" }} />
      <Card>
        <p className="text-sm text-muted">Applied in the last 7 days</p>
        <p className="text-2xl font-semibold">{week} <span className="text-base font-normal text-muted">/ {GOAL}</span></p>
        <Bar value={week} max={GOAL} className="mt-2" />
      </Card>

      {stale.length > 0 && (
        <Section title="Follow up">
          <div className="flex flex-col gap-2">
            {stale.map((j, i) => (
              <Card key={i} className="bg-warn-soft"><p className="font-medium text-warn">{j.title} at {j.company}</p>
                <p className="text-sm text-warn">Applied {ago(j.appliedOn!)} days ago, no change. Send a follow-up.</p></Card>
            ))}
          </div>
        </Section>
      )}

      {jobs.length === 0 && <div className="mt-6"><Empty title="No jobs yet" body="Add or import jobs on the Career page." /></div>}
      <div className="md:grid md:grid-cols-2 md:gap-x-6">
        {COLS.map((c) => {
          const items = jobs.filter((j) => j.status === c);
          return items.length === 0 ? null : (
            <Section key={c} title={`${c} (${items.length})`}>
              <div className="flex flex-col gap-2">
                {items.map((j, i) => (
                  <Card key={i} className="p-3">
                    <p className="font-medium">{j.title}</p>
                    <p className="text-sm text-muted">{j.company}{j.appliedOn && ` · applied ${j.appliedOn}`}{j.deadline && ` · due ${j.deadline}`}</p>
                    {j.appliedOn && c === "applied" && ago(j.appliedOn) > 7 && <Chip tone="warn">follow up</Chip>}
                  </Card>
                ))}
              </div>
            </Section>
          );
        })}
      </div>
    </div>
  );
}
