import { useEffect, useState } from 'react';
import { supabase } from '../lib/supbaseClient';

export const useUserRole = () => {
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const getRole = async () => {
      // 1. Obtenemos el ID del usuario actual logueado
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // 2. Buscamos en nuestra tabla de 'perfiles' su rol
        const { data } = await supabase
          .from('perfiles')
          .select('rol')
          .eq('id', user.id)
          .single();
        
        setRole(data?.rol || 'inspector');
      }
    };

    getRole();
  }, []);

  return role; // Esto nos devolverá 'inspector' o 'inspector_jefe'
};