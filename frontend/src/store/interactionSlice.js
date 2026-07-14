import { createSlice } from '@reduxjs/toolkit';

const initialFormState = {
  hcpId: '',
  interactionType: 'Visit',
  date: new Date().toISOString().split('T')[0],
  time: '',
  attendees: [],
  topics: '',
  materials: [],
  samples: [],
  sentiment: 'Neutral',
  outcome: '',
  followUp: [],
  aiSuggestions: [],
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState: {
    interactions: [],
    form: { ...initialFormState },
    editInteraction: null,
    loading: false,
    error: null,
  },
  reducers: {
    fetchInteractionsStart: (state) => {
      state.loading = true;
    },
    fetchInteractionsSuccess: (state, action) => {
      state.loading = false;
      state.interactions = action.payload;
    },
    fetchInteractionsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    updateFormField: (state, action) => {
      const { field, value } = action.payload;
      state.form[field] = value;
    },
    populateFormFromAI: (state, action) => {
      const data = action.payload;
      if (data.interaction_type) state.form.interactionType = data.interaction_type;
      if (data.time) state.form.time = data.time;
      if (data.attendees) state.form.attendees = data.attendees;
      if (data.AI_summary) state.form.topics = data.AI_summary;
      if (data.sentiment) state.form.sentiment = data.sentiment;
      
      if (data.materials_shared) state.form.materials = data.materials_shared;
      
      if (data.samples_distributed) {
        state.form.samples = data.samples_distributed.map(s => ({
          product_name: s.product_name,
          quantity: s.quantity
        }));
      }
      
      if (data.outcome) state.form.outcome = data.outcome;
      if (data.follow_up) state.form.followUp = data.follow_up;
      if (data.ai_suggestions) state.form.aiSuggestions = data.ai_suggestions;
    },
    initEditMode: (state, action) => {
      const item = action.payload;
      state.editInteraction = item;
      state.form = {
        hcpId: item.hcp_id,
        interactionType: item.interaction_type,
        date: item.date,
        time: item.time || '',
        attendees: item.attendees || [],
        topics: item.AI_summary || '',
        materials: item.materials ? item.materials.map(m => m.material_name) : [],
        samples: item.samples ? item.samples.map(s => ({ product_name: s.product_name, quantity: s.quantity })) : [],
        sentiment: item.sentiment || 'Neutral',
        outcome: item.outcome || '',
        followUp: item.follow_up || [],
        aiSuggestions: item.ai_suggestions || [],
      };
    },
    clearForm: (state) => {
      state.form = { ...initialFormState };
      state.editInteraction = null;
    },
  },
});

export const {
  fetchInteractionsStart,
  fetchInteractionsSuccess,
  fetchInteractionsFailure,
  updateFormField,
  populateFormFromAI,
  initEditMode,
  clearForm
} = interactionSlice.actions;
export default interactionSlice.reducer;
