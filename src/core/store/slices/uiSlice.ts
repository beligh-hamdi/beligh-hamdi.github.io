import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface SnackbarItem {
  id: number;
  message: string;
  icon?: string;
}

export interface UiState {
  snackbar: SnackbarItem | null;
  pwaDismissed: boolean;
  pwaInstalled: boolean;
}

const initialState: UiState = {
  snackbar: null,
  pwaDismissed: false,
  pwaInstalled: false,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    showSnackbar: {
      reducer(state, action: PayloadAction<SnackbarItem>) {
        state.snackbar = action.payload;
      },
      prepare(message: string, icon = 'check_circle') {
        return {
          payload: {
            id: Date.now(),
            message,
            icon,
          },
        };
      },
    },
    dismissSnackbar(state) {
      state.snackbar = null;
    },
    setPwaDismissed(state, action: PayloadAction<boolean>) {
      state.pwaDismissed = action.payload;
    },
    setPwaInstalled(state, action: PayloadAction<boolean>) {
      state.pwaInstalled = action.payload;
    },
  },
});

export const { showSnackbar, dismissSnackbar, setPwaDismissed, setPwaInstalled } =
  uiSlice.actions;

export default uiSlice.reducer;
