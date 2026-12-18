import { useMemo, useState } from "react";
import { RefreshCw, X, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import IzvozExcelDugme from "./IzvozExcelDugme";
import IzvozPDFDugme from "./IzvozPDFDugme";
import {
  izveziLagerPDF,
  izveziNiskeZalihePDF,
  izveziArtikleBezZalihaPDF,
} from "../../Utils/izvjestajiZalihaPDF";

const tipoviIzvjestaja = [
  {
    id: "lager",
    naziv: "Lager lista",
    opis: "Pregled svih artikala na stanju uz filtriranje po kategorijama.",
    boja: "blue",
  },
  {
    id: "niske",
    naziv: "Artikli sa niskim zalihama",
    opis: "Pregled artikala ispod minimalne količine.",
    boja: "yellow",
  },
  {
    id: "nema",
    naziv: "Artikli bez zaliha",
    opis: "Pregled artikala kojih trenutno nema na stanju.",
    boja: "red",
  },
];

const bojeIzvjestaja = {
  blue: "border-slate-200 hover:border-blue-500 hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800",
  yellow:
    "border-slate-200 hover:border-yellow-500 hover:bg-yellow-50 dark:border-slate-700 dark:hover:bg-slate-800",
  red: "border-slate-200 hover:border-red-500 hover:bg-red-50 dark:border-slate-700 dark:hover:bg-slate-800",
};

const IzvjestajiZalihaModal = ({
  prikaziIzvjestaje,
  setPrikaziIzvjestaje,
  odabraniIzvjestaj,
  setOdabraniIzvjestaj,
  artikliIzvjestaja,
  izvjestajLoading,
  izvjestajError,
  izveziLagerExcel,
  izveziNiskeZaliheExcel,
  izveziArtikleBezZalihaExcel,
}) => {
  // null = sve kategorije označene po defaultu
  // [] = nijedna kategorija nije označena
  const [odabraneKategorije, setOdabraneKategorije] = useState(null);

  // Postavke sortiranja
  const [sortiranje, setSortiranje] = useState({
    kolona: "Naziv",
    smjer: "asc",
  });

  // Jedinstvene kategorije
  const kategorije = useMemo(() => {
    const jedinstveneKategorije = new Map();

    artikliIzvjestaja.forEach((artikal) => {
      const naziv =
        artikal.KategorijeZaliha?.Naziv ||
        artikal.Kategorija ||
        "Bez kategorije";

      const id = String(artikal.KategorijaID ?? naziv);

      if (!jedinstveneKategorije.has(id)) {
        jedinstveneKategorije.set(id, {
          id,
          naziv,
        });
      }
    });

    return Array.from(jedinstveneKategorije.values()).sort((a, b) =>
      a.naziv.localeCompare(b.naziv, "bs"),
    );
  }, [artikliIzvjestaja]);

  // Efektivni odabir kategorija
  const efektivnoOdabraneKategorije = useMemo(() => {
    return odabraneKategorije === null
      ? kategorije.map((kategorija) => kategorija.id)
      : odabraneKategorije;
  }, [odabraneKategorije, kategorije]);

  // Filtrirani artikli za Lager listu
  const filtriraniArtikli = useMemo(() => {
    if (efektivnoOdabraneKategorije.length === 0) {
      return [];
    }

    return artikliIzvjestaja.filter((artikal) => {
      const naziv =
        artikal.KategorijeZaliha?.Naziv ||
        artikal.Kategorija ||
        "Bez kategorije";

      const id = String(artikal.KategorijaID ?? naziv);

      return efektivnoOdabraneKategorije.includes(id);
    });
  }, [artikliIzvjestaja, efektivnoOdabraneKategorije]);

  // Artikli sa niskim zalihama
  const artikliNiskeZalihe = useMemo(
    () =>
      artikliIzvjestaja.filter(
        (artikal) => artikal.StatusZalihe === "Niska zaliha",
      ),
    [artikliIzvjestaja],
  );

  // Artikli bez zaliha
  const artikliBezZaliha = useMemo(
    () =>
      artikliIzvjestaja.filter((artikal) => Number(artikal.Kolicina || 0) <= 0),
    [artikliIzvjestaja],
  );

  // Dohvatanje vrijednosti za sortiranje
  const dohvatiVrijednostZaSortiranje = (artikal, kolona) => {
    const kategorija =
      artikal.KategorijeZaliha?.Naziv || artikal.Kategorija || "Bez kategorije";

    switch (kolona) {
      case "Naziv":
        return artikal.Naziv || "";

      case "Kategorija":
        return kategorija;

      case "Kolicina":
        return Number(artikal.Kolicina || 0);

      case "NabavnaCijena":
        return Number(artikal.NabavnaCijena || 0);

      case "Vrijednost":
        return (
          Number(artikal.Kolicina || 0) * Number(artikal.NabavnaCijena || 0)
        );

      case "MinimalnaKolicina":
        return Number(artikal.MinimalnaKolicina || 0);

      default:
        return "";
    }
  };

  // Promjena sortiranja
  const promijeniSortiranje = (kolona) => {
    setSortiranje((trenutno) => ({
      kolona,
      smjer:
        trenutno.kolona === kolona && trenutno.smjer === "asc" ? "desc" : "asc",
    }));
  };

  // Sortiranje niza artikala
  const sortirajArtikle = (artikli) => {
    return [...artikli].sort((a, b) => {
      const vrijednostA = dohvatiVrijednostZaSortiranje(a, sortiranje.kolona);

      const vrijednostB = dohvatiVrijednostZaSortiranje(b, sortiranje.kolona);

      const rezultat =
        typeof vrijednostA === "number" && typeof vrijednostB === "number"
          ? vrijednostA - vrijednostB
          : String(vrijednostA).localeCompare(String(vrijednostB), "bs", {
              sensitivity: "base",
            });

      return sortiranje.smjer === "asc" ? rezultat : -rezultat;
    });
  };

  // Sortirani nizovi
  const sortiraniFiltriraniArtikli = sortirajArtikle(filtriraniArtikli);

  const sortiraniArtikliNiskeZalihe = sortirajArtikle(artikliNiskeZalihe);

  const sortiraniArtikliBezZaliha = sortirajArtikle(artikliBezZaliha);

  // Formatiranje novca
  const formatirajNovac = (iznos) =>
    new Intl.NumberFormat("bs-BA", {
      style: "currency",
      currency: "BAM",
    }).format(iznos);

  // Ukupna vrijednost Lager liste
  const ukupnaVrijednost = filtriraniArtikli.reduce(
    (ukupno, artikal) =>
      ukupno +
      Number(artikal.Kolicina || 0) * Number(artikal.NabavnaCijena || 0),
    0,
  );

  // Ručno označavanje kategorije
  const promijeniKategoriju = (id) => {
    const trenutne =
      odabraneKategorije === null
        ? kategorije.map((kategorija) => kategorija.id)
        : odabraneKategorije;

    setOdabraneKategorije(
      trenutne.includes(id)
        ? trenutne.filter((kategorija) => kategorija !== id)
        : [...trenutne, id],
    );
  };

  // Označi sve kategorije
  const oznaciSveKategorije = () => {
    setOdabraneKategorije(kategorije.map((kategorija) => kategorija.id));
  };

  // Očisti odabir kategorija
  const ocistiOdabirKategorija = () => {
    setOdabraneKategorije([]);
  };

  // Reset sortiranja
  const resetujSortiranje = () => {
    setSortiranje({
      kolona: "Naziv",
      smjer: "asc",
    });
  };

  // Zaglavlje kolone sa strelicom
  const zaglavljeKolone = (naziv, kolona, poravnanje = "left") => {
    const aktivna = sortiranje.kolona === kolona;

    const klasePoravnanja = poravnanje === "right" ? "text-right" : "text-left";

    return (
      <th className={`px-4 py-3 ${klasePoravnanja}`}>
        <button
          type="button"
          onClick={() => promijeniSortiranje(kolona)}
          className="inline-flex items-center gap-2 font-semibold text-slate-700 transition hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400"
        >
          {naziv}

          {aktivna ? (
            sortiranje.smjer === "asc" ? (
              <ArrowUp size={15} />
            ) : (
              <ArrowDown size={15} />
            )
          ) : (
            <ArrowUpDown size={15} className="text-slate-400" />
          )}
        </button>
      </th>
    );
  };

  // Zatvaranje modala
  const zatvoriModal = () => {
    setPrikaziIzvjestaje(false);
    setOdabraniIzvjestaj(null);
    setOdabraneKategorije(null);
    resetujSortiranje();
  };

  if (!prikaziIzvjestaje) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={zatvoriModal}
    >
      <div
        className="max-h-[90vh] w-fit min-w-[30vw] max-w-[90vw] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              Izvještaji zaliha
            </h2>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Odaberite izvještaj koji želite pregledati.
            </p>
          </div>

          <button
            onClick={zatvoriModal}
            className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Zatvori"
          >
            <X size={20} />
          </button>
        </div>

        {/* IZBOR IZVJEŠTAJA */}
        {!odabraniIzvjestaj ? (
          <div className="flex flex-col gap-4">
            {tipoviIzvjestaja.map((izvjestaj) => (
              <button
                key={izvjestaj.id}
                onClick={() => {
                  setOdabraniIzvjestaj(izvjestaj.id);
                  setOdabraneKategorije(null);
                  resetujSortiranje();
                }}
                className={`rounded-xl border p-5 text-left transition ${
                  bojeIzvjestaja[izvjestaj.boja]
                }`}
              >
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {izvjestaj.naziv}
                </h3>

                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {izvjestaj.opis}
                </p>
              </button>
            ))}
          </div>
        ) : (
          <div>
            {/* NASLOV IZVJEŠTAJA */}
            <button
              onClick={() => {
                setOdabraniIzvjestaj(null);
                setOdabraneKategorije(null);
                resetujSortiranje();
              }}
              className="mb-4 text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
            >
              ← Nazad na izvještaje
            </button>

            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              {tipoviIzvjestaja.find((i) => i.id === odabraniIzvjestaj)?.naziv}
            </h3>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {tipoviIzvjestaja.find((i) => i.id === odabraniIzvjestaj)?.opis}
            </p>

            <div className="mt-5">
              {izvjestajLoading ? (
                <div className="flex items-center justify-center gap-3 py-16 text-slate-500 dark:text-slate-400">
                  <RefreshCw className="animate-spin" size={22} />
                  Učitavanje podataka...
                </div>
              ) : izvjestajError ? (
                <div className="rounded-xl bg-red-50 p-4 text-red-700 dark:bg-red-950/30 dark:text-red-400">
                  {izvjestajError}
                </div>
              ) : (
                <>
                  {/* LAGER LISTA */}
                  {odabraniIzvjestaj === "lager" && (
                    <>
                      {/* FILTER KATEGORIJA */}
                      <div className="mb-5 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h4 className="font-semibold text-slate-900 dark:text-white">
                              Kategorije
                            </h4>

                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              Možete odabrati više kategorija.
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={oznaciSveKategorije}
                              disabled={
                                efektivnoOdabraneKategorije.length ===
                                kategorije.length
                              }
                              className="rounded-lg border border-blue-300 px-3 py-2 text-sm text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-950/30"
                            >
                              Označi sve
                            </button>

                            <button
                              onClick={ocistiOdabirKategorija}
                              disabled={
                                efektivnoOdabraneKategorije.length === 0
                              }
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              Očisti odabir
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {kategorije.map((kategorija) => (
                            <label
                              key={kategorija.id}
                              className="flex cursor-pointer items-center gap-3 rounded-lg bg-slate-50 px-3 py-2.5 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700"
                            >
                              <input
                                type="checkbox"
                                checked={efektivnoOdabraneKategorije.includes(
                                  kategorija.id,
                                )}
                                onChange={() =>
                                  promijeniKategoriju(kategorija.id)
                                }
                                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />

                              <span className="text-sm text-slate-700 dark:text-slate-200">
                                {kategorija.naziv}
                              </span>
                            </label>
                          ))}
                        </div>

                        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                          Odabrano kategorija:{" "}
                          {efektivnoOdabraneKategorije.length} /{" "}
                          {kategorije.length}
                        </p>
                      </div>

                      {/* STATISTIKA */}
                      <div className="mb-5 grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl bg-blue-50 p-4 dark:bg-blue-950/30">
                          <p className="text-sm text-blue-700 dark:text-blue-300">
                            Broj artikala
                          </p>

                          <p className="mt-1 text-2xl font-bold text-blue-900 dark:text-white">
                            {filtriraniArtikli.length}
                          </p>
                        </div>

                        <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
                          <p className="text-sm text-emerald-700 dark:text-emerald-300">
                            Ukupna vrijednost
                          </p>

                          <p className="mt-1 text-2xl font-bold text-emerald-900 dark:text-white">
                            {formatirajNovac(ukupnaVrijednost)}
                          </p>
                        </div>
                      </div>

                      {/* IZVOZ */}
                      <div className="mb-4 flex flex-wrap justify-end gap-2">
                        <IzvozExcelDugme
                          onExport={() =>
                            izveziLagerExcel(sortiraniFiltriraniArtikli)
                          }
                          disabled={sortiraniFiltriraniArtikli.length === 0}
                        />

                        <IzvozPDFDugme
                          onExport={() =>
                            izveziLagerPDF(sortiraniFiltriraniArtikli)
                          }
                          disabled={sortiraniFiltriraniArtikli.length === 0}
                        />
                      </div>

                      {/* TABELA LAGER LISTE */}
                      {filtriraniArtikli.length === 0 ? (
                        <p className="py-10 text-center text-slate-500 dark:text-slate-400">
                          Nema artikala za odabrane kategorije.
                        </p>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                          <table className="w-full text-sm">
                            <thead className="bg-slate-100 dark:bg-slate-800">
                              <tr>
                                {zaglavljeKolone("Artikal", "Naziv")}
                                {zaglavljeKolone("Kategorija", "Kategorija")}
                                {zaglavljeKolone(
                                  "Količina",
                                  "Kolicina",
                                  "right",
                                )}
                                {zaglavljeKolone(
                                  "Nabavna cijena",
                                  "NabavnaCijena",
                                  "right",
                                )}
                                {zaglavljeKolone(
                                  "Vrijednost",
                                  "Vrijednost",
                                  "right",
                                )}
                              </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                              {sortiraniFiltriraniArtikli.map((artikal) => (
                                <tr key={artikal.ArtikalID}>
                                  <td className="px-4 py-3 text-slate-900 dark:text-white">
                                    {artikal.Naziv}
                                  </td>

                                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                    {artikal.KategorijeZaliha?.Naziv ||
                                      artikal.Kategorija ||
                                      "Bez kategorije"}
                                  </td>

                                  <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">
                                    {artikal.Kolicina}
                                  </td>

                                  <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">
                                    {formatirajNovac(
                                      Number(artikal.NabavnaCijena || 0),
                                    )}
                                  </td>

                                  <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">
                                    {formatirajNovac(
                                      Number(artikal.Kolicina || 0) *
                                        Number(artikal.NabavnaCijena || 0),
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}

                  {/* NISKE ZALIHE */}
                  {odabraniIzvjestaj === "niske" && (
                    <>
                      <div className="mb-5 rounded-xl bg-yellow-50 p-4 dark:bg-yellow-950/30">
                        <p className="text-sm text-yellow-700 dark:text-yellow-300">
                          Broj artikala sa niskim zalihama
                        </p>

                        <p className="mt-1 text-2xl font-bold text-yellow-900 dark:text-white">
                          {artikliNiskeZalihe.length}
                        </p>
                      </div>

                      <div className="mb-4 flex justify-end gap-2">
                        <IzvozExcelDugme
                          onExport={() =>
                            izveziNiskeZaliheExcel(sortiraniArtikliNiskeZalihe)
                          }
                          disabled={artikliNiskeZalihe.length === 0}
                        />
                        <IzvozPDFDugme
                          onExport={() =>
                            izveziNiskeZalihePDF(sortiraniArtikliNiskeZalihe)
                          }
                          disabled={artikliNiskeZalihe.length === 0}
                        />
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-100 dark:bg-slate-800">
                            <tr>
                              {zaglavljeKolone("Artikal", "Naziv")}
                              {zaglavljeKolone("Kategorija", "Kategorija")}
                              {zaglavljeKolone("Količina", "Kolicina", "right")}
                              {zaglavljeKolone(
                                "Minimum",
                                "MinimalnaKolicina",
                                "right",
                              )}
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {sortiraniArtikliNiskeZalihe.map((artikal) => (
                              <tr key={artikal.ArtikalID}>
                                <td className="px-4 py-3 text-slate-900 dark:text-white">
                                  {artikal.Naziv}
                                </td>

                                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                  {artikal.KategorijeZaliha?.Naziv ||
                                    artikal.Kategorija ||
                                    "Bez kategorije"}
                                </td>

                                <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">
                                  {artikal.Kolicina}
                                </td>

                                <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">
                                  {artikal.MinimalnaKolicina}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {/* BEZ ZALIHA */}
                  {odabraniIzvjestaj === "nema" && (
                    <>
                      <div className="mb-5 rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
                        <p className="text-sm text-red-700 dark:text-red-300">
                          Broj artikala bez zaliha
                        </p>

                        <p className="mt-1 text-2xl font-bold text-red-900 dark:text-white">
                          {artikliBezZaliha.length}
                        </p>
                      </div>

                      <div className="mb-4 flex justify-end gap-2">
                        <IzvozExcelDugme
                          onExport={() =>
                            izveziArtikleBezZalihaExcel(
                              sortiraniArtikliBezZaliha,
                            )
                          }
                          disabled={artikliBezZaliha.length === 0}
                        />
                        <IzvozPDFDugme
                          onExport={() =>
                            izveziArtikleBezZalihaPDF(sortiraniArtikliBezZaliha)
                          }
                          disabled={artikliBezZaliha.length === 0}
                        />
                      </div>

                      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                        <table className="w-full text-sm">
                          <thead className="bg-slate-100 dark:bg-slate-800">
                            <tr>
                              {zaglavljeKolone("Artikal", "Naziv")}
                              {zaglavljeKolone("Kategorija", "Kategorija")}
                              {zaglavljeKolone("Količina", "Kolicina", "right")}
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                            {sortiraniArtikliBezZaliha.map((artikal) => (
                              <tr key={artikal.ArtikalID}>
                                <td className="px-4 py-3 text-slate-900 dark:text-white">
                                  {artikal.Naziv}
                                </td>

                                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                  {artikal.KategorijeZaliha?.Naziv ||
                                    artikal.Kategorija ||
                                    "Bez kategorije"}
                                </td>

                                <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-200">
                                  {artikal.Kolicina}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default IzvjestajiZalihaModal;
