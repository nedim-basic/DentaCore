import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  Search,
  RefreshCw,
  Clock,
  User,
  AlertCircle,
  XCircle,
  CalendarCheck,
  ArrowUp,
  ArrowUpDown,
  Plus,
  ArrowDown,
} from "lucide-react";

import useAuth from "../Context/useAuth";
import TerminModal from "../Components/Termini/TerminModal.jsx";

import terminiApi from "../services/terminiApi.js";

const statusi = [
  "Svi statusi",
  "Zakazan",
  "Potvrđen",
  "Završen",
  "Otkazan",
  "Nije došao",
];

const statusStyle = {
  Zakazan: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  Potvrđen: "bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
  Završen:
    "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  Otkazan: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  "Nije došao":
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
};

const formatDate = (date) => {
  const d = new Date(date);

  const dan = String(d.getDate()).padStart(2, "0");
  const mjesec = String(d.getMonth() + 1).padStart(2, "0");
  const godina = d.getFullYear();

  return `${dan}/${mjesec}/${godina}`;
};
const formatTime = (date) =>
  new Date(date).toLocaleTimeString("bs-BA", {
    hour: "2-digit",
    minute: "2-digit",
  });

const formatDateInput = (value) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

export default function Termini() {
  const { user } = useAuth();
  const permissions = user?.dopustenja || [];
  const canCreate = permissions.includes("termini.create");
  const canCancel = permissions.includes("termini.cancel");
  const [termini, setTermini] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [datum, setDatum] = useState("");
  const [status, setStatus] = useState("Svi statusi");
  const [showModal, setShowModal] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });
  const [sortConfig, setSortConfig] = useState({
    key: "datum",
    direction: "desc",
  });
  const fetchTermini = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page,
        limit: 10,
        ...(search ? { search } : {}),
        ...(datum
          ? {
              datum: datum.split("/").reverse().join("-"),
            }
          : {}),
        ...(status && status !== "Svi statusi" ? { status } : {}),
        sortBy: sortConfig.key || "datum",
        sortOrder: sortConfig.direction,
      };

      const response = await terminiApi.getAll(params);

      setTermini(response.data || []);
      setPagination(
        response.pagination || {
          total: 0,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(err.message || "Greška pri učitavanju termina.");
    } finally {
      setLoading(false);
    }
  }, [page, search, datum, status, sortConfig.key, sortConfig.direction]);

  useEffect(() => {
    const timeout = setTimeout(fetchTermini, 350);
    return () => clearTimeout(timeout);
  }, [fetchTermini]);

  const handleCancel = async (id) => {
    const confirmed = window.confirm(
      "Da li sigurno želiš otkazati ovaj termin?",
    );

    if (!confirmed) return;

    try {
      await terminiApi.cancel(id);
      await fetchTermini();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleFilterChange = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const handleSort = (key) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
    }));
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return <ArrowUpDown size={14} className="text-slate-400" />;
    }

    return sortConfig.direction === "asc" ? (
      <ArrowUp size={14} className="text-teal-600" />
    ) : (
      <ArrowDown size={14} className="text-teal-600" />
    );
  };

  const stats = [
    {
      label: "Ukupno termina",
      value: pagination.total,
      icon: CalendarDays,
      color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30",
    },
    {
      label: "Prikazano",
      value: termini.length,
      icon: CalendarCheck,
      color: "text-teal-600 bg-teal-100 dark:bg-teal-900/30",
    },
  ];

  return (
    <div className="space-y-6 p-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800 dark:text-white">
            Termini
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Upravljanje terminima i rasporedom pacijenata.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          {canCreate && (
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-700"
            >
              <Plus size={17} />
              Novi termin
            </button>
          )}

          <button
            onClick={fetchTermini}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RefreshCw size={17} />
            Osvježi
          </button>
        </div>
      </div>

      {/* Statistika */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800"
            >
              <div className={`rounded-xl p-3 ${stat.color}`}>
                <Icon size={22} />
              </div>

              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {stat.label}
                </p>
                <p className="text-2xl font-bold text-slate-800 dark:text-white">
                  {stat.value}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filteri */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-800">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Pretraži pacijenta..."
              value={search}
              onChange={(e) => handleFilterChange(setSearch, e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="relative">
            <CalendarDays
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="dd/mm/yyyy"
              value={datum}
              maxLength={10}
              onChange={(e) => {
                const formatted = formatDateInput(e.target.value);
                handleFilterChange(setDatum, formatted);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <select
            value={status}
            onChange={(e) => handleFilterChange(setStatus, e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-teal-500 dark:border-slate-600 dark:bg-slate-900 dark:text-white"
          >
            {statusi.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-700">
          <div>
            <h2 className="font-semibold text-slate-800 dark:text-white">
              Raspored termina
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Pregled zakazanih i prethodnih termina
            </p>
          </div>
        </div>

        {error && (
          <div className="m-5 flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 dark:bg-slate-900/50 dark:text-slate-400">
              <tr>
                <th
                  onClick={() => handleSort("pacijent")}
                  className="cursor-pointer select-none px-6 py-4 text-left hover:text-teal-600"
                >
                  <div className="flex items-center gap-2">
                    Pacijent
                    {getSortIcon("pacijent")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("zaposlenik")}
                  className="cursor-pointer select-none px-6 py-4 text-left hover:text-teal-600"
                >
                  <div className="flex items-center gap-2">
                    Zaposlenik
                    {getSortIcon("zaposlenik")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("usluga")}
                  className="cursor-pointer select-none px-6 py-4 text-left hover:text-teal-600"
                >
                  <div className="flex items-center gap-2">
                    Usluga
                    {getSortIcon("usluga")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("datum")}
                  className="cursor-pointer select-none px-6 py-4 text-left hover:text-teal-600"
                >
                  <div className="flex items-center gap-2">
                    Datum i vrijeme
                    {getSortIcon("datum")}
                  </div>
                </th>
                <th
                  onClick={() => handleSort("status")}
                  className="cursor-pointer select-none px-6 py-4 text-left hover:text-teal-600"
                >
                  <div className="flex items-center gap-2">
                    Status
                    {getSortIcon("status")}
                  </div>
                </th>
                <th className="px-5 py-4 text-right">Akcije</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
              {loading ? (
                <tr>
                  <td
                    colSpan="6"
                    className="px-5 py-12 text-center text-slate-500"
                  >
                    Učitavanje termina...
                  </td>
                </tr>
              ) : termini.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center">
                    <CalendarDays
                      className="mx-auto mb-3 text-slate-300"
                      size={32}
                    />
                    <p className="font-medium text-slate-600 dark:text-slate-300">
                      Nema pronađenih termina
                    </p>
                    <p className="mt-1 text-sm text-slate-400">
                      Pokušaj promijeniti filtere.
                    </p>
                  </td>
                </tr>
              ) : (
                termini.map((termin) => (
                  <tr
                    key={termin.TerminID}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-700/30"
                  >
                    <td className="whitespace-nowrap px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-full bg-teal-100 p-2 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                          <User size={17} />
                        </div>
                        <div>
                          <p className="font-medium text-slate-800 dark:text-white">
                            {termin.Pacijenti?.Ime} {termin.Pacijenti?.Prezime}
                          </p>
                          <p className="text-xs text-slate-400">
                            ID: {termin.PacijentID}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                      {termin.Zaposlenici?.Ime} {termin.Zaposlenici?.Prezime}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-slate-600 dark:text-slate-300">
                      {termin.Usluge?.Naziv || `Usluga #${termin.UslugaID}`}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <p className="font-medium text-slate-700 dark:text-slate-200">
                        {formatDate(termin.Pocetak)}
                      </p>
                      <p className="flex items-center gap-1 text-xs text-slate-400">
                        <Clock size={13} />
                        {formatTime(termin.Pocetak)} – {formatTime(termin.Kraj)}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${statusStyle[termin.Status] || "bg-slate-100 text-slate-600"}`}
                      >
                        {termin.Status}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      {canCancel &&
                        termin.Status !== "Otkazan" &&
                        termin.Status !== "Završen" && (
                          <button
                            onClick={() => handleCancel(termin.TerminID)}
                            title="Otkaži termin"
                            className="rounded-lg p-2 text-red-500 transition hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            <XCircle size={18} />
                          </button>
                        )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginacija */}
        <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4 dark:border-slate-700">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Ukupno: {pagination.total} termina
          </p>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
            >
              Prethodna
            </button>

            <span className="text-sm text-slate-500 dark:text-slate-400">
              {page} / {Math.max(1, pagination.totalPages)}
            </span>

            <button
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-300"
            >
              Sljedeća
            </button>
          </div>
        </div>
      </div>
      {showModal && (
        <TerminModal
          onClose={() => setShowModal(false)}
          onSuccess={fetchTermini}
        />
      )}
    </div>
  );
}
