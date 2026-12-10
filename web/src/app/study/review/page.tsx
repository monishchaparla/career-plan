"use client";
import { useMemo, useState } from "react";
import { Button, Card, Empty, LinkButton, PageHeader } from "@/components/ui";
import { setState, today, useStore } from "@/lib/store";
import { addDays, interleave, schedule, type Rating } from "./srs";

export default function Review() {
  const review = useStore((s) => s.review);
  const [flip, setFlip] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const queue = useMemo(() => interleave(review.filter((c) => c.due <= today())), [review]);
  const card = queue[0];

  const rate = (r: Rating) => {
    const s = schedule(card.interval, card.ease, r);
    setState((d) => {
      const c = d.review.find((x) => x.id === card.id);
      if (c) { c.interval = s.interval; c.ease = s.ease; c.due = addDays(today(), s.days); }
    });
    setFlip(false);
    setReviewed((n) => n + 1);
  };

  return (
    <div>
      <PageHeader title="Review" sub={`${queue.length} due · ${reviewed} reviewed this session`} back={{ href: "/study", label: "Study" }} />
      {!card ? (
        <Empty title="Nothing due" body={review.length ? "Come back tomorrow. Spaced review works best a little each day." : "Cards appear here once you generate a lesson or miss a quiz question."} action={<LinkButton href="/study">Back to study</LinkButton>} />
      ) : (
        <div className="mx-auto max-w-xl">
          <Card className="min-h-56">
            <p className="text-[13px] text-muted">{card.subject}</p>
            <p className="mt-2 text-lg font-medium">{card.front}</p>
            {flip && <p className="mt-4 border-t border-line pt-4 text-[15px]">{card.back}</p>}
          </Card>
          {!flip ? (
            <Button variant="primary" className="mt-3 w-full" onClick={() => setFlip(true)}>Show answer</Button>
          ) : (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {(["again", "hard", "good", "easy"] as Rating[]).map((r) => <Button key={r} onClick={() => rate(r)} className="px-1 capitalize">{r}</Button>)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
