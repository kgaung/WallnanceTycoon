import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const COMPANY_NAME_KEY = '@wallnance_company_name';

export function useCompanyName() {
  const [companyName, setCompanyName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCompanyName();
  }, []);

  const loadCompanyName = async () => {
    try {
      const storedName = await AsyncStorage.getItem(COMPANY_NAME_KEY);
      setCompanyName(storedName);
      setError(null);
    } catch (error) {
      console.error('Error loading company name:', error);
      setError('Failed to load company name');
    } finally {
      setIsLoading(false);
    }
  };

  const saveCompanyName = async (name: string): Promise<boolean> => {
    try {
      const trimmedName = name.trim();
      if (trimmedName.length > 0 && trimmedName.length < 3) {
        setError('Company name must be at least 3 characters');
        return false;
      }
      if (!trimmedName) {
        await AsyncStorage.removeItem(COMPANY_NAME_KEY);
        setCompanyName(null);
        setError(null);
        return true;
      }
      await AsyncStorage.setItem(COMPANY_NAME_KEY, trimmedName);
      setCompanyName(trimmedName);
      setError(null);
      return true;
    } catch (error) {
      console.error('Error saving company name:', error);
      setError(error instanceof Error ? error.message : 'Failed to save company name');
      return false;
    }
  };

  return {
    companyName,
    setCompanyName: saveCompanyName,
    isLoading,
    error,
  };
}