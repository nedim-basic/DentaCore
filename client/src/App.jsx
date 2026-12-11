
import {
    RouterProvider,
    Route,
    createRoutesFromElements,
    createBrowserRouter,
    
} from "react-router-dom";

import AuthProvider from "./Context/AuthProvider";

import MainLayout from "./Layouts/MainLayout";
import ProtectedRoute from "./Layouts/Protectedroute";

import NotFound from "./Pages/NotFound";
import Dashboard from "./Pages/Dashboard";
import Pacijenti from "./Pages/Pacijenti";
import Profil from "./Pages/Profil";
import Login from "./Pages/Login";

const router = createBrowserRouter(
    createRoutesFromElements(
        <>
            {/* Javne rute */}
            <Route path="/login" element={<Login />} />

            {/* Zaštićene rute */}
            <Route element={<ProtectedRoute />}>
                <Route path="/" element={<MainLayout />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/pacijenti" element={<Pacijenti />} />
                    <Route path="/profil" element={<Profil />} />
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
