import { Outlet, useNavigate } from "react-router-dom";
import { Navbar } from "@/components";
import { AuthProvider } from "./context/AuthContext";

export default function AppLayout() {
  const navigate = useNavigate();
  return (
    <AuthProvider navigate={navigate}>
      <Navbar />
      <Outlet />
    </AuthProvider>
  );
}