import { useState, useEffect, useCallback } from "react";
import {
  Wallet,
  Plus,
  Search,
  Eye,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  FileText,
  CalendarDays,
  X,
} from "lucide-react";

import useAuth from "../Context/useAuth";
import finansijeApi from "../services/finansijeApi";
import PacijentiPagination from "../Components/Pacijenti/PacijentiPagination";
import RacunModal from "../Components/Finansije/RacunModal";
import RacunDetaljiModal from "../Components/Finansije/RacunDetaljiModal";
import {
  formatDate,
  formatDateInput,
  isValidDate,
  toBackendDate,
} from "../Utils/dateUtils";

const STATUS_BADGE = {
  Neplacen:
    "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800",
  "Djelimicno placen":
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  Plaćen:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  Ponisten:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const formatMoney = (value) => `${Number(value || 0).toFixed(2)} KM`;

const Finansije = () => {
  const { user } = useAuth();
  const dopustenja = user?.dopustenja || [];

  const canCreate = dopustenja.includes("finansije.create");
  const canUpdate = dopustenja.includes("finansije.update");
  const canCancel = dopustenja.includes("finansije.cancel");

  const [racuni, setRacuni] = useState([]);
  const [summary, setSummary] = useState({
    ukupnoFakturisano: 0,
    ukupnoNaplaceno: 0,
    potrazivanja: 0,
    brojRacuna: 0,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [lookups, setLookups] = useState({ pacijenti: [], usluge: [] });

  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedRacun, setSelectedRacun] = useState(null);

  const fromInvalid =
    fromDate.length > 0 &&
    (fromDate.length < 10 || !isValidDate(fromDate));
  const toInvalid =
    toDate.length > 0 && (toDate.length < 10 || !isValidDate(toDate));
  const rangeInvalid =
    isValidDate(fromDate) &&
    isValidDate(toDate) &&
    toBackendDate(fromDate) > toBackendDate(toDate);

  const dateFilterError =
    fromDate.length === 10 && !isValidDate(fromDate)
      ? "Početni datum nije ispravan kalendarski datum (dd/mm/yyyy)."
      : toDate.length === 10 && !isValidDate(toDate)
        ? "Završni datum nije ispravan kalendarski datum (dd/mm/yyyy)."
        : rangeInvalid
          ? "Početni datum ne može biti poslije završnog datuma."
          : "";

  const loadData = useCallback(async () => {
    if (fromInvalid || toInvalid || rangeInvalid) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const backendFrom = isValidDate(fromDate) ? toBackendDate(fromDate) : "";
      const backendTo = isValidDate(toDate) ? toBackendDate(toDate) : "";

      const [listRes, summaryRes] = await Promise.all([
        finansijeApi.getAllRacuni({
          page,
          limit: 10,
          search,
          status: statusFilter,
          from: backendFrom,
          to: backendTo,
        }),
        finansijeApi.getSummary({
          from: backendFrom,
          to: backendTo,
        }),
      ]);

      setRacuni(listRes.data || []);
      setPagination(
        listRes.pagination || { total: 0, totalPages: 0, limit: 10 },
      );
      if (summaryRes.data) {
        setSummary(summaryRes.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    statusFilter,
    fromDate,
    toDate,
    fromInvalid,
    toInvalid,
    rangeInvalid,
  ]);

  useEffect(() => {
    const timeout = setTimeout(loadData, 350);
    return () => clearTimeout(timeout);
  }, [loadData]);

  const openCreateModal = async () => {
    if (!canCreate || saving) return;
    try {
      if (lookups.pacijenti.length === 0) {
        const res = await finansijeApi.getLookups();
        setLookups(res.data || { pacijenti: [], usluge: [] });
      }
      setCreateModalOpen(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateRacun = async (payload) => {
    setSaving(true);
    try {
      await finansijeApi.createRacun(payload);
      setCreateModalOpen(false);
      setPage(1);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const openDetailModal = async (racunId) => {
    setDetailModalOpen(true);
    setDetailLoading(true);
    setSelectedRacun(null);
    try {
      const res = await finansijeApi.getRacunById(racunId);
      setSelectedRacun(res.data);
    } catch (err) {
      setError(err.message);
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleAddPlacanje = async (racunId, payload) => {
    setSaving(true);
    try {
      const res = await finansijeApi.addPlacanje(racunId, payload);
      setSelectedRacun(res.data);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleCancelRacun = async (racunId) => {
    setSaving(true);
    try {
      const res = await finansijeApi.cancelRacun(racunId);
      setSelectedRacun(res.data);
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  return (
    <div className="min-h-screen h-fit w-full space-y-6 rounded-lg bg-slate-50 p-6 text-lg text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white">
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Finansije i plaćanja
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pregled računa, evidencija uplata i praćenje potraživanja ordinacije.
            </p>
          </div>

          {canCreate && (
            <button
              type="button"
              onClick={openCreateModal}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={18} />
              Novi račun
            </button>
          )}
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Ukupno fakturisano
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  {formatMoney(summary.ukupnoFakturisano)}
                </h2>
              </div>
              <div className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950 dark:text-teal-400">
                <FileText size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Ukupno naplaćeno
                </p>
                <h2 className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {formatMoney(summary.ukupnoNaplaceno)}
                </h2>
              </div>
              <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                <CheckCircle2 size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Potraživanja
                </p>
                <h2 className="mt-2 text-2xl font-bold text-amber-600 dark:text-amber-400">
                  {formatMoney(summary.potrazivanja)}
                </h2>
              </div>
              <div className="rounded-xl bg-amber-50 p-3 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                <AlertCircle size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Ukupno računa
                </p>
                <h2 className="mt-2 text-2xl font-bold">
                  {summary.brojRacuna || 0}
                </h2>
              </div>
              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Wallet size={23} />
              </div>
            </div>
          </div>
        </div>

        {/* Search and filters */}
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={19}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Pretraži po broju računa ili pacijentu..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X size={17} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="">Svi statusi</option>
              <option value="Neplacen">Neplaćen</option>
              <option value="Djelimicno placen">Djelimično plaćen</option>
              <option value="Plaćen">Plaćen</option>
              <option value="Ponisten">Poništen</option>
            </select>

            <div className="relative">
              <CalendarDays
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={fromDate}
                maxLength={10}
                onChange={(e) => {
                  setFromDate(formatDateInput(e.target.value));
                  setPage(1);
                }}
                placeholder="Od: dd/mm/yyyy"
                title="Od datuma (dd/mm/yyyy)"
                className={`w-full sm:w-44 rounded-lg border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 dark:bg-slate-900 dark:text-white ${
                  (fromDate.length === 10 && !isValidDate(fromDate)) ||
                  rangeInvalid
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500"
                    : "border-slate-200 focus:border-teal-500 focus:ring-teal-500/20 dark:border-slate-700"
                }`}
              />
            </div>

            <div className="relative">
              <CalendarDays
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={toDate}
                maxLength={10}
                onChange={(e) => {
                  setToDate(formatDateInput(e.target.value));
                  setPage(1);
                }}
                placeholder="Do: dd/mm/yyyy"
                title="Do datuma (dd/mm/yyyy)"
                className={`w-full sm:w-44 rounded-lg border bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-2 dark:bg-slate-900 dark:text-white ${
                  (toDate.length === 10 && !isValidDate(toDate)) || rangeInvalid
                    ? "border-red-500 focus:border-red-500 focus:ring-red-500/20 dark:border-red-500"
                    : "border-slate-200 focus:border-teal-500 focus:ring-teal-500/20 dark:border-slate-700"
                }`}
              />
            </div>

            {(search || statusFilter || fromDate || toDate) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <X size={14} />
                Poništi
              </button>
            )}
          </div>
        </div>

        {/* Error */}
        {(dateFilterError || error) && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300">
            {dateFilterError || error}
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <LoaderCircle className="h-7 w-7 animate-spin text-teal-600" />
          </div>
        ) : racuni.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white text-center dark:border-slate-700 dark:bg-slate-900">
            <Wallet size={36} className="mb-3 text-slate-400" />
            <h3 className="font-semibold text-slate-800 dark:text-white">
              Nema pronađenih računa
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pokušajte promijeniti kriterije pretrage ili kreirajte novi račun.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-4">Broj računa</th>
                    <th className="px-5 py-4">Pacijent</th>
                    <th className="px-5 py-4">Datum izdavanja</th>
                    <th className="px-5 py-4">Rok plaćanja</th>
                    <th className="px-5 py-4 text-right">Ukupno</th>
                    <th className="px-5 py-4 text-right">Plaćeno</th>
                    <th className="px-5 py-4 text-right">Preostalo</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4 text-right">Akcije</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {racuni.map((r) => (
                    <tr
                      key={r.RacunID}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-5 py-4 font-semibold text-slate-900 dark:text-white">
                        {r.BrojRacuna}
                      </td>
                      <td className="px-5 py-4 text-slate-700 dark:text-slate-300">
                        {r.Pacijenti
                          ? `${r.Pacijenti.Ime} ${r.Pacijenti.Prezime}`
                          : "—"}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {formatDate(r.DatumIzdavanja)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {formatDate(r.RokPlacanja)}
                      </td>
                      <td className="px-5 py-4 text-right font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                        {formatMoney(r.UkupanIznos)}
                      </td>
                      <td className="px-5 py-4 text-right font-medium whitespace-nowrap text-emerald-600 dark:text-emerald-400">
                        {formatMoney(r.UkupnoPlaceno)}
                      </td>
                      <td className="px-5 py-4 text-right font-medium whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {formatMoney(r.PreostaliIznos)}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            STATUS_BADGE[r.Status] ||
                            "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {r.Status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openDetailModal(r.RacunID)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Eye size={14} />
                          Detalji
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <PacijentiPagination
            page={page}
            totalPages={pagination.totalPages}
            onPageChange={setPage}
          />
        )}
      </div>

      <RacunModal
        open={createModalOpen}
        onClose={() => !saving && setCreateModalOpen(false)}
        onSave={handleCreateRacun}
        saving={saving}
        pacijenti={lookups.pacijenti}
        usluge={lookups.usluge}
      />

      <RacunDetaljiModal
        key={`${selectedRacun?.RacunID || "none"}-${selectedRacun?.PreostaliIznos ?? ""}`}
        open={detailModalOpen}
        racun={selectedRacun}
        loading={detailLoading}
        saving={saving}
        canUpdate={canUpdate}
        canCancel={canCancel}
        onClose={() => !saving && setDetailModalOpen(false)}
        onAddPlacanje={handleAddPlacanje}
        onCancelRacun={handleCancelRacun}
      />
    </div>
  );
};

export default Finansije;
