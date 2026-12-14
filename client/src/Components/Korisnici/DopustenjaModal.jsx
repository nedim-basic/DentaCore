  import { useEffect, useMemo, useState } from "react";
  import {
    X,
    ShieldCheck,
    Search,
    Save,
    RotateCcw,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    Lock,
  } from "lucide-react";

  import korisniciApi from "../../services/korisniciApi";

  const kategorije = {
    dashboard: "Dashboard",
    pacijenti: "Pacijenti",
    medicinski_kartoni: "Medicinski kartoni",
    termini: "Termini",
    tretmani: "Tretmani",
    usluge: "Usluge",
    zalihe: "Zalihe",
    dobavljaci: "Dobavljači",
    zaposlenici: "Zaposlenici",
    smjene: "Smjene",
    korisnici: "Korisnici",
    uloge: "Uloge",
    finansije: "Finansije",
    placanja: "Plaćanja",
    racuni: "Računi",
    profil: "Profil",
  };

  const stanjeOpcije = [
    { value: "naslijedjeno", label: "Naslijeđeno" },
    { value: "dozvoljeno", label: "Dozvoljeno" },
    { value: "zabranjeno", label: "Zabranjeno" },
  ];

  const getKategorija = (kod) => {
    const prefix = kod.split(".")[0];
    return kategorije[prefix] || "Ostalo";
  };

  function DopustenjaModal({ korisnikId, onClose, onSaved, canEdit = true }) {
    const [korisnik, setKorisnik] = useState(null);
    const [dopustenja, setDopustenja] = useState([]);
    const [pocetnaStanja, setPocetnaStanja] = useState({});
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    useEffect(() => {
      let cancelled = false;

      const load = async () => {
        setLoading(true);
        setError("");

        try {
          const response = await korisniciApi.getDopustenja(korisnikId);

          if (cancelled) return;

          const data = response.data;

          setKorisnik(data.korisnik);
          setDopustenja(data.dopustenja);

          const stanja = {};

          data.dopustenja.forEach((item) => {
            stanja[item.DopustenjeID] =
              item.Individualno === true
                ? "dozvoljeno"
                : item.Individualno === false
                  ? "zabranjeno"
                  : "naslijedjeno";
          });

          setPocetnaStanja(stanja);
        } catch (err) {
          if (!cancelled) {
            setError(err.message || "Greška prilikom učitavanja dopuštenja.");
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      };

      load();

      return () => {
        cancelled = true;
      };
    }, [korisnikId]);

    const grupisanaDopustenja = useMemo(() => {
      const filtered = dopustenja.filter((item) => {
        const value = `${item.Naziv} ${item.Kod}`.toLowerCase();
        return value.includes(search.toLowerCase());
      });

      return filtered.reduce((groups, item) => {
        const category = getKategorija(item.Kod);

        if (!groups[category]) groups[category] = [];

        groups[category].push(item);

        return groups;
      }, {});
    }, [dopustenja, search]);

    const izmijenjena = useMemo(() => {
      return dopustenja.filter((item) => {
        const current = pocetnaStanja[item.DopustenjeID];

        const original =
          item.Individualno === true
            ? "dozvoljeno"
            : item.Individualno === false
              ? "zabranjeno"
              : "naslijedjeno";

        return current !== original;
      });
    }, [dopustenja, pocetnaStanja]);

    const promijeniStanje = (id, value) => {
      setPocetnaStanja((previous) => ({
        ...previous,
        [id]: value,
      }));

      setSuccess("");
    };

    const resetujStanje = (id) => {
      promijeniStanje(id, "naslijedjeno");
    };

    const sacuvaj = async () => {
      setSaving(true);
      setError("");
      setSuccess("");

      try {
        const payload = izmijenjena.map((item) => {
          const value = pocetnaStanja[item.DopustenjeID];

          return {
            DopustenjeID: item.DopustenjeID,
            Dozvoljeno: value === "naslijedjeno" ? null : value === "dozvoljeno",
          };
        });

        const response = await korisniciApi.updateDopustenja(korisnikId, payload);

        const updated = response.data.dopustenja;

        setDopustenja(updated);

        const novaStanja = {};

        updated.forEach((item) => {
          novaStanja[item.DopustenjeID] =
            item.Individualno === true
              ? "dozvoljeno"
              : item.Individualno === false
                ? "zabranjeno"
                : "naslijedjeno";
        });

        setPocetnaStanja(novaStanja);
        setSuccess("Dopuštenja su uspješno sačuvana.");

        if (onSaved) onSaved();
      } catch (err) {
        setError(err.message || "Greška prilikom čuvanja dopuštenja.");
      } finally {
        setSaving(false);
      }
    };

    const getEffectiveStatus = (item, selectedState) => {
      if (selectedState === "dozvoljeno") return true;
      if (selectedState === "zabranjeno") return false;
      return item.Naslijedjeno;
    };

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm">
        <div className="flex max-h-[92vh] w-full max-w-5xl  flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                <ShieldCheck size={23} />
              </div>

              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Individualna dopuštenja
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {korisnik
                    ? `${korisnik.KorisnickoIme} · ${korisnik.Email}`
                    : "Učitavanje korisnika..."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X size={21} />
            </button>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-1 gap-3 border-b border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800/50 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ukupno dopuštenja
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {dopustenja.length}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Naslijeđena
              </p>
              <p className="mt-1 text-xl font-bold text-blue-600">
                {dopustenja.filter((item) => item.Naslijedjeno).length}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Izmijenjena dopuštenja
              </p>
              <p className="mt-1 text-xl font-bold text-amber-600">
                {izmijenjena.length}
              </p>
            </div>
          </div>

          {/* Search */}
          <div className="border-b border-slate-200 p-5 dark:border-slate-700">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pretraži dopuštenja..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-blue-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          {/* Content */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {error && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {success && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 size={18} />
                {success}
              </div>
            )}

            {loading ? (
              <div className="py-16 text-center">
                <LoaderCircle
                  size={28}
                  className="mx-auto animate-spin text-blue-500"
                />
                <p className="mt-3 text-sm text-slate-500">
                  Učitavanje dopuštenja...
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {Object.entries(grupisanaDopustenja).map(([category, items]) => (
                  <section key={category}>
                    <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      {category}
                    </h3>

                    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
                      {items.map((item) => {
                        const selected =
                          pocetnaStanja[item.DopustenjeID] ?? "naslijedjeno";

                        const effective = getEffectiveStatus(item, selected);

                        return (
                          <div
                            key={item.DopustenjeID}
                            className="flex flex-col gap-3 border-b border-slate-100 p-4 last:border-0 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="font-medium text-slate-900 dark:text-white">
                                {item.Naziv}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {item.Kod}
                              </p>

                              {item.Opis && (
                                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                  {item.Opis}
                                </p>
                              )}

                              <span
                                className={`mt-2 inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                                  effective
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                    : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                                }`}
                              >
                                {effective
                                  ? "Efektivno dozvoljeno"
                                  : "Efektivno zabranjeno"}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={selected}
                                disabled={!canEdit}
                                onChange={(e) =>
                                  promijeniStanje(
                                    item.DopustenjeID,
                                    e.target.value,
                                  )
                                }
                                className="min-w-[165px] rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 disabled:cursor-not-allowed disabled:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:disabled:bg-slate-900"
                              >
                                {stanjeOpcije.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                              </select>

                              {canEdit && selected !== "naslijedjeno" && (
                                <button
                                  type="button"
                                  onClick={() => resetujStanje(item.DopustenjeID)}
                                  title="Vrati naslijeđeno stanje"
                                  className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-700"
                                >
                                  <RotateCcw size={17} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ))}

                {!Object.keys(grupisanaDopustenja).length && (
                  <p className="py-10 text-center text-sm text-slate-500">
                    Nema rezultata pretrage.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-700 dark:bg-slate-800/50 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Lock size={14} />
              {canEdit
                ? "Izmjene se primjenjuju na individualni pristup korisnika."
                : "Režim pregleda – nemate pravo izmjene."}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
              >
                Zatvori
              </button>

              {canEdit && (
                <button
                  type="button"
                  onClick={sacuvaj}
                  disabled={loading || saving || izmijenjena.length === 0}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Save size={17} />
                  )}
                  Sačuvaj izmjene
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  export default DopustenjaModal;
