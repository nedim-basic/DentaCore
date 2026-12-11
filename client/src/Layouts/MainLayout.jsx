import {Outlet} from "react-router-dom";
import Navbar from "../Components/Navbar";

function MainLayout() {
  return (  
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
            <Navbar />

            <main className="min-h-screen">
                <Outlet />
            </main>
        </div>
  ) 
}
export default MainLayout
    