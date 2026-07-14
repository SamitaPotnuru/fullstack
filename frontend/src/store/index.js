import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import hcpReducer from './hcpSlice';
import interactionReducer from './interactionSlice';
import chatReducer from './chatSlice';
import uiReducer from './uiSlice';
import notificationReducer from './notificationSlice';
import agentReducer from './agentSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    hcp: hcpReducer,
    interaction: interactionReducer,
    chat: chatReducer,
    ui: uiReducer,
    notification: notificationReducer,
    agent: agentReducer,
  },
});

export default store;
