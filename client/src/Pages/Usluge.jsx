
import { useState, useCallback, useEffect } from "react";
import {
  Search,
  Plus,
  Stethoscope,
  Clock,
  LoaderCircle,
  X,
} from "lucide-react";

import useAuth from "../Context/useAuth";
import uslugeApi from "../services/uslugeApi";

import PacijentiPagination from "../Components/Pacijenti/PacijentiPagination";
import UslugeTable from "../Components/Usluge/UslugeTable";
import UslugeModal from "../Components/Usluge/UslugeModal";

const Usluge = () => {
  const { user } = useAuth();

  const dopustenja = user?.dopustenja || [];

  const canCreate = dopustenja.includes("usluge.create");
  const canUpdate = dopustenja.includes("usluge.update");
  const canDeactivate = dopustenja.includes("usluge.deactivate");

  const [usluge, setUsluge] = useState([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [aktivne, setAktivne] = useState("true");

  const [deactivatingId, setDeactivatingId] = useState(null);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 0,
    limit: 10,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUsluga, setEditingUsluga] = useState(null);

  const loadUsluge = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await uslugeApi.getAll({
        page,
        limit: 10,
        search,
        aktivne: aktivne === "all" ? undefined : aktivne === "true",
      });

      setUsluge(result.data);
      setPagination(result.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, aktivne]);

  useEffect(() => {
    const timeout = setTimeout(loadUsluge, 350);

    return () => clearTimeout(timeout);
  }, [loadUsluge]);

  // Otvaranje modala za novu uslugu
  const openCreate = () => {
    if (!canCreate || saving) return;

    setEditingUsluga(null);
    setModalOpen(true);
  };

  // Otvaranje modala za uređivanje
  const openEdit = (usluga) => {
    if (!canUpdate || !usluga.Aktivna || saving) return;

    setEditingUsluga(usluga);
    setModalOpen(true);
  };

  // Zatvaranje modala
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingUsluga(null);
  };

  // Kreiranje i uređivanje usluge
  const handleSave = async (data) => {
    if (saving) return;

    if (editingUsluga && !canUpdate) return;
    if (!editingUsluga && !canCreate) return;

    try {
      setSaving(true);
      setError("");

      if (editingUsluga) {
        await uslugeApi.update(editingUsluga.UslugaID, data);
      } else {
        await uslugeApi.create(data);
      }

      setModalOpen(false);
      setEditingUsluga(null);

      if (page !== 1) {
        setPage(1);
      } else {
        await loadUsluge();
      }
    }
     finally {
      setSaving(false);
    }
  };

  // Deaktivacija usluge
  const handleDeactivate = async (usluga) => {
    if (!canDeactivate || !usluga.Aktivna || deactivatingId !== null) {
      return;
    }

    const confirmed = window.confirm(
      `Deaktivirati uslugu "${usluga.Naziv}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setDeactivatingId(usluga.UslugaID);

      await uslugeApi.deactivate(usluga.UslugaID);
      await loadUsluge();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeactivatingId(null);
    }
  };

  return (
    <div className="min-h-screen h-fit w-full space-y-6 rounded-lg bg-slate-50 p-6 text-lg text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white">
      <div className="w-full space-y-6">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Usluge
            </h1>

            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Upravljanje stomatološkim uslugama, cijenama i trajanjem.
            </p>
          </div>

          {canCreate && (
            <button
              onClick={openCreate}
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={18} />
              Nova usluga
            </button>
          )}
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Ukupno usluga
                </p>

                <h2 className="mt-2 text-3xl font-bold">
                  {pagination.total}
                </h2>
              </div>

              <div className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950 dark:text-teal-400">
                <Stethoscope size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Rezultati na stranici
                </p>

                <h2 className="mt-2 text-3xl font-bold">
                  {usluge.length}
                </h2>
              </div>

              <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                <Clock size={23} />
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
              placeholder="Pretraži usluge..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />

            {search && (
              <button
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

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="text-sm text-slate-500 dark:text-slate-400">
              Status:
            </label>

            <select
              value={aktivne}
              onChange={(e) => {
                setAktivne(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="true">Aktivne</option>
              <option value="false">Neaktivne</option>
              <option value="all">Sve usluge</option>
            </select>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
            {error}

            <button onClick={() => setError("")}>
              <X size={18} />
            </button>
          </div>
        )}

        {/* Table */}
        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
            <LoaderCircle className="animate-spin" size={22} />
            Učitavanje usluga...
          </div>
        ) : (
          <UslugeTable
            usluge={usluge}
            onEdit={openEdit}
            onDeactivate={handleDeactivate}
            canUpdate={canUpdate}
            canDeactivate={canDeactivate}
            deactivatingId={deactivatingId}
          />
        )}

        {/* Pagination */}
        <PacijentiPagination
          page={page}
          totalPages={pagination.totalPages}
          onPageChange={setPage}
        />

        {/* Modal */}
        {modalOpen && (
          <UslugeModal
            service={editingUsluga}
            onClose={closeModal}
            onSave={handleSave}
          />
        )}
      </div>
    </div>
  );
};

export default Usluge;
