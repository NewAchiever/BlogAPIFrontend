import { API_BASE_URL } from '@/config/api';
import type { ApiResponse } from '@/shared/types';
import { getAuthToken, clearAuthToken, saveAuthToken } from "./authToken";
import {type NavigateFunction } from "react-router-dom";
import { type User } from "@/features/users";

export const fetchAPI = async <T,>(
urlEndPoint: string, 
options: RequestInit = {},
err: string,
setUser: React.Dispatch<React.SetStateAction<User | null>>,
navigate: NavigateFunction,
setIsAuthLoading:(isAuthLoading: boolean | null) => void,
setUnreadNotifications:(unreadNotifications: number) => void
): Promise<ApiResponse<T>> => {
   
    try{
        const token = getAuthToken();
        const headers = new Headers(options.headers);

        // Add authentication token automatically
        if (token) {
            headers.set("Authorization", `Bearer ${token}`);
        }

        const responseAPI = await fetch(`${API_BASE_URL}${urlEndPoint}`, {
            ...options,
            headers,
            credentials: "include"
        });

        const response = await responseAPI.json();
        const isSessionActive = response.isSessionActive;
        
        if (responseAPI.status === 401) {
            setUser(null);
            setIsAuthLoading(false);
            clearAuthToken();
            navigate('/login');
        } else if (responseAPI.status === 200) {
            setIsAuthLoading(false);
        }
        setUnreadNotifications(response.unreadNotifications);
        const success = responseAPI.ok;
        
        return {
            success: success,
            data: response.data,
            error: null,
            status: responseAPI.status,
            isSessionActive: isSessionActive
        };
    }
    catch(error){
        setUser(null);
        return {
            success: false,
            data: null,
            error: true,
            status: 0,
            isSessionActive: false
        };
    }
    finally{
        setIsAuthLoading(false);
    }
}
