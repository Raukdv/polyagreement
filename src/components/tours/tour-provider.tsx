"use client";

import "driver.js/dist/driver.css";
import type { Driver, DriveStep } from "driver.js";
import { CircleHelp } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { markTourSeen, setToursEnabled } from "@/lib/actions/tours";
import { TOUR_REVISIONS, tourKey, type TourId, type TourState } from "@/lib/types";

/** One step's copy. Keys starting with "intro" or "done" are not tied to an element. */
export type TourStep = { title: string; text: string };
export type TourSteps = Record<string, TourStep>;

export type TourUiCopy = {
  replay: string;
  next: string;
  prev: string;
  done: string;
  progress: string;
  close: string;
  dontShow: string;
  whatsNewTitle: string;
  whatsNewText: string;
};

type Section = { id: TourId; steps: TourSteps };

type ToursContext = {
  state: TourState | null;
  current: Section | null;
  hydrate: (state: TourState) => void;
  register: (section: Section) => () => void;
  start: () => void;
  setEnabled: (enabled: boolean) => Promise<boolean>;
};

const Context = createContext<ToursContext | null>(null);

export function useTours() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useTours outside TourProvider");
  return ctx;
}

/** Waits this long after a section mounts before its tutorial starts on its own. */
const AUTO_START_DELAY = 700;

function isFloating(key: string) {
  return key.startsWith("intro") || key.startsWith("done");
}

/** The step for one element, if it is on screen now (empty lists and other roles skip it). */
function elementStep(key: string, copy: TourStep): DriveStep[] {
  const element = document.querySelector(`[data-tour="${key}"]`);
  if (!element) return [];
  const rect = element.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return [];
  return [{ element, popover: { title: copy.title, description: copy.text } }];
}

/** The whole tutorial of a section. */
function buildSteps(steps: TourSteps): DriveStep[] {
  return Object.entries(steps).flatMap(([key, copy]): DriveStep[] =>
    isFloating(key) ? [{ popover: { title: copy.title, description: copy.text } }] : elementStep(key, copy),
  );
}

/** "What's new": an opening note and only the new steps; nothing if none is on screen. */
function buildNewSteps(steps: TourSteps, keys: readonly string[], copy: TourUiCopy): DriveStep[] {
  const found = keys.flatMap((key) => (steps[key] ? elementStep(key, steps[key]) : []));
  if (found.length === 0) return [];
  return [{ popover: { title: copy.whatsNewTitle, description: copy.whatsNewText } }, ...found];
}

/** What starts on its own: the whole tutorial, only what's new, or nothing. */
function autoMode(id: TourId, seen: string[]): "full" | "new" | null {
  if (seen.includes(tourKey(id))) return null;
  return TOUR_REVISIONS[id]?.previous.some((key) => seen.includes(key)) ? "new" : "full";
}

