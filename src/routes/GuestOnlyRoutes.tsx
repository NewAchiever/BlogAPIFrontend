import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { PATHS } from "./routes.config";

export default function GuestOnlyRoutes() {
    const { isLoggedIn, isAuthLoading } = useAuth();
    const location = useLocation();
 
    if(isAuthLoading){
        return null;
    }

    if(isLoggedIn){
        return <Navigate to={PATHS.BLOG}  state={location.state} replace />
    }

    return <Outlet />;
}