import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { useEffect } from "react";

export default function GuestOnlyRoutes() {
    const { isLoggedIn, isAuthLoading } = useAuth();
    const navigate = useNavigate();
    

    useEffect(() => {
        if (!isAuthLoading && isLoggedIn) {
            
            window.location.replace('/');
        }
    }, [isLoggedIn, isAuthLoading]);

    if (isAuthLoading || isLoggedIn) {
    
        return null;
    }
    return <Outlet />;
}