import { createSlice } from '@reduxjs/toolkit';

const agentSlice = createSlice({
  name: 'agent',
  initialState: {
    selectedModel: 'gemma2-9b-it',
    agentStatus: 'idle', // idle, thinking, calling_tool, complete
    activeTool: null,
    error: null,
  },
  reducers: {
    setModel: (state, action) => {
      state.selectedModel = action.payload;
    },
    setStatus: (state, action) => {
      state.agentStatus = action.payload;
    },
    setActiveTool: (state, action) => {
      state.activeTool = action.payload;
    },
  },
});

export const { setModel, setStatus, setActiveTool } = agentSlice.actions;
export default agentSlice.reducer;