export function TourProvider({ lang, copy, children }: { lang: string; copy: TourUiCopy; children: React.ReactNode }) {
  const [state, setState] = useState<TourState | null>(null);
  const [current, setCurrent] = useState<Section | null>(null);
  const driverRef = useRef<Driver | null>(null);
  // Sections that already started on their own in this visit, so a failed save never loops.
  const autoStarted = useRef(new Set<TourId>());

  const hydrate = useCallback((next: TourState) => setState(next), []);

  const register = useCallback((section: Section) => {
    setCurrent(section);
    return () => {
      setCurrent((c) => (c?.id === section.id ? null : c));
      // Leaving the section ends its tutorial (and counts as seen).
      if (driverRef.current?.isActive()) driverRef.current.destroy();
    };
  }, []);

  const run = useCallback(
    async (section: Section, mode: "full" | "new" = "full") => {
      driverRef.current?.destroy();
      const { driver } = await import("driver.js");
      const revision = TOUR_REVISIONS[section.id];
      const steps =
        mode === "new" && revision ? buildNewSteps(section.steps, revision.steps, copy) : buildSteps(section.steps);
      // Nothing new on screen yet (for example, a list still empty): try again on a later visit.
      if (steps.length === 0) return;
      const key = tourKey(section.id);

      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let dontShow = false;
      const instance = driver({
        steps,
        animate: !reduce,
        smoothScroll: !reduce,
        overlayOpacity: 0.55,
        stagePadding: 6,
        stageRadius: 14,
        popoverOffset: 12,
        popoverClass: "pa-tour",
        showProgress: steps.length > 1,
        progressText: copy.progress,
        nextBtnText: copy.next,
        prevBtnText: copy.prev,
        doneBtnText: copy.done,
        closeBtnLabel: copy.close,
        onPopoverRender: (popover) => {
          const label = document.createElement("label");
          label.className = "pa-tour-dontshow";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.checked = dontShow;
          input.addEventListener("change", () => {
            dontShow = input.checked;
          });
          const text = document.createElement("span");
          text.textContent = copy.dontShow;
          label.append(input, text);
          popover.wrapper.append(label);
        },
        onDestroyed: () => {
          if (driverRef.current === instance) driverRef.current = null;
          const turnOff = dontShow;
          setState((s) => (s ? { seen: s.seen.includes(key) ? s.seen : [...s.seen, key], off: s.off || turnOff } : s));
          // Best effort: if saving fails, it simply starts again on a later visit.
          markTourSeen(lang, key, turnOff).catch(() => {});
        },
      });
      driverRef.current = instance;
      instance.drive();
    },
    [copy, lang],
  );

  // A section seen for the first time starts its tutorial on its own; one seen
  // in an earlier version shows only what's new.
  useEffect(() => {
    if (!state || state.off || !current) return;
    const mode = autoMode(current.id, state.seen);
    if (!mode || autoStarted.current.has(current.id)) return;
    const section = current;
    const timer = window.setTimeout(() => {
      if (driverRef.current?.isActive()) return;
      autoStarted.current.add(section.id);
      void run(section, mode);
    }, AUTO_START_DELAY);
    return () => window.clearTimeout(timer);
  }, [state, current, run]);

  // Close the tutorial if the provider goes away (sign out, language change).
  useEffect(() => () => driverRef.current?.destroy(), []);

  const start = useCallback(() => {
    if (current) void run(current);
  }, [current, run]);

  const setEnabled = useCallback(
    async (enabled: boolean) => {
      const saved = await setToursEnabled(lang, enabled).catch(() => false);
      if (!saved) return false;
      setState((s) => ({ seen: enabled ? [] : (s?.seen ?? []), off: !enabled }));
      if (enabled) {
        // Every section starts again on its next visit, but not the one on screen right now.
        autoStarted.current = new Set(current ? [current.id] : []);
      }
      return true;
    },
    [current, lang],
  );

  const value = useMemo(
    () => ({ state, current, hydrate, register, start, setEnabled }),
    [state, current, hydrate, register, start, setEnabled],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** Hands the saved tutorial state (streamed from the server) to the provider. */
export function TourHydrator({ state }: { state: TourState }) {
  const { hydrate } = useTours();
  useEffect(() => hydrate(state), [state, hydrate]);
  return null;
}

/** Declares the tutorial of the section on screen. Render it once the section's content is there. */
export function SectionTour({ id, steps }: { id: TourId; steps: TourSteps }) {
  const { register } = useTours();
  // A server refresh sends an equal but new steps object; that must not end a running tutorial.
  const stepsRef = useRef(steps);
  useEffect(() => {
    stepsRef.current = steps;
  });
  useEffect(
    () =>
      register({
        id,
        get steps() {
          return stepsRef.current;
        },
      }),
    [id, register],
  );
  return null;
}

/** Header button: replays the tutorial of the section on screen. */
export function TourButton({ label }: { label: string }) {
  const { current, start } = useTours();
  // Always in place (no layout shift); usable once the section on screen has loaded.
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      onClick={start}
      disabled={!current}
      data-tour="headerTour"
    >
      <CircleHelp aria-hidden />
    </Button>
  );
}
