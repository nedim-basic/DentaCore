
import {
    RouterProvider,
    Route,
    createRoutesFromElements,
    createBrowserRouter,
    Navigate,
} from "react-router-dom";

import AuthProvider from "./Context/AuthProvider";

import MainLayout from "./Layouts/MainLayout";
import ProtectedRoute from "./Layouts/Protectedroute";
import PublicRoute from "./Layouts/PublicRoute";

import NotFound from "./Pages/NotFound";
import Dashboard from "./Pages/Dashboard";
import Pacijenti from "./Pages/Pacijenti";
import Profil from "./Pages/Profil";
import Login from "./Pages/Login";
import Termini from "./Pages/Termini";

const router = createBrowserRouter(
    createRoutesFromElements(
        <>
            {/* Javne rute */}
            <Route element={<PublicRoute />}>
                <Route path="/login" element={<Login />} />
            </Route>

            {/* Zaštićene rute */}
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<MainLayout />}>
                    <Route
                        index
                        element={<Navigate to="/dashboard" replace />}
                    />

                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="pacijenti" element={<Pacijenti />} />
                    <Route path="profil" element={<Profil />} />
                    <Route path="termini" element={<Termini />} />
                </Route>
            </Route>

            {/* Ostale rute */}
            <Route path="*" element={<NotFound />} />
        </>
    )
);

const App = () => {
    return (
        <AuthProvider>
            <RouterProvider router={router} />
        </AuthProvider>
    );
};

export default App;
