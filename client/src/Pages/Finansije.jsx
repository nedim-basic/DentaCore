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
  X,
} from "lucide-react";

import useAuth from "../Context/useAuth";
import finansijeApi from "../services/finansijeApi";
import PacijentiPagination from "../Components/Pacijenti/PacijentiPagination";
import RacunModal from "../Components/Finansije/RacunModal";
import RacunDetaljiModal from "../Components/Finansije/RacunDetaljiModal";

const STATUS_BADGE = {
  Neplacen: "bg-red-50 text-red-700 border-red-200",
  "Djelimicno placen": "bg-amber-50 text-amber-700 border-amber-200",
  Plaćen: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Ponisten: "bg-slate-100 text-slate-600 border-slate-200",
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("bs-BA");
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

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [listRes, summaryRes] = await Promise.all([
        finansijeApi.getAllRacuni({
          page,
          limit: 10,
          search,
          status: statusFilter,
          from: fromDate,
          to: toDate,
        }),
        finansijeApi.getSummary({
          from: fromDate,
          to: toDate,
        }),
      ]);

      setRacuni(listRes.data || []);
      setPagination(listRes.pagination || { total: 0, totalPages: 0, limit: 10 });
      if (summaryRes.data) {
        setSummary(summaryRes.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, fromDate, toDate]);

  useEffect(() => {
    const timeout = setTimeout(loadData, 300);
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
    <div className="space-y-6">
      {/* Zaglavlje */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
            <Wallet className="h-7 w-7 text-cyan-600" />
            Finansije i plaćanja
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pregled računa, evidencija uplata i praćenje potraživanja ordinacije
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-700"
          >
            <Plus className="h-4 w-4" />
            Novi račun
          </button>
        )}
      </div>

      {/* KPI kartice */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Ukupno fakturisano
            </span>
            <FileText className="h-5 w-5 text-cyan-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatMoney(summary.ukupnoFakturisano)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Ukupno naplaćeno
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatMoney(summary.ukupnoNaplaceno)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Potraživanja
            </span>
            <AlertCircle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            {formatMoney(summary.potrazivanja)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Ukupno računa
            </span>
            <Wallet className="h-5 w-5 text-slate-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {summary.brojRacuna || 0}
          </p>
        </div>
      </div>

      {/* Filteri */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Pretraga po broju računa ili pacijentu..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none"
            >
              <option value="">Svi statusi</option>
              <option value="Neplacen">Neplaćen</option>
              <option value="Djelimicno placen">Djelimično plaćen</option>
              <option value="Plaćen">Plaćen</option>
              <option value="Ponisten">Poništen</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none"
              title="Od datuma"
            />
          </div>

          <div className="md:col-span-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-cyan-500 focus:outline-none"
              title="Do datuma"
            />
          </div>

          <div className="flex items-center justify-end md:col-span-1">
            {(search || statusFilter || fromDate || toDate) && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                title="Očisti filtere"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Tabela računa */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <LoaderCircle className="mr-2 h-5 w-5 animate-spin text-cyan-600" />
            Učitavanje računa...
          </div>
        ) : racuni.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-500">
            Nema pronađenih računa za zadane filtere.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Broj računa</th>
                  <th className="px-5 py-3.5">Pacijent</th>
                  <th className="px-5 py-3.5">Datum izdavanja</th>
                  <th className="px-5 py-3.5">Rok plaćanja</th>
                  <th className="px-5 py-3.5 text-right">Ukupno</th>
                  <th className="px-5 py-3.5 text-right">Plaćeno</th>
                  <th className="px-5 py-3.5 text-right">Preostalo</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Akcije</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {racuni.map((r) => (
                  <tr
                    key={r.RacunID}
                    className="transition hover:bg-slate-50/80"
                  >
                    <td className="px-5 py-3.5 font-semibold text-slate-900">
                      {r.BrojRacuna}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700">
                      {r.Pacijenti
                        ? `${r.Pacijenti.Ime} ${r.Pacijenti.Prezime}`
                        : "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDate(r.DatumIzdavanja)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {formatDate(r.RokPlacanja)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                      {formatMoney(r.UkupanIznos)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-emerald-700">
                      {formatMoney(r.UkupnoPlaceno)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-medium text-slate-700">
                      {formatMoney(r.PreostaliIznos)}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_BADGE[r.Status] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {r.Status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openDetailModal(r.RacunID)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Detalji
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="border-t border-slate-100 px-5 py-3">
            <PacijentiPagination
              page={page}
              totalPages={pagination.totalPages}
              onPageChange={setPage}
            />
          </div>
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
