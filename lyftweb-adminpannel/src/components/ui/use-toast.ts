import { ToastType } from "../Toast";

// Re-export the existing useToast from the Toast component
export { useToast } from "../Toast";

// Export a toast function for compatibility with any code expecting it
export function toast(props: {
  title: string;
  description?: string;
  type?: ToastType;
  duration?: number;
}) {
  // This will be replaced by the actual implementation from the Toast component
  return {
    id: "",
    dismiss: () => {},
    update: () => {},
  };
} 
