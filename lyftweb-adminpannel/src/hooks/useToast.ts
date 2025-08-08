// Custom hook that wraps the useToast from the Toast component 
// and provides a more convenient interface
import { useToast as useToastContext } from '../components/Toast';

export function useToast() {
  const context = useToastContext();
  
  // Provide a 'toast' function for convenience
  return {
    ...context,
    toast: context.addToast
  };
} 
