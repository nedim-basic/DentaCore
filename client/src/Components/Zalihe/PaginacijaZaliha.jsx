
import { ChevronLeft, ChevronRight } from "lucide-react";

const PaginacijaZaliha = ({
  brojArtikala,
  pocetak,
  kraj,
  limitPoStranici,
  setLimitPoStranici,
  setTrenutnaStranica,
  aktivnaStranica,
  brojStranica,
}) => {
  return (
    <div className="flex flex-col gap-4 border-t border-slate-200 bg-slate-50 px-5 py-4 dark:border-slate-700 dark:bg-slate-900/40 sm:flex-row sm:items-center sm:justify-between">
      {/* BROJ PRIKAZANIH ARTIKALA */}
      <div className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:items-center sm:gap-3">
        <span>
          Prikazano{" "}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {brojArtikala === 0 ? 0 : pocetak + 1}–{kraj}
          </strong>{" "}
          od{" "}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">
            {brojArtikala}
          </strong>{" "}
          artikala
        </span>

        <span className="hidden sm:inline">|</span>

        <span className="flex items-center gap-2">
          Artikala po stranici:
          <select
            value={limitPoStranici}
            onChange={(e) => {
              const vrijednost =
                e.target.value === "svi"
                  ? "svi"
                  : Number(e.target.value);

              setLimitPoStranici(vrijednost);
              setTrenutnaStranica(1);
            }}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
            aria-label="Broj artikala po stranici"
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value="svi">Svi</option>
          </select>
        </span>
      </div>

      {/* KONTROLE STRANICA */}
      {limitPoStranici !== "svi" && (
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Stranica {aktivnaStranica} od {brojStranica}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setTrenutnaStranica((stranica) =>
                  Math.max(1, stranica - 1),
                )
              }
              disabled={aktivnaStranica === 1}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="Prethodna stranica"
            >
              <ChevronLeft size={18} />
            </button>

            <button
              type="button"
              onClick={() =>
                setTrenutnaStranica((stranica) =>
                  Math.min(brojStranica, stranica + 1),
                )
              }
              disabled={aktivnaStranica === brojStranica}
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="Sljedeća stranica"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaginacijaZaliha;
