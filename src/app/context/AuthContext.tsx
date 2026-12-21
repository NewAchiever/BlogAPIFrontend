import { createContext, useEffect, useContext, useState, type ReactNode, } from "react";
import { type User } from "@/features/users";
import { fetchAPI } from "@/utils/fetchAPI";
import { useNavigate, type NavigateFunction } from "react-router-dom";
import { type ApiResponse } from "@/shared/types";
type AuthContextType = {
  user: User | null;
  setUser: (user: User | null) => void;
  isLoggedIn: boolean | null;
  setIsAuthLoading: (isAuthLoading: boolean) => void;
  isAuthLoading: boolean | null;
  callAPI: <T = any,>(
        url: string,
        options?: RequestInit
    ) => Promise<ApiResponse<T>>;
  unreadNotifications: number;
  setUnreadNotifications: (unreadNotifications: number) => void;
};


type AuthValidationResponse = {
    user: User;
};
const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
    children: React.ReactNode;
    navigate: NavigateFunction;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
export function AuthProvider({ children, navigate }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean | null>(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const isLoggedIn = user !== null;

  const callAPI = <T,>(
    url: string,
    options: RequestInit = {},
    err: string = "",
  ): Promise<ApiResponse<T>> => {
    return fetchAPI<T>(url, options, err, setUser, navigate, setIsAuthLoading, setUnreadNotifications);
  }

  useEffect(() => {
  const initializeAuth = async () => {
    try {
      const response = await callAPI<AuthValidationResponse>("/auth/validateme");

      if (response.success && response.data?.user) {
        setUser(response.data.user);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setIsAuthLoading(false);
    }
  };

  initializeAuth();
}, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isLoggedIn,
        setIsAuthLoading,
        isAuthLoading,
        callAPI,
        unreadNotifications,
        setUnreadNotifications
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
