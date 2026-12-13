
import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../Context/useAuth";

const ProtectedRoute = ({ permission }) => {
    const { isAuthenticated, loading, user } = useAuth();

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-900">
                <div className="text-center">
                    <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-teal-600 border-t-transparent" />
                    <p className="mt-4 text-sm text-slate-500">
                        Provjera sesije...
                    </p>
                </div>
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Ako ruta zahtijeva određeno dopuštenje
    if (
        permission &&
        !user?.dopustenja?.includes(permission)
    ) {
        return <Navigate to="/403" replace />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
