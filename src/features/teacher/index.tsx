import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Route, Routes } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  ScanLine,
  Trash2,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  deleteScan,
  getScansForClass,
  listClasses,
  upsertScan,
} from "@/core/store/teacherRepo";
import {
  decodeSnapshot,
  scanKey,
  snapshotTotals,
  type TeacherScan,
} from "@/core/types/teacher";
import { GENERATORS_3E } from "@/levels/troisieme/automatismes/engine/registry";
import { QrScanner } from "./QrScanner";

/**
 * Mode professeur — chunk lazy séparé : le code prof (scanner caméra,
 * jsQR, tableau de bord) n'est jamais téléchargé par un élève.
 *
 * Modèle : chaque professeur gère ses classes sur SON appareil. Il scanne
 * les QR de résultats de ses élèves (en classe, sans réseau) ; seul un bilan plus récent
 * remplace l'instantané précédent de l'élève. Aucune donnée ne quitte
 * l'appareil, export CSV local pour le carnet de notes.
 */
export default function TeacherModule() {
  return (
    <Routes>
      <Route index element={<TeacherDashboard />} />
      <Route path="scan" element={<TeacherScanPage />} />
    </Routes>
  );
}

const EXO_TITLES = new Map(GENERATORS_3E.map((g) => [g.exoId, g.title]));

function successRate(scan: TeacherScan): number | null {
  const { attempts, success } = snapshotTotals(scan);
  if (attempts === 0) return null;
  return Math.round((success / attempts) * 100);
}

/** Typologie la plus faible d'un élève (≥ 3 tentatives pour être signifiante). */
function weakestTopic(scan: TeacherScan): string | null {
  let worst: { title: string; rate: number } | null = null;
  for (const [exoId, [attempts, success]] of Object.entries(scan.stats)) {
    if (attempts < 3) continue;
    const rate = success / attempts;
    if (worst === null || rate < worst.rate) {
      worst = { title: EXO_TITLES.get(exoId) ?? exoId, rate };
    }
  }
  return worst ? worst.title : null;
}

