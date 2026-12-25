"use client";

import { useState, useMemo } from "react";

const INMATE_CATEGORIES = [
  "remand",
  "h_e_p",
  "convict",
  "juvenile",
  "juvenile_remand",
  "life",
  "condemned",
] as const;

type SentenceEntry = {
  id: number;
  sentenceType: "substantive" | "subsequent";
  execution: "concurrent" | "consecutive";
  offence: string;
  years: number;
  months: number;
  days: number;
};

function formatLabel(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function toIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function SentenceCalculatorFields({
  isHeadquarters,
  facilityId,
  facilityName,
  facilities,
  gangs,
}: {
  isHeadquarters: boolean;
  facilityId: number | null;
  facilityName: string | null;
  facilities: { id: number; name: string }[];
  gangs: { id: number; name: string }[];
}) {
  const [category, setCategory] = useState<string>("remand");
  const [convictionDate, setConvictionDate] = useState<string>("");
  const [remissionRate, setRemissionRate] = useState<number>(1 / 3);
  const [entries, setEntries] = useState<SentenceEntry[]>([
    {
      id: 1,
      sentenceType: "substantive",
      execution: "concurrent",
      offence: "",
      years: 0,
      months: 0,
      days: 0,
    },
  ]);
  const [manualEpd, setManualEpd] = useState<string>("");
  const [manualLpd, setManualLpd] = useState<string>("");

  function addEntry(sentenceType: "substantive" | "subsequent") {
    setEntries((prev) => [
      ...prev,
      {
        id: Date.now(),
        sentenceType,
        execution: sentenceType === "subsequent" ? "consecutive" : "concurrent",
        offence: "",
        years: 0,
        months: 0,
        days: 0,
      },
    ]);
  }

  function updateEntry(id: number, patch: Partial<SentenceEntry>) {
    setEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
    setManualEpd("");
    setManualLpd("");
  }

  function removeEntry(id: number) {
    setEntries((prev) =>
      prev.length > 1 ? prev.filter((item) => item.id !== id) : prev
    );
    setManualEpd("");
    setManualLpd("");
  }

  const computed = useMemo(() => {
    const dateParts = convictionDate
      ? convictionDate.split("-").map(Number)
      : new Array<number>(0);
    const y = dateParts.at(0) || 2026;
    const m = dateParts.at(1) || 1;
    const d = dateParts.at(2) || 1;
    const startUtc = new Date(Date.UTC(y, m - 1, d));
    const msPerDay = 1000 * 60 * 60 * 24;

    let maxRawEndUtc = new Date(startUtc.getTime());

    entries.forEach((item, idx) => {
      const startForItem =
        idx === 0 || item.execution === "concurrent" ? startUtc : maxRawEndUtc;

      const rawEndForItem = new Date(
        Date.UTC(
          startForItem.getUTCFullYear() + item.years,
          startForItem.getUTCMonth() + item.months,
          startForItem.getUTCDate() + item.days
        )
      );

      if (rawEndForItem.getTime() > maxRawEndUtc.getTime()) {
        maxRawEndUtc = rawEndForItem;
      }
    });

    const totalDays = Math.max(
      0,
      Math.round((maxRawEndUtc.getTime() - startUtc.getTime()) / msPerDay)
    );

    const effYears = Math.floor(totalDays / 365);
    const remAfterYears = totalDays % 365;
    const effMonths = Math.floor(remAfterYears / 30);
    const effDays = remAfterYears % 30;

    const noDeterminateEpd = [
      "remand",
      "juvenile_remand",
      "life",
      "condemned",
    ].includes(category);

    if (!convictionDate || totalDays === 0 || noDeterminateEpd) {
      return {
        effYears,
        effMonths,
        effDays,
        totalDays,
        remissionDays: 0,
        autoLpd: "",
        autoEpd: "",
      };
    }

    // LPD = Conviction Date + Sentence - 1 day
    const lpdUtc = new Date(maxRawEndUtc.getTime() - msPerDay);

    // Remission = floor(totalDays * remissionRate) (0 if <= 30 days)
    const remissionDays =
      totalDays <= 30 ? 0 : Math.floor(totalDays * remissionRate);

    // EPD = LPD - Remission + 1 day
    const epdUtc =
      remissionDays > 0
        ? new Date(lpdUtc.getTime() - (remissionDays - 1) * msPerDay)
        : lpdUtc;

    return {
      effYears,
      effMonths,
      effDays,
      totalDays,
      remissionDays,
      autoLpd: toIsoDate(lpdUtc),
      autoEpd: toIsoDate(epdUtc),
    };
  }, [entries, convictionDate, category, remissionRate]);

  const displayedEpd = manualEpd || computed.autoEpd;
  const displayedLpd = manualLpd || computed.autoLpd;

    return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-base-200 pb-2 mb-4 gap-2">
        <h2 className="font-semibold text-base">
          3. Legal, Sentence &amp; Custody Details
        </h2>
        <div className="flex items-center gap-2 text-xs">
          <span className="opacity-70">Remission:</span>
          <select
            value={String(remissionRate)}
            onChange={(e) => {
              setRemissionRate(Number(e.target.value));
              setManualEpd("");
            }}
            className="select select-bordered select-xs"
          >
            <option value={String(1 / 3)}>
              Standard 1/3 Remission (Serves 2/3)
            </option>
            <option value="0">No Remission (Full Sentence)</option>
          </select>
        </div>
      </div>

      <input type="hidden" name="sentenceYears" value={computed.effYears} />
      <input type="hidden" name="sentenceMonths" value={computed.effMonths} />
      <input type="hidden" name="sentenceDays" value={computed.effDays} />
      <input
        type="hidden"
        name="sentencesJson"
        value={JSON.stringify(entries)}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <select
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="select select-bordered select-sm"
        >
          {INMATE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {formatLabel(c)}
            </option>
          ))}
        </select>

        {isHeadquarters ? (
          <select
            name="facilityId"
            required
            defaultValue=""
            className="select select-bordered select-sm"
          >
            <option value="" disabled>
              Holding Facility *
            </option>
            {facilities.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        ) : (
          <>
            <input type="hidden" name="facilityId" value={facilityId ?? ""} />
            <input
              type="text"
              disabled
              value={facilityName ?? "Assigned Facility"}
              className="input input-bordered input-sm"
            />
          </>
        )}

        <select
          name="gangId"
          defaultValue=""
          className="select select-bordered select-sm"
        >
          <option value="">Gang Affiliation (None)</option>
          {gangs.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          name="crime"
          required
          placeholder="Primary Crime / Offence *"
          className="input input-bordered input-sm md:col-span-3"
        />

        <input
          type="text"
          name="courtOfTrial"
          placeholder="Court of Trial"
          className="input input-bordered input-sm"
        />

        <input
          type="text"
          name="policeStation"
          placeholder="Police Station"
          className="input input-bordered input-sm"
        />

        <div>
          <label className="text-xs opacity-70 block mb-1">
            Conviction Date
          </label>
          <input
            type="date"
            name="convictionDate"
            value={convictionDate}
            onChange={(e) => {
              setConvictionDate(e.target.value);
              setManualEpd("");
              setManualLpd("");
            }}
            className="input input-bordered input-sm w-full"
          />
        </div>
      </div>

            <div className="mt-4 p-3 rounded-lg bg-base-200/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide">
            Sentences (Substantive / Subsequent)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => addEntry("substantive")}
              className="btn btn-xs btn-outline btn-primary"
            >
              + Substantive
            </button>
            <button
              type="button"
              onClick={() => addEntry("subsequent")}
              className="btn btn-xs btn-outline btn-secondary"
            >
              + Subsequent
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {entries.map((item, index) => (
            <div
              key={item.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center bg-base-100 p-2 rounded border border-base-300"
            >
              <div className="lg:col-span-2">
                <select
                  value={item.sentenceType}
                  onChange={(e) =>
                    updateEntry(item.id, {
                      sentenceType: e.target.value as
                        | "substantive"
                        | "subsequent",
                    })
                  }
                  className="select select-bordered select-xs w-full font-semibold"
                >
                  <option value="substantive">Substantive</option>
                  <option value="subsequent">Subsequent</option>
                </select>
              </div>

              <div className="lg:col-span-3">
                {index === 0 ? (
                  <span className="badge badge-ghost badge-sm">
                    Primary Count
                  </span>
                ) : (
                  <div className="join w-full">
                    <button
                      type="button"
                      onClick={() =>
                        updateEntry(item.id, { execution: "concurrent" })
                      }
                      className={`btn btn-xs join-item flex-1 ${
                        item.execution === "concurrent"
                          ? "btn-primary"
                          : "btn-outline"
                      }`}
                    >
                      Concurrent
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateEntry(item.id, { execution: "consecutive" })
                      }
                      className={`btn btn-xs join-item flex-1 ${
                        item.execution === "consecutive"
                          ? "btn-secondary"
                          : "btn-outline"
                      }`}
                    >
                      Consecutive
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-3">
                <input
                  type="text"
                  value={item.offence}
                  onChange={(e) =>
                    updateEntry(item.id, { offence: e.target.value })
                  }
                  placeholder={`Count ${index + 1} Offence (Optional)`}
                  className="input input-bordered input-xs w-full"
                />
              </div>

              <div className="lg:col-span-3 grid grid-cols-3 gap-1">
                <input
                  type="number"
                  min={0}
                  value={item.years}
                  onChange={(e) =>
                    updateEntry(item.id, {
                      years: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="Yrs"
                  className="input input-bordered input-xs w-full"
                />
                <input
                  type="number"
                  min={0}
                  max={11}
                  value={item.months}
                  onChange={(e) =>
                    updateEntry(item.id, {
                      months: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="Mos"
                  className="input input-bordered input-xs w-full"
                />
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={item.days}
                  onChange={(e) =>
                    updateEntry(item.id, {
                      days: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  placeholder="Days"
                  className="input input-bordered input-xs w-full"
                />
              </div>

              <div className="lg:col-span-1 text-right">
                {index > 0 && (
                  <button
                    type="button"
                    onClick={() => removeEntry(item.id)}
                    className="btn btn-xs btn-ghost text-error"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="text-xs text-base-content/70 flex flex-wrap justify-between gap-2 pt-1">
          <span>
            Effective Sentence:{" "}
            <strong>
              {computed.effYears}y {computed.effMonths}m {computed.effDays}d
            </strong>{" "}
            ({computed.totalDays} days)
          </span>
          <span>
            Earned Remission: <strong>{computed.remissionDays} days</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <div>
          <label className="text-xs font-semibold text-secondary block mb-1">
            LPD — Latest Possible Discharge (Conviction + Sentence - 1)
          </label>
          <input
            type="date"
            name="expiryDate"
            value={displayedLpd}
            onChange={(e) => setManualLpd(e.target.value)}
            className="input input-bordered input-secondary input-sm w-full"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-primary block mb-1">
            EPD — Earliest Possible Discharge (LPD - Remission + 1)
          </label>
          <input
            type="date"
            name="epd"
            value={displayedEpd}
            onChange={(e) => setManualEpd(e.target.value)}
            className="input input-bordered input-primary input-sm w-full"
          />
        </div>
      </div>
    </div>
  );
}

