
import { useCallback, useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Users,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  UserX,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

import useAuth from "../Context/useAuth";
import korisniciApi from "../services/korisniciApi";
import DopustenjaModal from "../Components/Korisnici/DopustenjaModal";
import UlogeTab from "../Components/Uloge/UlogeTab";

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("bs-BA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const getRoleNames = (korisnik) => {
  if (!korisnik.KorisniciUloge?.length) return [];

  return korisnik.KorisniciUloge.map((item) =>
    item.Uloge?.Naziv
  ).filter(Boolean);
};

function Korisnici() {
  const { user } = useAuth();

  const imaDopustenje = (kod) =>
    user?.dopustenja?.includes(kod) ?? false;

  const canView = imaDopustenje("korisnici.view");
  const canViewRoles = imaDopustenje("uloge.view");

  const canDeactivate = imaDopustenje("korisnici.deactivate");
  const canViewPermissions = imaDopustenje(
    "korisnici.permissions.view"
  );
  const canUpdatePermissions = imaDopustenje(
    "korisnici.permissions.update"
  );

  const [activeTab, setActiveTab] = useState(
    canView ? "korisnici" : "uloge"
  );
  const visibleActiveTab = !canView
    ? "uloge"
    : !canViewRoles
      ? "korisnici"
      : activeTab;

  const [selectedKorisnik, setSelectedKorisnik] = useState(null);
  const [korisnici, setKorisnici] = useState([]);

  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [aktivni, setAktivni] = useState(true);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(canView);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const hasActions = canDeactivate || canViewPermissions;

  const fetchKorisnici = useCallback(async () => {
    return korisniciApi.getAll({
      page,
      limit: 10,
      search,
      aktivni,
    });
  }, [page, search, aktivni]);

  const loadKorisnici = useCallback(async () => {
    if (!canView) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetchKorisnici();

      setKorisnici(response.data ?? []);
      setPagination(
        response.pagination ?? {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err.message || "Greška prilikom učitavanja korisnika."
      );
      setKorisnici([]);
    } finally {
      setLoading(false);
    }
  }, [canView, fetchKorisnici]);

  useEffect(() => {
    if (!canView) return;

    let cancelled = false;

    const fetchInitialData = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetchKorisnici();

        if (!cancelled) {
          setKorisnici(response.data ?? []);
          setPagination(
            response.pagination ?? {
              total: 0,
              page: 1,
              limit: 10,
              totalPages: 1,
            }
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Greška prilikom učitavanja korisnika."
          );
          setKorisnici([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchInitialData();

    return () => {
      cancelled = true;
    };
  }, [canView, fetchKorisnici]);

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilter = (value) => {
    setAktivni(value);
    setPage(1);
  };

  const canUpdateRoles = imaDopustenje("uloge.update_permissions");

  const handleDeactivate = async (korisnik) => {
    const confirmed = window.confirm(
      `Da li ste sigurni da želite deaktivirati korisnika "${korisnik.KorisnickoIme}"?`
    );

    if (!confirmed) return;

    setActionLoading(korisnik.KorisnikID);
    setError("");

    try {
      await korisniciApi.deactivate(korisnik.KorisnikID);
      await loadKorisnici();
    } catch (err) {
      setError(
        err.message || "Greška prilikom deaktivacije korisnika."
      );
    } finally {
      setActionLoading(null);
    }
  };

  // Pristup cijeloj stranici.
  if (!canView && !canViewRoles) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <ShieldCheck size={22} />
          <div>
            <h2 className="font-semibold">Pristup odbijen</h2>
            <p className="mt-1 text-sm">
              Nemate dopuštenje za pregled korisnika ili uloga.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 p-4 md:p-6">

        {/* Navigacija tabovima */}
        <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700">
          {canView && (
            <button
              type="button"
              onClick={() => setActiveTab("korisnici")}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                visibleActiveTab === "korisnici"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2">
                <Users size={17} />
                Korisnici
              </span>
            </button>
          )}

          {canViewRoles && (
            <button
              type="button"
              onClick={() => setActiveTab("uloge")}
              className={`border-b-2 px-4 py-3 text-sm font-semibold transition ${
                visibleActiveTab === "uloge"
                  ? "border-blue-600 text-blue-600 dark:text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              <span className="flex items-center gap-2">
                <ShieldCheck size={17} />
                Uloge
              </span>
            </button>
          )}
        </div>

       {visibleActiveTab === "uloge" && canViewRoles && (
    <UlogeTab
        canEdit={canUpdateRoles}
        canManageUsers={imaDopustenje("uloge.update")}
    />
)}

        {/* TAB: KORISNICI */}
        {visibleActiveTab === "korisnici" && canView && (
          <div className="space-y-6">

            {/* Naslov */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                    <Users size={24} />
                  </div>

                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                      Korisnici
                    </h1>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Upravljanje korisničkim računima i pristupom sistemu.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={loadKorisnici}
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />
                Osvježi
              </button>
            </div>

            {/* Statistika */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Ukupno korisnika
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                      {pagination.total}
                    </p>
                  </div>
                  <Users className="text-blue-500" size={26} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Prikazani korisnici
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                      {korisnici.length}
                    </p>
                  </div>
                  <ShieldCheck className="text-emerald-500" size={26} />
                </div>
              </div>
            </div>

            {/* Pretraga i filteri */}
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800 md:flex-row md:items-center md:justify-between">
              <div className="relative w-full md:max-w-md">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Pretraži korisničko ime ili e-mail..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-white dark:focus:ring-blue-900/40"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleFilter(true)}
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                    aktivni
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  Aktivni
                </button>

                <button
                  type="button"
                  onClick={() => handleFilter(false)}
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                    !aktivni
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300"
                  }`}
                >
                  Neaktivni
                </button>
              </div>
            </div>

            {/* Greška */}
            {error && (
              <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                <AlertCircle size={19} />
                {error}
              </div>
            )}

            {/* Tabela */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Korisnik</th>
                      <th className="px-5 py-4 font-semibold">E-mail</th>
                      <th className="px-5 py-4 font-semibold">Uloge</th>
                      <th className="px-5 py-4 font-semibold">Datum kreiranja</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      {hasActions && (
                        <th className="px-5 py-4 text-right font-semibold">
                          Akcije
                        </th>
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {loading ? (
                      <tr>
                        <td
                          colSpan={hasActions ? 6 : 5}
                          className="px-5 py-12 text-center"
                        >
                          <LoaderCircle
                            size={26}
                            className="mx-auto animate-spin text-blue-500"
                          />
                          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                            Učitavanje korisnika...
                          </p>
                        </td>
                      </tr>
                    ) : korisnici.length === 0 ? (
                      <tr>
                        <td
                          colSpan={hasActions ? 6 : 5}
                          className="px-5 py-12 text-center"
                        >
                          <Users
                            size={30}
                            className="mx-auto text-slate-300 dark:text-slate-600"
                          />
                          <p className="mt-3 font-medium text-slate-700 dark:text-slate-300">
                            Nema korisnika za prikaz
                          </p>
                          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Pokušajte promijeniti kriterije pretrage.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      korisnici.map((korisnik) => {
                        const roles = getRoleNames(korisnik);
                        const isCurrentUser =
                          korisnik.KorisnikID === user?.korisnikId;

                        return (
                          <tr
                            key={korisnik.KorisnikID}
                            className="transition hover:bg-slate-50 dark:hover:bg-slate-700/30"
                          >
                            <td className="px-5 py-4">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {korisnik.Zaposlenici
                                  ? `${korisnik.Zaposlenici.Ime ?? ""} ${korisnik.Zaposlenici.Prezime ?? ""}`.trim()
                                  : korisnik.KorisnickoIme}
                              </div>
                              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                @{korisnik.KorisnickoIme}
                              </div>
                            </td>

                            <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                              {korisnik.Email}
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex flex-wrap gap-1.5">
                                {roles.length > 0 ? (
                                  roles.map((role) => (
                                    <span
                                      key={role}
                                      className="rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                    >
                                      {role}
                                    </span>
                                  ))
                                ) : (
                                  <span className="text-xs text-slate-400">
                                    Bez uloge
                                  </span>
                                )}
                              </div>
                            </td>

                            <td className="px-5 py-4 text-slate-600 dark:text-slate-300">
                              {formatDate(korisnik.DatumKreiranja)}
                            </td>

                            <td className="px-5 py-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                                  korisnik.Aktivan
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                    : "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                                }`}
                              >
                                {korisnik.Aktivan ? "Aktivan" : "Neaktivan"}
                              </span>
                            </td>

                            {hasActions && (
                              <td className="px-5 py-4">
                                <div className="flex items-center justify-end gap-2">
                                  {canViewPermissions && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setSelectedKorisnik(korisnik)
                                      }
                                      title="Upravljanje dopuštenjima"
                                      className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600 dark:text-slate-400 dark:hover:bg-blue-950/30 dark:hover:text-blue-400"
                                    >
                                      <ShieldCheck size={18} />
                                    </button>
                                  )}

                                  {canDeactivate &&
                                    korisnik.Aktivan &&
                                    !isCurrentUser && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          handleDeactivate(korisnik)
                                        }
                                        disabled={
                                          actionLoading === korisnik.KorisnikID
                                        }
                                        title="Deaktiviraj korisnika"
                                        className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                                      >
                                        {actionLoading ===
                                        korisnik.KorisnikID ? (
                                          <LoaderCircle
                                            size={18}
                                            className="animate-spin"
                                          />
                                        ) : (
                                          <UserX size={18} />
                                        )}
                                      </button>
                                    )}
                                </div>
                              </td>
                            )}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginacija */}
              <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Ukupno:{" "}
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {pagination.total}
                  </span>{" "}
                  korisnika
                </p>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    Stranica {pagination.page} od{" "}
                    {Math.max(1, pagination.totalPages)}
                  </span>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setPage((current) => Math.max(1, current - 1))
                      }
                      disabled={page <= 1 || loading}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPage((current) =>
                          Math.min(
                            pagination.totalPages,
                            current + 1
                          )
                        )
                      }
                      disabled={
                        page >= pagination.totalPages || loading
                      }
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal individualnih dopuštenja */}
      {selectedKorisnik && (
        <DopustenjaModal
          korisnikId={selectedKorisnik.KorisnikID}
          onClose={() => setSelectedKorisnik(null)}
          onSaved={loadKorisnici}
          canEdit={canUpdatePermissions}
        />
      )}
    </>
  );
}

export default Korisnici;
