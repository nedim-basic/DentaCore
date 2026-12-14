import { useCallback, useEffect, useState } from "react";
import {
  Package,
  RefreshCw,
  Search,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Boxes,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import zaliheApi from "../services/zaliheApi";

const Zalihe = () => {
  const [artikli, setArtikli] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pretraga, setPretraga] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [sortiranje, setSortiranje] = useState({
    kolona: "Naziv",
    smjer: "asc",
  });

  // DETALJI ARTIKLA
  const [odabraniArtikal, setOdabraniArtikal] = useState(null);
  const [detaljiLoading, setDetaljiLoading] = useState(false);
  const [detaljiError, setDetaljiError] = useState("");

  // IZMJENA ARTIKLA
  const [editMode, setEditMode] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const [opcijeIzmjene, setOpcijeIzmjene] = useState({
    kategorije: [],
    jediniceMjere: [],
    dobavljaci: [],
  });

  const [editForma, setEditForma] = useState({
    Naziv: "",
    KategorijaID: "",
    JedinicaMjereID: "",
    MinimalnaKolicina: "",
    NabavnaCijena: "",
    DobavljacID: "",
    Razlog: "",
  });
  // PAGINACIJA
  const [limitPoStranici, setLimitPoStranici] = useState(10);
  const [trenutnaStranica, setTrenutnaStranica] = useState(1);

  // UČITAVANJE ZALIHA
  const ucitajZalihe = useCallback(async () => {
    const response = await zaliheApi.getAll({
      status: statusFilter || undefined,
    });

    return response.data || [];
  }, [statusFilter]);

  useEffect(() => {
    let aktivan = true;

    ucitajZalihe()
      .then((podaci) => {
        if (!aktivan) return;

        setError("");
        setArtikli(podaci);
      })
      .catch((error) => {
        if (!aktivan) return;

        setError(error.message || "Greška prilikom učitavanja zaliha.");
      })
      .finally(() => {
        if (aktivan) setLoading(false);
      });

    return () => {
      aktivan = false;
    };
  }, [ucitajZalihe]);

  // PRETRAGA
  const filtriraniArtikli = artikli.filter((artikal) => {
    const naziv = artikal.Naziv?.toLowerCase() || "";
    const kategorija = artikal.KategorijeZaliha?.Naziv?.toLowerCase() || "";

    const trazeniPojam = pretraga.toLowerCase();

    return naziv.includes(trazeniPojam) || kategorija.includes(trazeniPojam);
  });

  // PROMJENA SORTIRANJA
  const promijeniSortiranje = (kolona) => {
    setSortiranje((trenutno) => ({
      kolona,
      smjer:
        trenutno.kolona === kolona && trenutno.smjer === "asc" ? "desc" : "asc",
    }));

    setTrenutnaStranica(1);
  };

  // IKONA SORTIRANJA
  const ikonaSortiranja = (kolona) => {
    if (sortiranje.kolona !== kolona) {
      return <ArrowUpDown size={14} className="text-slate-400" />;
    }

    return sortiranje.smjer === "asc" ? (
      <ArrowUp size={14} className="text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowDown size={14} className="text-blue-600 dark:text-blue-400" />
    );
  };

  // SORTIRANJE PODATAKA
  const sortiraniArtikli = [...filtriraniArtikli].sort((a, b) => {
    const { kolona, smjer } = sortiranje;

    const vrijednost = (artikal) => {
      switch (kolona) {
        case "Naziv":
          return artikal.Naziv || "";

        case "Kategorija":
          return artikal.KategorijeZaliha?.Naziv || "";

        case "Kolicina":
          return Number(artikal.Kolicina) || 0;

        case "MinimalnaKolicina":
          return Number(artikal.MinimalnaKolicina) || 0;

        case "JedinicaMjere":
          return artikal.JediniceMjere?.Oznaka || artikal.JedinicaMjere || "";

        case "StatusZalihe":
          return artikal.StatusZalihe || "";

        default:
          return "";
      }
    };

    const prvi = vrijednost(a);
    const drugi = vrijednost(b);

    const rezultat =
      typeof prvi === "number" && typeof drugi === "number"
        ? prvi - drugi
        : String(prvi).localeCompare(String(drugi), "bs", {
            sensitivity: "base",
          });

    return smjer === "asc" ? rezultat : -rezultat;
  });

  // PAGINACIJA - IZRAČUNAVANJE
  const brojArtikala = sortiraniArtikli.length;

  const brojStranica =
    limitPoStranici === "svi"
      ? 1
      : Math.max(1, Math.ceil(brojArtikala / limitPoStranici));

  // Sigurnost ako se broj rezultata smanji
  const aktivnaStranica = Math.min(trenutnaStranica, brojStranica);

  const pocetak =
    limitPoStranici === "svi" ? 0 : (aktivnaStranica - 1) * limitPoStranici;

  const kraj =
    limitPoStranici === "svi"
      ? brojArtikala
      : Math.min(pocetak + limitPoStranici, brojArtikala);

  const prikazaniArtikli = sortiraniArtikli.slice(pocetak, kraj);

  // STATISTIKA
  const dostupni = artikli.filter((a) => a.StatusZalihe === "Dostupno").length;

  const niskaZaliha = artikli.filter(
    (a) => a.StatusZalihe === "Niska zaliha",
  ).length;

  const bezZaliha = artikli.filter(
    (a) => a.StatusZalihe === "Nema zaliha",
  ).length;

  const statistike = [
    {
      naziv: "Ukupno artikala",
      vrijednost: artikli.length,
      opis: "Evidentirani artikli",
      ikona: Boxes,
      boja: "text-blue-600 dark:text-blue-400",
      pozadina: "bg-blue-100 dark:bg-blue-500/10",
    },
    {
      naziv: "Dostupno",
      vrijednost: dostupni,
      opis: "Dovoljna količina",
      ikona: CheckCircle2,
      boja: "text-emerald-600 dark:text-emerald-400",
      pozadina: "bg-emerald-100 dark:bg-emerald-500/10",
    },
    {
      naziv: "Niska zaliha",
      vrijednost: niskaZaliha,
      opis: "Potrebna dopuna",
      ikona: AlertTriangle,
      boja: "text-amber-600 dark:text-amber-400",
      pozadina: "bg-amber-100 dark:bg-amber-500/10",
    },
    {
      naziv: "Bez zaliha",
      vrijednost: bezZaliha,
      opis: "Nema raspoložive količine",
      ikona: XCircle,
      boja: "text-red-600 dark:text-red-400",
      pozadina: "bg-red-100 dark:bg-red-500/10",
    },
  ];

  // STIL STATUSA
  const statusStil = (status) => {
    switch (status) {
      case "Dostupno":
        return "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";

      case "Niska zaliha":
        return "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";

      case "Nema zaliha":
        return "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400";

      default:
        return "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
    }
  };

  // ZAGLAVLJE TABELE
  const zaglavlja = [
    { naziv: "Artikal", kolona: "Naziv" },
    { naziv: "Kategorija", kolona: "Kategorija" },
    { naziv: "Količina", kolona: "Kolicina" },
    { naziv: "Minimum", kolona: "MinimalnaKolicina" },
    { naziv: "Jedinica mjere", kolona: "JedinicaMjere" },
    { naziv: "Status", kolona: "StatusZalihe" },
  ];

  // OSVJEŽAVANJE
  const osvjeziZalihe = async () => {
    setLoading(true);
    setError("");

    try {
      const podaci = await ucitajZalihe();
      setArtikli(podaci);
      setTrenutnaStranica(1);
    } catch (error) {
      setError(error.message || "Greška prilikom učitavanja zaliha.");
    } finally {
      setLoading(false);
    }
  };
  // OTVARANJE DETALJA ARTIKLA
  const otvoriDetalje = async (artikalId) => {
    setOdabraniArtikal(null);
    setDetaljiLoading(true);
    setDetaljiError("");

    try {
      const [artikalResponse, historijaResponse] = await Promise.all([
        zaliheApi.getById(artikalId),
        zaliheApi.getHistorija(artikalId),
      ]);

      setOdabraniArtikal({
        ...artikalResponse.data,
        Historija: historijaResponse.data || [],
      });
    } catch (error) {
      setDetaljiError(
        error.message || "Greška prilikom učitavanja detalja artikla.",
      );
    } finally {
      setDetaljiLoading(false);
    }
  };

  const pokreniIzmjenu = async () => {
  if (!odabraniArtikal) return;

  setEditError("");

  try {
    const response = await zaliheApi.getOpcijeIzmjene();

    setOpcijeIzmjene(response.data);

    setEditForma({
      Naziv: odabraniArtikal.Naziv || "",
      KategorijaID: String(odabraniArtikal.KategorijaID || ""),
      JedinicaMjereID: String(odabraniArtikal.JedinicaMjereID || ""),
      MinimalnaKolicina: String(odabraniArtikal.MinimalnaKolicina ?? ""),
      NabavnaCijena: String(odabraniArtikal.NabavnaCijena ?? ""),
      DobavljacID: String(odabraniArtikal.DobavljacID || ""),
      Razlog: "",
    });

    setEditMode(true);
  } catch (error) {
    setEditError(
      error.message || "Nije moguće učitati podatke za izmjenu artikla.",
    );
  }
};

const sacuvajIzmjene = async (e) => {
  e.preventDefault();

  if (!odabraniArtikal) return;

  setEditLoading(true);
  setEditError("");

  try {
    await zaliheApi.updateArtikal(odabraniArtikal.ArtikalID, {
      ...editForma,
      KategorijaID: Number(editForma.KategorijaID),
      JedinicaMjereID: Number(editForma.JedinicaMjereID),
      MinimalnaKolicina: Number(editForma.MinimalnaKolicina),
      NabavnaCijena: Number(editForma.NabavnaCijena),
      DobavljacID: editForma.DobavljacID
        ? Number(editForma.DobavljacID)
        : null,
    });

    setEditMode(false);

    await otvoriDetalje(odabraniArtikal.ArtikalID);
    await ucitajZalihe();
  } catch (error) {
    setEditError(
      error.message || "Došlo je do greške prilikom izmjene artikla.",
    );
  } finally {
    setEditLoading(false);
  }
};

const promijeniEditPolje = (e) => {
  const { name, value } = e.target;

  setEditForma((prev) => ({
    ...prev,
    [name]: value,
  }));
};

  // ZATVARANJE DETALJA ARTIKLA
  const zatvoriDetalje = () => {
    setOdabraniArtikal(null);
    setDetaljiError("");
  };

  return (
    <div className="space-y-6 p-4">
      {/* NASLOV */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Zalihe
          </h1>

          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Pregled i upravljanje zalihama stomatološke ordinacije.
          </p>
        </div>

        <button
          onClick={osvjeziZalihe}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Osvježi
        </button>
      </div>

      {/* STATISTIKA */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statistike.map((statistika) => {
          const Ikona = statistika.ikona;

          return (
            <div
              key={statistika.naziv}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {statistika.naziv}
                  </p>

                  <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                    {statistika.vrijednost}
                  </p>
                </div>

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl ${statistika.pozadina}`}
                >
                  <Ikona size={23} className={statistika.boja} />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                {statistika.opis}
              </p>
            </div>
          );
        })}
      </div>

      {/* TABELA */}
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
          </>
        )}
      </div>

      {/* MODAL DETALJA ARTIKLA */}
      {(detaljiLoading || detaljiError || odabraniArtikal) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-4xl rounded-2xl bg-white p-6 text-slate-900 shadow-2xl dark:bg-slate-800 dark:text-white">
            {/* ZAGLAVLJE */}
            <div className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-700">
              <div>
                <h2 className="text-xl font-bold">Detalji artikla</h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Pregled osnovnih podataka, pakovanja i historije zaliha
                </p>
              </div>

              <button
                onClick={zatvoriDetalje}
                className="rounded-lg px-3 py-2 text-slate-500 transition hover:bg-slate-100 hover:text-red-500 dark:hover:bg-slate-700"
              >
                ✕
              </button>
            </div>

            {/* SADRŽAJ */}
            {detaljiLoading ? (
              <div className="py-16 text-center">
                <RefreshCw className="mx-auto mb-3 animate-spin" size={32} />
                <p className="text-slate-600 dark:text-slate-300">
                  Učitavanje detalja artikla...
                </p>
              </div>
            ) : detaljiError ? (
              <div className="rounded-lg bg-red-50 p-4 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                {detaljiError}
              </div>
            ) : odabraniArtikal ? (
  <div className="space-y-6">
    {/* DUGME ZA IZMJENU */}
    {!editMode && (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={pokreniIzmjenu}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Izmijeni artikal
        </button>
      </div>
    )}

    {/* FORMA ZA IZMJENU */}
    {editMode ? (
      <form onSubmit={sacuvajIzmjene} className="space-y-5">
        <section>
          <h3 className="mb-3 text-lg font-semibold">
            Izmjena podataka artikla
          </h3>

          <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-700/50">
            {/* NAZIV */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">
                Naziv artikla *
              </label>
              <input
                type="text"
                name="Naziv"
                value={editForma.Naziv}
                onChange={promijeniEditPolje}
                required
                maxLength={140}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* KATEGORIJA */}
            <div>
              <label className="mb-1 block text-sm font-medium">
                Kategorija *
              </label>
              <select
                name="KategorijaID"
                value={editForma.KategorijaID}
                onChange={promijeniEditPolje}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Odaberi kategoriju</option>
                {opcijeIzmjene.kategorije.map((kategorija) => (
                  <option
                    key={kategorija.KategorijaID}
                    value={kategorija.KategorijaID}
                  >
                    {kategorija.Naziv}
                  </option>
                ))}
              </select>
            </div>

            {/* JEDINICA MJERE */}
            <div>
              <label className="mb-1 block text-sm font-medium">
                Jedinica mjere *
              </label>
              <select
                name="JedinicaMjereID"
                value={editForma.JedinicaMjereID}
                onChange={promijeniEditPolje}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Odaberi jedinicu</option>
                {opcijeIzmjene.jediniceMjere.map((jedinica) => (
                  <option
                    key={jedinica.JedinicaMjereID}
                    value={jedinica.JedinicaMjereID}
                  >
                    {jedinica.Naziv} ({jedinica.Oznaka})
                  </option>
                ))}
              </select>
            </div>

            {/* MINIMALNA KOLIČINA */}
            <div>
              <label className="mb-1 block text-sm font-medium">
                Minimalna količina *
              </label>
              <input
                type="number"
                name="MinimalnaKolicina"
                value={editForma.MinimalnaKolicina}
                onChange={promijeniEditPolje}
                min="0"
                step="0.01"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* NABAVNA CIJENA */}
            <div>
              <label className="mb-1 block text-sm font-medium">
                Nabavna cijena (KM) *
              </label>
              <input
                type="number"
                name="NabavnaCijena"
                value={editForma.NabavnaCijena}
                onChange={promijeniEditPolje}
                min="0"
                step="0.01"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {/* DOBAVLJAČ */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">
                Dobavljač
              </label>
              <select
                name="DobavljacID"
                value={editForma.DobavljacID}
                onChange={promijeniEditPolje}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Bez dobavljača</option>
                {opcijeIzmjene.dobavljaci.map((dobavljac) => (
                  <option
                    key={dobavljac.DobavljacID}
                    value={dobavljac.DobavljacID}
                  >
                    {dobavljac.Naziv}
                  </option>
                ))}
              </select>
            </div>

            {/* RAZLOG */}
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium">
                Razlog izmjene *
              </label>
              <textarea
                name="Razlog"
                value={editForma.Razlog}
                onChange={promijeniEditPolje}
                required
                rows={3}
                maxLength={500}
                placeholder="Unesite razlog izmjene podataka..."
                className="w-full resize-y rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        </section>

        {editError && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {editError}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => {
              setEditMode(false);
              setEditError("");
            }}
            disabled={editLoading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Odustani
          </button>

          <button
            type="submit"
            disabled={editLoading}
            className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editLoading ? "Spremanje..." : "Sačuvaj izmjene"}
          </button>
        </div>
      </form>
    ) : (
      <>
        {/* OSNOVNI PODACI */}
        <section>
          <h3 className="mb-3 text-lg font-semibold">
            Osnovni podaci
          </h3>

          <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 dark:bg-slate-700/50">
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Naziv artikla
              </p>
              <p className="font-semibold">{odabraniArtikal.Naziv}</p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Kategorija
              </p>
              <p className="font-semibold">
                {odabraniArtikal.KategorijeZaliha?.Naziv || "-"}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Jedinica mjere
              </p>
              <p className="font-semibold">
                {odabraniArtikal.JediniceMjere?.Oznaka || "-"}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Trenutna količina
              </p>
              <p className="font-semibold">
                {odabraniArtikal.Kolicina}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Minimalna količina
              </p>
              <p className="font-semibold">
                {odabraniArtikal.MinimalnaKolicina}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-500 dark:text-slate-300">
                Nabavna cijena
              </p>
              <p className="font-semibold">
                {odabraniArtikal.NabavnaCijena} KM
              </p>
            </div>
          </div>
        </section>
      </>
    )}

    {/* HISTORIJA */}
    <section>
      <h3 className="mb-3 text-lg font-semibold">
        Historija izmjena
      </h3>

      {odabraniArtikal.Historija?.length > 0 ? (
        <div className="max-h-72 space-y-3 overflow-y-auto">
          {odabraniArtikal.Historija.map((zapis) => (
            <div
              key={zapis.HistorijaID}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{zapis.Akcija}</p>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {zapis.DatumIzmjene
                    ? new Date(zapis.DatumIzmjene).toLocaleString("bs-BA")
                    : "-"}
                </span>
              </div>

              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Polje: {zapis.Polje || "-"}
              </p>

              {zapis.StaraVrijednost != null && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Stara vrijednost: {zapis.StaraVrijednost}
                </p>
              )}

              {zapis.NovaVrijednost != null && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Nova vrijednost: {zapis.NovaVrijednost}
                </p>
              )}

              {zapis.Razlog && (
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Razlog: {zapis.Razlog}
                </p>
              )}

              <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                Korisnik:{" "}
                {zapis.Korisnici?.KorisnickoIme || "Nepoznato"}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 dark:bg-slate-700/50 dark:text-slate-300">
          Nema evidentirane historije izmjena.
        </p>
      )}
    </section>
  </div>
) : null}
          </div>
        </div>
      )}
    </div>
  );
};

export default Zalihe;