function TeacherDashboard() {
  const [classes, setClasses] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [scans, setScans] = useState<TeacherScan[]>([]);

  const refresh = useCallback(async () => {
    const list = await listClasses();
    setClasses(list);
    const current = selected ?? list[0] ?? null;
    setSelected(current);
    setScans(current ? await getScansForClass(current) : []);
  }, [selected]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const exportCsv = useMemo(
    () => () => {
      if (!selected) return;
      const header = "pseudonyme;classe;questions;reussites;taux;point_faible;scanné_le";
      const lines = scans.map((s) => {
        const { attempts, success } = snapshotTotals(s);
        const rate = successRate(s);
        return [
          s.pseudonym,
          s.classCode ?? "",
          attempts,
          success,
          rate === null ? "" : `${rate}%`,
          weakestTopic(s) ?? "",
          s.scannedAt.slice(0, 10),
        ].join(";");
      });
      const blob = new Blob(["﻿" + [header, ...lines].join("\n")], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mathsvx-${selected}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    },
    [scans, selected],
  );

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <Link
        to="/"
        className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="size-4" /> Accueil
      </Link>

      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Mode professeur</h1>
        <Button asChild size="sm">
          <Link to="scan">
            <ScanLine /> Scanner
          </Link>
        </Button>
      </header>

      {classes.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-slate-400">
            Aucun élève scanné pour l'instant. Touche « Scanner » et vise le QR
            code affiché sur le téléphone d'un élève (écran « Mes résultats »).
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Classes">
            {classes.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={selected === c}
                onClick={() => {
                  setSelected(c);
                  void getScansForClass(c).then(setScans);
                }}
                className={
                  selected === c
                    ? "rounded-full bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white"
                    : "rounded-full border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                }
              >
                {c}
              </button>
            ))}
          </div>

          <section className="space-y-2" aria-label="Élèves">
            {scans.map((scan) => {
              const { attempts, success } = snapshotTotals(scan);
              const rate = successRate(scan);
              const weak = weakestTopic(scan);
              return (
                <Card key={scanKey(scan)}>
                  <CardContent className="space-y-1.5 p-4">
                    <div className="flex items-center gap-2">
                      <p className="font-mono text-sm font-semibold">{scan.pseudonym}</p>
                      <span className="ml-auto text-sm font-semibold tabular-nums">
                        {rate === null ? "—" : `${rate}%`}
                      </span>
                      <button
                        onClick={() => {
                          void deleteScan(scanKey(scan)).then(() => void refresh());
                        }}
                        aria-label={`Supprimer ${scan.pseudonym}`}
                        className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-danger-400"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-400">
                      {success}/{attempts} réussites
                      {weak && <> · point faible : {weak}</>}
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Scanné le {new Date(scan.scannedAt).toLocaleDateString("fr-FR")}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </section>

          <Button variant="outline" onClick={exportCsv} disabled={scans.length === 0}>
            <Download /> Exporter la classe en CSV
          </Button>
        </>
      )}

      <p className="mt-auto text-center text-xs text-slate-600">
        Les données scannées restent sur cet appareil.
      </p>
    </main>
  );
}

interface ScanFeedback {
  kind: "ok" | "unknown" | "info";
  label: string;
  at: number;
}

function TeacherScanPage() {
  const [recent, setRecent] = useState<ScanFeedback[]>([]);

  const handleDecode = useCallback((text: string) => {
    const snapshot = decodeSnapshot(text);
    if (!snapshot) {
      setRecent((r) =>
        [{ kind: "unknown" as const, label: "QR non reconnu", at: Date.now() }, ...r].slice(0, 5),
      );
      return;
    }
    const record = (kind: ScanFeedback["kind"], message: string) => {
      const row = { kind, label: snapshot.pseudonym + " · " + message, at: Date.now() };
      setRecent((rows) => [row, ...rows].slice(0, 5));
    };
    void (async () => {
      const { decision: initial, current } = await upsertScan(snapshot);
      let decision = initial;
      const incoming = snapshotTotals(snapshot);
      if (decision === "conflict" && current) {
        const previous = snapshotTotals(current);
        const replace = window.confirm(
          snapshot.pseudonym + " · Deux bilans datés du même instant. Remplacer " +
          previous.success + "/" + previous.attempts + " par " +
          incoming.success + "/" + incoming.attempts + " ?",
        );
        if (!replace) return record("info", "Bilan conservé");
        decision = (await upsertScan(snapshot, true)).decision;
      }
      if (decision === "older") return record("info", "QR plus ancien, bilan conservé");
      if (decision !== "saved") return record("info", "Bilan déjà enregistré");
      navigator.vibrate?.(120);
      record("ok", (snapshot.classCode ?? "sans classe") + " · " + incoming.attempts + " questions");
    })().catch(() => record("unknown", "Enregistrement impossible, réessaie."));
  }, []);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-5">
      <Link
        to="/prof"
        className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
      >
        <ArrowLeft className="size-4" /> Tableau de bord
      </Link>

      <h1 className="text-xl font-bold">Scanner un élève</h1>

      <QrScanner onDecode={handleDecode} />

      <section aria-live="polite" className="space-y-1.5">
        {recent.map((f) => (
          <p
            key={f.at}
            className={
              f.kind === "info"
                ? "text-sm text-slate-300"
                : f.kind === "ok"
                ? "flex items-center gap-2 rounded-md bg-success-500/10 px-3 py-2 text-sm text-success-400"
                : "flex items-center gap-2 rounded-md bg-danger-500/10 px-3 py-2 text-sm text-danger-400"
            }
          >
            {f.kind === "ok" ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : f.kind === "info" ? null : (
                <XCircle className="size-4 shrink-0" />
            )}
            {f.label}
          </p>
        ))}
      </section>
    </main>
  );
}
