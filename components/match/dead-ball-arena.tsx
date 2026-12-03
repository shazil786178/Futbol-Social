"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArenaPitch } from "@/components/match/arena-pitch";
import {
  submitArenaPick,
  tickArena,
  triggerDemoCorner,
} from "@/app/matches/arena-actions";
import type { ArenaBoard } from "@/lib/arena/engine";
import { formatFanScore } from "@/lib/arena/score";
import {
  DELIVERIES,
  DELIVERY_LABEL,
  KEEPERS,
  KEEPER_LABEL,
  MARKINGS,
  MARKING_LABEL,
  RESULT_LABEL,
  TARGETS,
  TARGET_LABEL,
  type ArenaResult,
  type Delivery,
  type KeeperPos,
  type Marking,
  type PitchSide,
  type TargetZone,
} from "@/lib/arena/types";
import { createClient } from "@/lib/supabase/client";

function secondsLeft(locksAt: string, now: number) {
  return Math.max(0, Math.ceil((new Date(locksAt).getTime() - now) / 1000));
}

export function DeadBallArena({
  matchId,
  homeTeam,
  awayTeam,
  initial,
  signedIn,
  demoEnabled,
}: {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  initial: ArenaBoard;
  signedIn: boolean;
  demoEnabled: boolean;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [board, setBoard] = useState(initial);
  const boardRef = useRef(initial);
  const [now, setNow] = useState(() => Date.now());
  const [choice, setChoice] = useState<"attack" | "defense" | "watch" | null>(
    null,
  );
  const [delivery, setDelivery] = useState<Delivery>("inswinger");
  const [target, setTarget] = useState<TargetZone>("penalty_spot");
  const [marking, setMarking] = useState<Marking>("zonal");
  const [keeper, setKeeper] = useState<KeeperPos>("centre");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, []);

  const due =
    Boolean(board.openRound) &&
    secondsLeft(board.openRound!.locksAt, now) === 0;

  useEffect(() => {
    if (!due) return;
    let cancel = false;
    void tickArena(matchId).then((next) => {
      if (cancel || !next) return;
      boardRef.current = next;
      setBoard(next);
      router.refresh();
    });
    return () => {
      cancel = true;
    };
  }, [due, matchId, router]);

  useEffect(() => {
    let stop = false;
    const pull = async () => {
      const next = await tickArena(matchId);
      if (stop || !next) return;
      const current = boardRef.current;
      const changed =
        current.openRound?.id !== next.openRound?.id ||
        current.openRound?.status !== next.openRound?.status ||
        current.latestRound?.status !== next.latestRound?.status ||
        current.fanScore.home !== next.fanScore.home ||
        current.fanScore.away !== next.fanScore.away;
      boardRef.current = next;
      setBoard(next);
      if (changed) router.refresh();
    };

    const timer = window.setInterval(() => void pull(), 4000);
    const channel = supabase
      .channel(`arena:${matchId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arena_rounds", filter: `match_id=eq.${matchId}` },
        () => void pull(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "arena_fan_scores", filter: `match_id=eq.${matchId}` },
        () => void pull(),
      )
      .subscribe();

    return () => {
      stop = true;
      window.clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [matchId, router, supabase]);

  const live = board.openRound;
  const attackingName = live
    ? live.attackingSide === "home"
      ? homeTeam
      : awayTeam
    : null;
  const defendingName = live
    ? live.attackingSide === "home"
      ? awayTeam
      : homeTeam
    : null;
  const left = live ? secondsLeft(live.locksAt, now) : 0;
  const role =
    board.allegiance === "neutral" ? choice : board.allegiance;
  const resolvedAt = board.latestRound?.resolvedAt
    ? new Date(board.latestRound.resolvedAt).getTime()
    : 0;
  const revealing =
    board.latestRound?.status === "resolved" &&
    !live &&
    now - resolvedAt < 20_000;
  const result: ArenaResult =
    board.myOutcome?.result ?? board.latestRound?.headlineResult ?? "cleared";
  const line =
    board.myOutcome?.commentary ?? board.latestRound?.commentary ?? null;

  function send() {
    if (!live || !role || role === "watch") return;
    setError(null);
    startTransition(async () => {
      const res = await submitArenaPick(
        live.id,
        role === "attack"
          ? { role: "attack", delivery, target }
          : { role: "defense", marking, keeper },
      );
      if (!res.ok) {
        setError(res.error ?? "Could not lock that pick.");
        return;
      }
      const next = await tickArena(matchId);
      if (next) {
        boardRef.current = next;
        setBoard(next);
      }
    });
  }

  function demo(side: PitchSide) {
    setError(null);
    startTransition(async () => {
      const res = await triggerDemoCorner(matchId, side);
      if (!res.ok) {
        setError(res.error ?? "Demo corner failed.");
        return;
      }
      const next = await tickArena(matchId);
      if (next) {
        boardRef.current = next;
        setBoard(next);
      }
      router.refresh();
    });
  }

  const fanLine = formatFanScore(homeTeam, awayTeam, board.fanScore);

  return (
    <div className="mt-4 space-y-3">
      {board.ready ? (
        <p className="text-center text-sm text-[var(--beige-muted)]">
          <span className="text-[var(--beige-dim)]">Real score above · </span>
          <span className="font-medium text-[var(--beige)]">{fanLine}</span>
        </p>
      ) : null}

      {live && attackingName && defendingName ? (
        <section className="fs-arena" aria-live="polite">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="fs-kicker !text-[var(--gold)]">Dead Ball Arena</p>
              <h2 className="fs-display mt-1 text-2xl text-[var(--beige)] sm:text-3xl">
                Corner · {attackingName}
              </h2>
              <p className="mt-1 text-sm text-[var(--beige-muted)]">
                {defendingName} defend. Picks lock together
                {live.minute != null ? ` · ${live.minute}'` : ""}.
              </p>
            </div>
            <p className="fs-arena__clock">{left}</p>
          </div>

          {left === 0 || live.status !== "open" ? (
            <p className="mt-4 text-sm text-[var(--beige)]">Locking the box…</p>
          ) : !signedIn ? (
            <p className="mt-4 text-sm text-[var(--beige-muted)]">
              <Link href="/login" className="text-[var(--sky)]">
                Sign in
              </Link>{" "}
              to pick a side, or watch it land.
            </p>
          ) : board.myPick ? (
            <p className="mt-4 text-sm text-[var(--beige)]">
              Locked in ·{" "}
              {board.myPick.role === "attack"
                ? `${DELIVERY_LABEL[board.myPick.delivery!]} · ${TARGET_LABEL[board.myPick.target!]}`
                : `${MARKING_LABEL[board.myPick.marking!]} · keeper ${KEEPER_LABEL[board.myPick.keeper!]}`}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {board.allegiance === "neutral" && choice == null ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className="fs-btn-primary text-sm" onClick={() => setChoice("attack")}>
                    Attack with {attackingName}
                  </button>
                  <button type="button" className="fs-btn-ghost text-sm" onClick={() => setChoice("defense")}>
                    Defend with {defendingName}
                  </button>
                  <button type="button" className="fs-btn-ghost text-sm" onClick={() => setChoice("watch")}>
                    Just watch
                  </button>
                </div>
              ) : null}

              {role === "attack" ? (
                <>
                  <ChipRow
                    label="Delivery"
                    options={DELIVERIES.map((id) => ({ id, label: DELIVERY_LABEL[id] }))}
                    value={delivery}
                    onChange={setDelivery}
                  />
                  <ChipRow
                    label="Target"
                    options={TARGETS.map((id) => ({ id, label: TARGET_LABEL[id] }))}
                    value={target}
                    onChange={setTarget}
                  />
                </>
              ) : null}

              {role === "defense" ? (
                <>
                  <ChipRow
                    label="Shape"
                    options={MARKINGS.map((id) => ({ id, label: MARKING_LABEL[id] }))}
                    value={marking}
                    onChange={setMarking}
                  />
                  <ChipRow
                    label="Keeper"
                    options={KEEPERS.map((id) => ({ id, label: KEEPER_LABEL[id] }))}
                    value={keeper}
                    onChange={setKeeper}
                  />
                </>
              ) : null}

              {role === "attack" || role === "defense" ? (
                <button
                  type="button"
                  className="fs-btn-primary text-sm"
                  disabled={pending}
                  onClick={send}
                >
                  {pending ? "Locking…" : "Lock it in"}
                </button>
              ) : null}
              {role === "watch" ? (
                <p className="text-sm text-[var(--beige-muted)]">Watching this one.</p>
              ) : null}
            </div>
          )}
          {error ? <p className="mt-3 text-sm text-[var(--live)]">{error}</p> : null}
        </section>
      ) : null}

      {revealing && board.latestRound ? (
        <section className="fs-arena" aria-live="polite">
          <p className="fs-kicker">The ball is in</p>
          <h2 className="fs-display mt-1 text-3xl text-[var(--beige)]">
            {RESULT_LABEL[result]}
          </h2>
          <div className="mt-3">
            <ArenaPitch
              result={result}
              cornerSide={board.latestRound.cornerSide}
              playing
            />
          </div>
          {line ? (
            <p className="mt-3 text-sm leading-relaxed text-[var(--beige)]">{line}</p>
          ) : null}
          <p className="mt-2 text-xs uppercase tracking-[0.14em] text-[var(--beige-dim)]">
            {board.latestRound.counts.goal} goals · {board.latestRound.counts.saved} saved ·{" "}
            {board.latestRound.counts.cleared} cleared · {board.latestRound.counts.wide} wide
          </p>
        </section>
      ) : null}

      {demoEnabled ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="fs-btn-ghost text-xs"
            disabled={pending || Boolean(live)}
            onClick={() => demo("home")}
          >
            Demo corner · {homeTeam}
          </button>
          <button
            type="button"
            className="fs-btn-ghost text-xs"
            disabled={pending || Boolean(live)}
            onClick={() => demo("away")}
          >
            Demo corner · {awayTeam}
          </button>
        </div>
      ) : null}
      {error && !live ? <p className="text-sm text-[var(--live)]">{error}</p> : null}
    </div>
  );
}

function ChipRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--beige-dim)]">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={`fs-chip ${option.id === value ? "fs-chip--mint" : "fs-chip--ghost"}`}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
