{
  /* REACT IMPORT */
}
import { useCallback, useEffect, useState } from "react";

import {
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Boxes,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FileText,
} from "lucide-react";

{
  /* COMPONENTS */
}
import {
  izveziLagerExcel,
  izveziNiskeZaliheExcel,
  izveziArtikleBezZalihaExcel,
} from "../Utils/izvjestajiZaliha.js";
import StatistikaZaliha from "../Components/Zalihe/StatistikaZaliha.jsx";
import TabelaZaliha from "../Components/Zalihe/TabelaZaliha.jsx";
import DetaljiArtiklaModal from "../Components/Zalihe/DetaljiArtiklaModal.jsx";
import IzvjestajiZalihaModal from "../Components/Zalihe/IzvjestajiZalihaModal.jsx";

{
  /* API */
}
import zaliheApi from "../services/zaliheApi";

{
  /* PAGE COMPONENT */
}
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

  // IVJEŠTAJI
  const [prikaziIzvjestaje, setPrikaziIzvjestaje] = useState(false);
  const [odabraniIzvjestaj, setOdabraniIzvjestaj] = useState(null);
  const [artikliIzvjestaja, setArtikliIzvjestaja] = useState([]);
  const [izvjestajLoading, setIzvjestajLoading] = useState(false);
  const [izvjestajError, setIzvjestajError] = useState("");
  // PAGINACIJA
  const [limitPoStranici, setLimitPoStranici] = useState(10);
  const [trenutnaStranica, setTrenutnaStranica] = useState(1);

  // Tabovi

  const [aktivniTab, setAktivniTab] = useState("zalihe");

  const tabovi = [
    { id: "zalihe", naziv: "Zalihe" },
    { id: "promet", naziv: "Promet" },
    { id: "dobavljaci", naziv: "Dobavljači" },
    { id: "nabavke", naziv: "Nabavke" },
  ];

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

  const ucitajArtikleIzvjestaja = async () => {
    try {
      setIzvjestajLoading(true);
      setIzvjestajError("");

      const response = await zaliheApi.getAll();

      setArtikliIzvjestaja(response.data || []);
    } catch (error) {
      setIzvjestajError(
        error.message || "Greška pri učitavanju podataka izvještaja.",
      );
    } finally {
      setIzvjestajLoading(false);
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
      await osvjeziZalihe();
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
    setEditMode(false);
    setEditError("");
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setOdabraniIzvjestaj(null);
              setPrikaziIzvjestaje(true);
              ucitajArtikleIzvjestaja();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <FileText size={16} />
            Izvještaji
          </button>

          <button
            onClick={osvjeziZalihe}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Osvježi
          </button>
        </div>
      </div>
      
      {/* NAVIGACIJA TABOVA */}

      <div className="border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-end gap-1 overflow-x-auto">
          {tabovi.map((tab) => {
            const aktivan = aktivniTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => setAktivniTab(tab.id)}
                className={`relative shrink-0 rounded-t-xl border border-b-0 px-5 py-3 text-sm font-medium transition-all ${
                  aktivan
                    ? "z-10 border-slate-200 bg-white text-blue-600 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400"
                    : "border-transparent bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800"
                }`}
              >
                {tab.naziv}
              </button>
            );
          })}
        </div>
      </div>

      {/* STATISTIKA */}
      <StatistikaZaliha statistike={statistike} />

      {/* TABELA */}

      <TabelaZaliha
        artikli={artikli}
        pretraga={pretraga}
        setPretraga={setPretraga}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        loading={loading} 
        error={error}
        sortiraniArtikli={sortiraniArtikli}
        zaglavlja={zaglavlja}
        sortiranje={sortiranje}
        promijeniSortiranje={promijeniSortiranje}
        ikonaSortiranja={ikonaSortiranja}
        prikazaniArtikli={prikazaniArtikli}
        otvoriDetalje={otvoriDetalje}
        statusStil={statusStil}
        brojArtikala={brojArtikala}
        pocetak={pocetak}
        kraj={kraj}
        limitPoStranici={limitPoStranici}
        setLimitPoStranici={setLimitPoStranici}
        setTrenutnaStranica={setTrenutnaStranica}
        aktivnaStranica={aktivnaStranica}
        brojStranica={brojStranica}
      />

      {/* MODAL DETALJA ARTIKLA */}

      <DetaljiArtiklaModal
        detaljiLoading={detaljiLoading}
        detaljiError={detaljiError}
        odabraniArtikal={odabraniArtikal}
        zatvoriDetalje={zatvoriDetalje}
        editMode={editMode}
        pokreniIzmjenu={pokreniIzmjenu}
        sacuvajIzmjene={sacuvajIzmjene}
        editForma={editForma}
        promijeniEditPolje={promijeniEditPolje}
        opcijeIzmjene={opcijeIzmjene}
        editError={editError}
        setEditMode={setEditMode}
        setEditError={setEditError}
        editLoading={editLoading}
      />

      <IzvjestajiZalihaModal
        prikaziIzvjestaje={prikaziIzvjestaje}
        setPrikaziIzvjestaje={setPrikaziIzvjestaje}
        odabraniIzvjestaj={odabraniIzvjestaj}
        setOdabraniIzvjestaj={setOdabraniIzvjestaj}
        artikliIzvjestaja={artikliIzvjestaja}
        izvjestajLoading={izvjestajLoading}
        izvjestajError={izvjestajError}
        izveziLagerExcel={izveziLagerExcel}
        izveziNiskeZaliheExcel={izveziNiskeZaliheExcel}
        izveziArtikleBezZalihaExcel={izveziArtikleBezZalihaExcel}
      />
    </div>
  );
};

export default Zalihe;
