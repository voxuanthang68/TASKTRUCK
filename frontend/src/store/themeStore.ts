import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeState {
  isDarkMode: boolean;
  isSidebarCollapsed: boolean;
  toggleTheme: () => void;
  toggleSidebar: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      isDarkMode: false,
      isSidebarCollapsed: false,
      toggleTheme: () => set((state) => {
        const newTheme = !state.isDarkMode;
        document.documentElement.setAttribute('data-theme', newTheme ? 'dark' : 'light');
        return { isDarkMode: newTheme };
      }),
      toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
    }),
    {
      name: 'theme-storage',
      onRehydrateStorage: () => (state) => {
        if (state) {
          document.documentElement.setAttribute('data-theme', state.isDarkMode ? 'dark' : 'light');
        }
      },
    }
  )
);
