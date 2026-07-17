import { describe, expect, it } from "vitest";
import {
  decodeSnapshot,
  encodeSnapshot,
  scanKey,
  snapshotTotals,
} from "@/core/types/teacher";
import type { AggregatedStats } from "@/core/types/events";

const stats: AggregatedStats = {
  totalAttempts: 15,
  totalSuccess: 11,
  byExoId: {
    "3e.statistiques": { attempts: 8, success: 6 },
    "3e.pourcentages": { attempts: 7, success: 5 },
  },
};

describe("encodeSnapshot / decodeSnapshot (payload QR)", () => {
  it("fait l'aller-retour sans perte", () => {
    const text = encodeSnapshot(
      { pseudonym: "Mathematician_Fox_42", classCode: "3EME2-2026" },
      stats,
      "2026-07-07T10:00:00.000Z",
    );
    const decoded = decodeSnapshot(text);
    expect(decoded).not.toBeNull();
    expect(decoded!.pseudonym).toBe("Mathematician_Fox_42");
    expect(decoded!.classCode).toBe("3EME2-2026");
    expect(decoded!.capturedAt).toBe("2026-07-07T10:00:00.000Z");
    expect(decoded!.stats["3e.statistiques"]).toEqual([8, 6]);
    expect(snapshotTotals(decoded!)).toEqual({ attempts: 15, success: 11 });
  });

  it("accepte un élève sans classe", () => {
    const text = encodeSnapshot({ pseudonym: "Curious_Owl_17", classCode: null }, stats);
    const decoded = decodeSnapshot(text);
    expect(decoded).not.toBeNull();
    expect(decoded!.classCode).toBeNull();
    expect(scanKey(decoded!)).toBe("SANS-CLASSE/Curious_Owl_17");
  });

  it("rejette les QR étrangers ou corrompus sans lever", () => {
    expect(decodeSnapshot("https://example.com")).toBeNull();
    expect(decodeSnapshot("MVX1:")).toBeNull();
    expect(decodeSnapshot("MVX1:{pas du json")).toBeNull();
    expect(decodeSnapshot('MVX1:{"p":"<script>","c":null,"t":"2026-01-01","s":{}}')).toBeNull();
    expect(decodeSnapshot('MVX1:{"p":"Ok_Fox_1","c":"!!","t":"2026-01-01","s":{}}')).toBeNull();
    expect(decodeSnapshot('MVX1:{"p":"Ok_Fox_1","c":null,"t":"pas-une-date","s":{}}')).toBeNull();
    // Réussites > tentatives = données incohérentes.
    expect(
      decodeSnapshot('MVX1:{"p":"Ok_Fox_1","c":null,"t":"2026-01-01","s":{"x":[2,5]}}'),
    ).toBeNull();
    // Compteurs négatifs ou non entiers.
    expect(
      decodeSnapshot('MVX1:{"p":"Ok_Fox_1","c":null,"t":"2026-01-01","s":{"x":[-1,0]}}'),
    ).toBeNull();
    expect(
      decodeSnapshot('MVX1:{"p":"Ok_Fox_1","c":null,"t":"2026-01-01","s":{"x":[1.5,1]}}'),
    ).toBeNull();
  });

  it("le payload d'un profil réel tient largement dans un QR (< 1 Ko)", () => {
    const bigStats: AggregatedStats = {
      totalAttempts: 0,
      totalSuccess: 0,
      byExoId: Object.fromEntries(
        Array.from({ length: 13 }, (_, i) => [
          `3e.typologie-numero-${i}`,
          { attempts: 999, success: 999 },
        ]),
      ),
    };
    const text = encodeSnapshot(
      { pseudonym: "Mathematician_Marmot_99", classCode: "3EME7-2026" },
      bigStats,
    );
    expect(text.length).toBeLessThan(1024);
    expect(decodeSnapshot(text)).not.toBeNull();
  });
});
