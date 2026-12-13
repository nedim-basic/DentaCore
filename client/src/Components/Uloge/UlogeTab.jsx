
import { useCallback, useEffect, useMemo, useState } from "react";
import {
    ShieldCheck,
    Users,
    Settings,
    RefreshCw,
    Save,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    Search,
    X,
} from "lucide-react";

import korisniciApi from "../../services/korisniciApi";

function UlogeTab({ canEdit = false, canManageUsers = false }) {
    const [uloge, setUloge] = useState([]);
    const [selectedUloga, setSelectedUloga] = useState(null);
    const [dopustenja, setDopustenja] = useState([]);

    const [loading, setLoading] = useState(true);
    const [loadingPermissions, setLoadingPermissions] = useState(false);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Modal za dodjelu korisnika ulogama
    const [usersModalUloga, setUsersModalUloga] = useState(null);
    const [korisniciUloge, setKorisniciUloge] = useState([]);
    const [odabraniKorisnici, setOdabraniKorisnici] = useState([]);
    const [searchKorisnici, setSearchKorisnici] = useState("");

    const [loadingKorisnici, setLoadingKorisnici] = useState(false);
    const [savingKorisnici, setSavingKorisnici] = useState(false);

    const isAdministrator = selectedUloga?.Naziv === "Administrator";

    // Učitavanje uloga
    const loadUloge = useCallback(async () => {
        try {
            const response = await korisniciApi.getAllUloge();
            setUloge(response.data ?? []);
            setError("");
        } catch (err) {
            setError(err.message || "Greška prilikom učitavanja uloga.");
        } finally {
            setLoading(false);
        }
    }, []);

    const refreshUloge = () => {
        setLoading(true);
        setError("");
        loadUloge();
    };

    useEffect(() => {
        let cancelled = false;

        const fetchUloge = async () => {
            try {
                const response = await korisniciApi.getAllUloge();
                if (!cancelled) {
                    setUloge(response.data ?? []);
                    setError("");
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message || "Greška prilikom učitavanja uloga.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void fetchUloge();
        return () => {
            cancelled = true;
        };
    }, []);

    // Učitavanje dopuštenja odabrane uloge
    const loadDopustenja = async (uloga) => {
        setSelectedUloga(uloga);
        setDopustenja([]);
        setError("");
        setSuccess("");
        setLoadingPermissions(true);

        try {
            const response = await korisniciApi.getDopustenjaUloge(
                uloga.UlogaID
            );

            setDopustenja(response.data?.dopustenja ?? []);
        } catch (err) {
            setError(err.message || "Greška prilikom učitavanja dopuštenja.");
        } finally {
            setLoadingPermissions(false);
        }
    };

    // Grupisanje dopuštenja po modulima
    const grupeDopustenja = useMemo(() => {
        const grupe = {};

        for (const item of dopustenja) {
            const separator = item.Kod.lastIndexOf(".");
            const modul =
                separator === -1 ? "Ostalo" : item.Kod.slice(0, separator);

            if (!grupe[modul]) {
                grupe[modul] = [];
            }

            grupe[modul].push(item);
        }

        return Object.entries(grupe).sort(([a], [b]) =>
            a.localeCompare(b, "bs")
        );
    }, [dopustenja]);

    // Izmjena pojedinačnog dopuštenja
    const promijeniDopustenje = (dopustenje) => {
        if (!canEdit || isAdministrator) return;

        setDopustenja((current) => {
            const updated = current.map((item) => ({ ...item }));

            const target = updated.find(
                (item) => item.DopustenjeID === dopustenje.DopustenjeID
            );

            if (!target) return current;

            const dozvoljeno = !target.Dodijeljeno;

            target.Dodijeljeno = dozvoljeno;
            target.Stanje = dozvoljeno ? "dodijeljeno" : "nedodijeljeno";

            const separator = target.Kod.lastIndexOf(".");

            if (separator === -1) return updated;

            const modul = target.Kod.slice(0, separator);
            const akcija = target.Kod.slice(separator + 1);

            // Svaka akcija automatski zahtijeva pregled modula.
            if (dozvoljeno && akcija !== "view") {
                const view = updated.find(
                    (item) => item.Kod === `${modul}.view`
                );

                if (view) {
                    view.Dodijeljeno = true;
                    view.Stanje = "dodijeljeno";
                }
            }

            // Pregled se ne može isključiti dok postoji aktivna akcija.
            if (!dozvoljeno && akcija === "view") {
                const imaAktivnihAkcija = updated.some((item) => {
                    if (!item.Kod.startsWith(`${modul}.`)) return false;
                    if (item.Kod === `${modul}.view`) return false;

                    return item.Dodijeljeno;
                });

                if (imaAktivnihAkcija) {
                    target.Dodijeljeno = true;
                    target.Stanje = "dodijeljeno";
                }
            }

            return updated;
        });
    };

    // Spremanje dopuštenja uloge
    const sacuvajDopustenja = async () => {
        if (!selectedUloga || !canEdit || isAdministrator) return;

        setSaving(true);
        setError("");
        setSuccess("");

        try {
            const dodijeljena = dopustenja
                .filter((item) => item.Dodijeljeno)
                .map((item) => item.DopustenjeID);

            await korisniciApi.updateDopustenjaUloge(
                selectedUloga.UlogaID,
                dodijeljena
            );

            const response = await korisniciApi.getDopustenjaUloge(
                selectedUloga.UlogaID
            );

            setDopustenja(response.data?.dopustenja ?? []);
            setSuccess("Dopuštenja uloge su uspješno sačuvana.");

            await loadUloge();
        } catch (err) {
            setError(err.message || "Greška prilikom spremanja dopuštenja.");
        } finally {
            setSaving(false);
        }
    };

    // Otvaranje modala za upravljanje korisnicima
    const otvoriKorisnikeModal = async (uloga) => {
        setUsersModalUloga(uloga);
        setKorisniciUloge([]);
        setOdabraniKorisnici([]);
        setSearchKorisnici("");
        setLoadingKorisnici(true);
        setError("");
        setSuccess("");

        try {
            const response = await korisniciApi.getKorisniciUloge(
                uloga.UlogaID
            );

            const korisnici = response.data?.korisnici ?? [];

            setKorisniciUloge(korisnici);

            setOdabraniKorisnici(
                korisnici
                    .filter((korisnik) => korisnik.Dodijeljeno)
                    .map((korisnik) => korisnik.KorisnikID)
            );
        } catch (err) {
            setError(err.message || "Greška prilikom učitavanja korisnika.");
        } finally {
            setLoadingKorisnici(false);
        }
    };

    // Zatvaranje modala
    const zatvoriKorisnikeModal = () => {
        if (savingKorisnici) return;

        setUsersModalUloga(null);
        setKorisniciUloge([]);
        setOdabraniKorisnici([]);
        setSearchKorisnici("");
    };

    // Dodjela ili uklanjanje uloge korisniku
    const promijeniDodjeluUloge = (korisnikID) => {
        setOdabraniKorisnici((current) => {
            if (current.includes(korisnikID)) {
                return current.filter((id) => id !== korisnikID);
            }

            return [...current, korisnikID];
        });
    };

    // Spremanje dodjele korisnika ulozi
    const sacuvajKorisnikeUloge = async () => {
        if (!usersModalUloga || !canManageUsers) return;

        setSavingKorisnici(true);
        setError("");
        setSuccess("");

        try {
            await korisniciApi.updateKorisniciUloge(
                usersModalUloga.UlogaID,
                odabraniKorisnici
            );

            await loadUloge();

            const response = await korisniciApi.getKorisniciUloge(
                usersModalUloga.UlogaID
            );

            const korisnici = response.data?.korisnici ?? [];

            setKorisniciUloge(korisnici);

            setOdabraniKorisnici(
                korisnici
                    .filter((korisnik) => korisnik.Dodijeljeno)
                    .map((korisnik) => korisnik.KorisnikID)
            );

            setSuccess(
                "Dodjela korisnika ulozi je uspješno sačuvana."
            );
        } catch (err) {
            setError(
                err.message || "Greška prilikom spremanja dodjele uloga."
            );
        } finally {
            setSavingKorisnici(false);
            zatvoriKorisnikeModal();
        }
    };

    // Pretraga korisnika
    const filtriraniKorisnici = useMemo(() => {
        const search = searchKorisnici.trim().toLowerCase();

        if (!search) return korisniciUloge;

        return korisniciUloge.filter((korisnik) => {
            const ime = korisnik.Zaposlenici?.Ime ?? "";
            const prezime = korisnik.Zaposlenici?.Prezime ?? "";

            const vrijednost = [
                korisnik.KorisnickoIme,
                korisnik.Email,
                ime,
                prezime,
                `${ime} ${prezime}`,
            ]
                .join(" ")
                .toLowerCase();

            return vrijednost.includes(search);
        });
    }, [korisniciUloge, searchKorisnici]);

    return (
        <div className="space-y-6">
            {/* Zaglavlje */}
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                    <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                        Upravljanje ulogama
                    </h2>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Pregled uloga i upravljanje njihovim dopuštenjima.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={refreshUloge}
                    disabled={loading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                    <RefreshCw
                        size={16}
                        className={loading ? "animate-spin" : ""}
                    />
                    Osvježi
                </button>
            </div>

            {/* Poruke */}
            {error && (
                <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                    <AlertCircle size={19} />
                    {error}
                </div>
            )}

            {success && (
                <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">
                    <CheckCircle2 size={19} />
                    {success}
                </div>
            )}

            {/* Kartice uloga */}
            {loading ? (
                <div className="py-12 text-center">
                    <LoaderCircle
                        className="mx-auto animate-spin text-blue-500"
                        size={28}
                    />
                    <p className="mt-3 text-sm text-slate-500">
                        Učitavanje uloga...
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {uloge.map((uloga) => (
                        <div
                            key={uloga.UlogaID}
                            className={`rounded-xl border p-5 transition ${
                                selectedUloga?.UlogaID === uloga.UlogaID
                                    ? "border-blue-500 bg-blue-50/70 ring-2 ring-blue-100 dark:border-blue-500 dark:bg-blue-950/20 dark:ring-blue-900/40"
                                    : "border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => loadDopustenja(uloga)}
                                className="w-full text-left"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="rounded-lg bg-blue-100 p-2.5 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                                        <ShieldCheck size={21} />
                                    </div>

                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                                        {uloga._count?.UlogeDopustenja ?? 0} dopuštenja
                                    </span>
                                </div>

                                <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">
                                    {uloga.Naziv}
                                </h3>

                                <p className="mt-1 min-h-10 text-sm text-slate-500 dark:text-slate-400">
                                    {uloga.Opis || "Bez opisa."}
                                </p>

                                <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                    <Users size={15} />
                                    {uloga._count?.KorisniciUloge ?? 0} korisnika
                                </div>
                            </button>

                            {canManageUsers && (
                                <button
                                    type="button"
                                    onClick={() => otvoriKorisnikeModal(uloga)}
                                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm font-medium text-blue-700 transition hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300 dark:hover:bg-blue-900/40"
                                >
                                    <Users size={16} />
                                    Upravljaj korisnicima
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}

            {/* Dopuštenja odabrane uloge */}
            {selectedUloga && (
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-700 sm:flex-row sm:items-center">
                        <div>
                            <div className="flex items-center gap-2">
                                <Settings size={19} className="text-blue-500" />

                                <h3 className="font-semibold text-slate-900 dark:text-white">
                                    Dopuštenja: {selectedUloga.Naziv}
                                </h3>
                            </div>

                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                {isAdministrator
                                    ? "Administrator automatski ima sva postojeća i buduća dopuštenja."
                                    : canEdit
                                        ? "Označite dopuštenja koja želite dodijeliti ovoj ulozi."
                                        : "Pregled dopuštenja ove uloge. Nemate pravo izmjene."}
                            </p>
                        </div>

                        {canEdit && !isAdministrator && (
                            <button
                                type="button"
                                onClick={sacuvajDopustenja}
                                disabled={saving || loadingPermissions}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving ? (
                                    <LoaderCircle
                                        size={16}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Save size={16} />
                                )}
                                Sačuvaj izmjene
                            </button>
                        )}
                    </div>

                    {loadingPermissions ? (
                        <div className="py-12 text-center">
                            <LoaderCircle
                                className="mx-auto animate-spin text-blue-500"
                                size={28}
                            />
                            <p className="mt-3 text-sm text-slate-500">
                                Učitavanje dopuštenja...
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-5 p-5">
                            {grupeDopustenja.map(([modul, stavke]) => (
                                <div
                                    key={modul}
                                    className="overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700"
                                >
                                    <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-700 dark:bg-slate-900/50">
                                        <h4 className="font-semibold capitalize text-slate-800 dark:text-slate-200">
                                            {modul.replaceAll("_", " ")}
                                        </h4>
                                    </div>

                                    <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                                        {stavke.map((item) => (
                                            <label
                                                key={item.DopustenjeID}
                                                className={`flex items-start gap-3 rounded-lg border border-slate-100 p-3 dark:border-slate-700 ${
                                                    !canEdit || isAdministrator
                                                        ? "cursor-not-allowed opacity-80"
                                                        : "cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/40"
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={Boolean(item.Dodijeljeno)}
                                                    disabled={
                                                        !canEdit ||
                                                        isAdministrator ||
                                                        saving
                                                    }
                                                    onChange={() =>
                                                        promijeniDopustenje(item)
                                                    }
                                                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />

                                                <span className="min-w-0">
                                                    <span className="block text-sm font-medium text-slate-800 dark:text-slate-200">
                                                        {item.Naziv}
                                                    </span>

                                                    <span className="mt-1 block break-all text-xs text-slate-500 dark:text-slate-400">
                                                        {item.Kod}
                                                    </span>
                                                </span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            ))}

                            {!dopustenja.length && (
                                <p className="py-6 text-center text-sm text-slate-500">
                                    Nema dostupnih dopuštenja.
                                </p>
                            )}
                        </div>
                    )}
                </section>
            )}

            {/* Modal za dodjelu korisnika */}
            {usersModalUloga && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl dark:bg-slate-800">

                        {/* Zaglavlje */}
                        <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-700">
                            <div>
                                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                                    Korisnici: {usersModalUloga.Naziv}
                                </h3>

                                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                    Odaberite korisnike kojima želite dodijeliti ovu ulogu.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={zatvoriKorisnikeModal}
                                disabled={savingKorisnici}
                                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50 dark:hover:bg-slate-700 dark:hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Statistika */}
                        <div className="grid grid-cols-2 gap-3 border-b border-slate-200 p-5 dark:border-slate-700">
                            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/50">
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Ukupno korisnika
                                </p>

                                <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
                                    {korisniciUloge.length}
                                </p>
                            </div>

                            <div className="rounded-lg bg-blue-50 p-3 dark:bg-blue-950/30">
                                <p className="text-xs text-blue-600 dark:text-blue-300">
                                    Dodijeljena uloga
                                </p>

                                <p className="mt-1 text-xl font-semibold text-blue-700 dark:text-blue-300">
                                    {odabraniKorisnici.length}
                                </p>
                            </div>
                        </div>

                        {/* Pretraga */}
                        <div className="border-b border-slate-200 p-5 dark:border-slate-700">
                            <div className="relative">
                                <Search
                                    size={18}
                                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                                />

                                <input
                                    type="text"
                                    value={searchKorisnici}
                                    onChange={(e) =>
                                        setSearchKorisnici(e.target.value)
                                    }
                                    placeholder="Pretraži korisnike..."
                                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:focus:ring-blue-900/40"
                                />
                            </div>
                        </div>

                        {/* Lista korisnika */}
                        <div className="min-h-0 flex-1 overflow-y-auto p-5">
                            {loadingKorisnici ? (
                                <div className="py-12 text-center">
                                    <LoaderCircle
                                        size={28}
                                        className="mx-auto animate-spin text-blue-500"
                                    />

                                    <p className="mt-3 text-sm text-slate-500">
                                        Učitavanje korisnika...
                                    </p>
                                </div>
                            ) : filtriraniKorisnici.length === 0 ? (
                                <div className="py-12 text-center">
                                    <Users
                                        size={30}
                                        className="mx-auto text-slate-400"
                                    />

                                    <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                                        Nema pronađenih korisnika.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {filtriraniKorisnici.map((korisnik) => {
                                        const dodijeljen =
                                            odabraniKorisnici.includes(
                                                korisnik.KorisnikID
                                            );

                                        const ime =
                                            korisnik.Zaposlenici?.Ime ?? "";

                                        const prezime =
                                            korisnik.Zaposlenici?.Prezime ?? "";

                                        return (
                                            <label
                                                key={korisnik.KorisnikID}
                                                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                                                    dodijeljen
                                                        ? "border-blue-300 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/20"
                                                        : "border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-700/40"
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={dodijeljen}
                                                    disabled={savingKorisnici}
                                                    onChange={() =>
                                                        promijeniDodjeluUloge(
                                                            korisnik.KorisnikID
                                                        )
                                                    }
                                                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                                />

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                                                            {ime || prezime
                                                                ? `${ime} ${prezime}`.trim()
                                                                : korisnik.KorisnickoIme}
                                                        </span>

                                                        {dodijeljen && (
                                                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                                                Dodijeljeno
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                                        @{korisnik.KorisnickoIme}
                                                    </p>

                                                    <p className="mt-0.5 text-xs text-slate-400">
                                                        {korisnik.Email}
                                                    </p>

                                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                                        {(korisnik.KorisniciUloge ?? []).map(
                                                            (stavka) => {
                                                                const naziv =
                                                                    stavka.Uloge?.Naziv ??
                                                                    stavka.Naziv;

                                                                if (!naziv) return null;

                                                                return (
                                                                    <span
                                                                        key={
                                                                            stavka.UlogaID ??
                                                                            naziv
                                                                        }
                                                                        className={`rounded-md px-2 py-1 text-xs ${
                                                                            naziv === usersModalUloga.Naziv
                                                                                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300"
                                                                                : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                                                                        }`}
                                                                    >
                                                                        {naziv}
                                                                    </span>
                                                                );
                                                            }
                                                        )}
                                                    </div>
                                                </div>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Dugmad */}
                        <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-200 p-5 dark:border-slate-700 sm:flex-row sm:items-center">
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Označeno: {odabraniKorisnici.length} korisnika
                            </p>

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={zatvoriKorisnikeModal}
                                    disabled={savingKorisnici}
                                    className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                    Odustani
                                </button>

                                <button
                                    type="button"
                                    onClick={sacuvajKorisnikeUloge}
                                    disabled={
                                        savingKorisnici || loadingKorisnici
                                    }
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {savingKorisnici ? (
                                        <LoaderCircle
                                            size={16}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <Save size={16} />
                                    )}

                                    Sačuvaj izmjene
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default UlogeTab;
