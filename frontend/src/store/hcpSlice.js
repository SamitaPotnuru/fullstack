import { createSlice } from '@reduxjs/toolkit';

const hcpSlice = createSlice({
  name: 'hcp',
  initialState: {
    hcps: [],
    selectedHcpId: '',
    loading: false,
    error: null,
  },
  reducers: {
    setHcpsStart: (state) => {
      state.loading = true;
    },
    setHcpsSuccess: (state, action) => {
      state.loading = false;
      state.hcps = action.payload;
      if (action.payload.length > 0 && !state.selectedHcpId) {
        state.selectedHcpId = action.payload[0].hcp_id;
      }
    },
    setHcpsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    selectHcp: (state, action) => {
      state.selectedHcpId = action.payload;
    },
    addHcpSuccess: (state, action) => {
      state.hcps.push(action.payload);
      state.selectedHcpId = action.payload.hcp_id;
    },
  },
});

export const { setHcpsStart, setHcpsSuccess, setHcpsFailure, selectHcp, addHcpSuccess } = hcpSlice.actions;
export default hcpSlice.reducer;
