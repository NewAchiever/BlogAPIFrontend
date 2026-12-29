import React from 'react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';
import { clearAuthToken } from '@/utils/authToken';
export default function Logout() {
    const navigate = useNavigate();
    const { callAPI, setUser } = useAuth();
    useEffect(() => {
      const logout = async () => {
          const response = await callAPI(`/auth/logout`,{
              method: 'GET',
          });

          if(response.success){
            setUser(null);
            clearAuthToken();
            navigate('/login');
          }
      };
      logout();
    }, []);
    return (
    <></>
  )
}
