import React from 'react';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/context/AuthContext';
export default function VerifyEmail() {
    const navigate = useNavigate();
    const { callAPI } = useAuth();
    const { token } = useParams<{ token: string }>();
    useEffect(() => {
      const verifyemail = async () => {
          const response = await callAPI(`/auth/verifyemail/${token}`,{
              method: 'GET',
              
          });
          
          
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
