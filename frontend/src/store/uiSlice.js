import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    currentPage: 'dashboard', // dashboard, log-interaction
    authView: 'login', // login, register
    theme: 'dark',
  },
  reducers: {
    setCurrentPage: (state, action) => {
      state.currentPage = action.payload;
    },
    setAuthView: (state, action) => {
      state.authView = action.payload;
    },
    toggleTheme: (state) => {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
    },
  },
});

export const { setCurrentPage, setAuthView, toggleTheme } = uiSlice.actions;
export default uiSlice.reducer;
