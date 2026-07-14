import { createSlice } from '@reduxjs/toolkit';

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    rawText: '',
    analyzing: false,
    history: [],
    error: null,
  },
  reducers: {
    setRawText: (state, action) => {
      state.rawText = action.payload;
    },
    analyzeStart: (state) => {
      state.analyzing = true;
      state.error = null;
    },
    analyzeSuccess: (state, action) => {
      state.analyzing = false;
      state.history.push({
        prompt: state.rawText,
        response: action.payload,
        timestamp: new Date().toISOString()
      });
    },
    analyzeFailure: (state, action) => {
      state.analyzing = false;
      state.error = action.payload;
    },
    clearChat: (state) => {
      state.rawText = '';
      state.analyzing = false;
    }
  },
});

export const { setRawText, analyzeStart, analyzeSuccess, analyzeFailure, clearChat } = chatSlice.actions;
export default chatSlice.reducer;
