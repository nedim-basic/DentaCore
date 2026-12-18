
import { Search, RefreshCw, Package } from "lucide-react";
import PaginacijaZaliha from "./PaginacijaZaliha";

const TabelaZaliha = ({
  artikli,
  pretraga,
  setPretraga,
  statusFilter,
  setStatusFilter,
  loading,
  error,
  sortiraniArtikli,
  zaglavlja,
  sortiranje,
  promijeniSortiranje,
  ikonaSortiranja,
  prikazaniArtikli,
  otvoriDetalje,
  statusStil,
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
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
      {/* PRETRAGA I FILTER */}
      <div className="flex flex-col gap-4 border-b border-slate-200 p-5 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Evidencija artikala
          </h2>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ukupno {artikli.length} artikala u evidenciji
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:max-w-md sm:flex-row">
          <div className="relative w-full">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={pretraga}
              onChange={(e) => {
                setPretraga(e.target.value);
                setTrenutnaStranica(1);
              }}
              placeholder="Pretraži artikle..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setTrenutnaStranica(1);
            }}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            aria-label="Filtriraj po statusu zaliha"
          >
            <option value="">Svi statusi</option>
            <option value="Dostupno">Dostupno</option>
            <option value="Niska zaliha">Niska zaliha</option>
            <option value="Nema zaliha">Nema zaliha</option>
          </select>
        </div>
      </div>

      {/* SADRŽAJ */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16">
          <RefreshCw size={28} className="animate-spin text-blue-500" />

          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Učitavanje zaliha...
          </p>
        </div>
      ) : error ? (
        <div className="m-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      ) : sortiraniArtikli.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-700">
            <Package
              size={30}
              className="text-slate-500 dark:text-slate-300"
            />
          </div>

          <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
            {pretraga ? "Nema rezultata pretrage" : "Nema artikala"}
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {pretraga
              ? "Pokušaj s drugim pojmom za pretragu."
              : "Trenutno nema artikala u evidenciji zaliha."}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900/60">
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  {zaglavlja.map((zaglavlje) => (
                    <th
                      key={zaglavlje.kolona}
                      onClick={() => promijeniSortiranje(zaglavlje.kolona)}
                      aria-sort={
                        sortiranje.kolona === zaglavlje.kolona
                          ? sortiranje.smjer === "asc"
                            ? "ascending"
                            : "descending"
                          : "none"
                      }
                      className="cursor-pointer select-none whitespace-nowrap px-5 py-4 font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-700/60 dark:hover:text-blue-400"
                    >
                      <span className="inline-flex items-center gap-2">
                        {zaglavlje.naziv}
                        {ikonaSortiranja(zaglavlje.kolona)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {prikazaniArtikli.map((artikal) => (
                  <tr
                    key={artikal.ArtikalID}
                    onClick={() => otvoriDetalje(artikal.ArtikalID)}
                    title="Klikni za pregled detalja artikla"
                    className="cursor-pointer transition hover:bg-blue-50 dark:hover:bg-slate-700/60"
                  >
                    <td className="px-5 py-4">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {artikal.Naziv}
                      </div>

                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        ID: {artikal.ArtikalID}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-700 dark:text-slate-200">
                      {artikal.KategorijeZaliha?.Naziv || "-"}
                    </td>

                    <td className="px-5 py-4 font-semibold tabular-nums text-slate-900 dark:text-white">
                      {artikal.Kolicina}
                    </td>

                    <td className="px-5 py-4 tabular-nums text-slate-600 dark:text-slate-300">
                      {artikal.MinimalnaKolicina}
                    </td>

                    <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                      {artikal.JediniceMjere?.Oznaka ||
                        artikal.JedinicaMjere ||
                        "-"}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${statusStil(
                          artikal.StatusZalihe,
                        )}`}
                      >
                        {artikal.StatusZalihe || "Nepoznato"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* PAGINACIJA */}
          <PaginacijaZaliha
            brojArtikala={brojArtikala}
            pocetak={pocetak}
            kraj={kraj}
            limitPoStranici={limitPoStranici}
            setLimitPoStranici={setLimitPoStranici}
            setTrenutnaStranica={setTrenutnaStranica}
            aktivnaStranica={aktivnaStranica}
            brojStranica={brojStranica}
          />
        </>
      )}
    </div>
  );
};

export default TabelaZaliha;
