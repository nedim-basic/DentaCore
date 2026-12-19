
import { useState, useCallback, useEffect } from "react";
import { Search, Plus, Users, UserCheck, LoaderCircle, X } from "lucide-react";

import useAuth from "../Context/useAuth";
import pacijentiApi from "../services/pacijentiApi";

import PacijentiPagination from "../Components/Pacijenti/PacijentiPagination";
import PacijentiTable from "../Components/Pacijenti/PacijentiTable";
import PacijentModal from "../Components/Pacijenti/PacijentiModal";
import MedicinskiKartonModal from "../Components/Pacijenti/MedicinskiKartonModal";

const Pacijenti = () => {
    const { user } = useAuth();

    const dopustenja = user?.dopustenja || [];

    const canCreate = dopustenja.includes("pacijenti.create");
    const canUpdate = dopustenja.includes("pacijenti.update");
    const canDeactivate = dopustenja.includes("pacijenti.deactivate");
    const canViewMedicalChart = dopustenja.includes("medicinski_kartoni.view");
    const canUpdateMedicalChart = dopustenja.includes("medicinski_kartoni.update");

    const [pacijenti, setPacijenti] = useState([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [pagination, setPagination] = useState({
        total: 0,
        totalPages: 0,
        limit: 10,
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPatient, setEditingPatient] = useState(null);
    const [medicalPatient, setMedicalPatient] = useState(null);

    const loadPacijenti = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const result = await pacijentiApi.getAll({
                page,
                limit: 10,
                search,
            });

            setPacijenti(result.data);
            setPagination(result.pagination);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [page, search]);

    useEffect(() => {
        const timeout = setTimeout(loadPacijenti, 350);
        return () => clearTimeout(timeout);
    }, [loadPacijenti]);

    const openCreate = () => {
        if (!canCreate) return;

        setEditingPatient(null);
        setModalOpen(true);
    };

    const openEdit = (patient) => {
        if (!canUpdate) return;

        setEditingPatient(patient);
        setModalOpen(true);
    };

    const handleSave = async (data) => {
        try {
            if (editingPatient) {
                if (!canUpdate) return;

                await pacijentiApi.update(
                    editingPatient.PacijentID,
                    data
                );
            } else {
                if (!canCreate) return;

                await pacijentiApi.create(data);
            }

            setModalOpen(false);
            setEditingPatient(null);
            setPage(1);

            await loadPacijenti();
        } catch (err) {
            setError(err.message);
        }
    };

    const handleDeactivate = async (patient) => {
        if (!canDeactivate) return;

        const confirmed = window.confirm(
            `Deaktivirati pacijenta ${patient.Ime} ${patient.Prezime}?`
        );

        if (!confirmed) return;

        try {
            await pacijentiApi.deactivate(patient.PacijentID);
            await loadPacijenti();
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="space-y-6 h-fit min-h-screen w-full text-slate-900 dark:text-white text-lg bg-slate-50 dark:bg-slate-950 p-6 rounded-lg shadow-sm">
            <div className="space-y-6 w-full text-slate-900 dark:text-white text-lg">

                {/* Header */}
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                            Pacijenti
                        </h1>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Upravljanje pacijentima i njihovim podacima.
                        </p>
                    </div>

                    {canCreate && (
                        <button
                            onClick={openCreate}
                            className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700"
                        >
                            <Plus size={18} />
                            Novi pacijent
                        </button>
                    )}
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Ukupno aktivnih pacijenata
                                </p>
                                <h2 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    {pagination.total}
                                </h2>
                            </div>
                            <div className="rounded-xl bg-teal-50 p-3 text-teal-600 dark:bg-teal-950 dark:text-teal-400">
                                <Users size={23} />
                            </div>
                        </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500 dark:text-slate-400">
                                    Rezultati na stranici
                                </p>
                                <h2 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                                    {pacijenti.length}
                                </h2>
                            </div>
                            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
                                <UserCheck size={23} />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Search */}
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="relative w-full sm:max-w-md">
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
                            placeholder="Pretraži pacijente..."
                            className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />

                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
                            >
                                <X size={17} />
                            </button>
                        )}
                    </div>

                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Ukupno: <strong>{pagination.total}</strong> pacijenata
                    </p>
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
                        Učitavanje pacijenata...
                    </div>
                ) : (
                    <PacijentiTable
                        pacijenti={pacijenti}
                        onEdit={openEdit}
                        onDeactivate={handleDeactivate}
                        canUpdate={canUpdate}
                        canDeactivate={canDeactivate}
                        canViewMedicalChart={canViewMedicalChart}
                        onViewMedicalChart={setMedicalPatient}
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
                    <PacijentModal
                        patient={editingPatient}
                        onClose={() => {
                            setModalOpen(false);
                            setEditingPatient(null);
                        }}
                        onSave={handleSave}
                    />
                )}

                {medicalPatient && (
                    <MedicinskiKartonModal
                        patient={medicalPatient}
                        canEdit={canUpdateMedicalChart}
                        onClose={() => setMedicalPatient(null)}
                    />
                )}
            </div>
        </div>
    );
};

export default Pacijenti;
