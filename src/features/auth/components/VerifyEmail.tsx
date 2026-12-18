import React from 'react';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';
export default function VerifyEmail() {
    const navigate = useNavigate();
    const { callAPI, setIsLoggedIn, setUser } = useAuth();
    const { token } = useParams<{ token: string }>();
    useEffect(() => {
      const verifyemail = async () => {
          const response = await callAPI(`/auth/verifyemail/${token}`,{
              method: 'GET',
              credentials: 'include',
          });
          
          if(!response.isSessionActive){
            setUser(null);
            setIsLoggedIn(false);
            localStorage.removeItem('user_session');
            navigate('/login');
          }
          navigate('/login', {
            state: { 
                message: 'Account activated successfully.',
                type: 'success' 
            },
          })
          
      };
      verifyemail();
    }, []);
    return (
    <></>
  )
}
