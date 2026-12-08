import { createContext, useContext, useReducer } from 'react';
import { categoriesForProject, newDetailedItem, newItemId } from '../data/products';

const QuoteContext = createContext(null);
const QuoteDispatchContext = createContext(null);

export const LAST_STEP = 8;

const initialState = {
  // 0=landing, 1=project type, 2=measure method, 3=quote mode, 4=frame color,
  // 5=items, 6=client info, 7=verify, 8=quote
  step: 0,
  projectType: null,   // 'windows' | 'doors' | 'sliding_doors' | 'both'
  measureFrom: 'inside', // 'inside' | 'outside'
  quoteMode: null, // 'quick' | 'detailed'
  frameColor: null, // 'white' | 'bronze' — applies to every window and door
  selections: {}, // Detailed Selection: product card key -> quantity
  detailPhase: 'select', // Detailed Selection: 'select' (product list) | 'measure'
  items: [],
  clientInfo: {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    zip: '',
  },
  verificationCode: '',
  verified: false,
  promo: null, // { code, discount, total } once a promo code is accepted
  quoteGenerated: false,
  quoteId: null,
  quoteData: null, // full quote response from DB after submission
};

function quoteReducer(state, action) {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.step };
    case 'NEXT_STEP':
      return { ...state, step: Math.min(LAST_STEP, state.step + 1) };
    case 'PREV_STEP':
      return { ...state, step: Math.max(0, state.step - 1) };
    case 'SET_PROJECT_TYPE': {
      if (action.projectType === state.projectType) return state;
      // Drop anything that no longer belongs to the chosen project type
      const cats = categoriesForProject(action.projectType);
      const items = state.items.filter((i) => cats.includes(i.itemCategory));
      const kept = new Set(items.map((i) => i.productKey));
      const selections = Object.fromEntries(Object.entries(state.selections).filter(([k]) => kept.has(k)));
      return { ...state, projectType: action.projectType, items, selections };
    }
    case 'SET_MEASURE_FROM':
      return { ...state, measureFrom: action.measureFrom };
    case 'SET_QUOTE_MODE':
      if (action.quoteMode === state.quoteMode) return state;
      // Quick and Detailed collect items differently — start the list fresh
      return { ...state, quoteMode: action.quoteMode, items: [], selections: {}, detailPhase: 'select' };
    case 'SET_FRAME_COLOR':
      return { ...state, frameColor: action.frameColor };
    case 'SET_SELECTION': {
      const qty = Math.max(0, Math.min(50, action.quantity || 0));
      return { ...state, selections: { ...state.selections, [action.key]: qty } };
    }
    case 'SET_DETAIL_PHASE':
      return { ...state, detailPhase: action.phase };
    case 'SYNC_SELECTION_ITEMS': {
      // One measurement entry per selected unit; keep what was already entered
      const items = [];
      for (const card of action.cards) {
        const qty = state.selections[card.key] || 0;
        const existing = state.items.filter((i) => i.productKey === card.key).slice(0, qty);
        items.push(...existing);
        for (let n = existing.length; n < qty; n++) items.push(newDetailedItem(card));
      }
      return { ...state, items, detailPhase: 'measure' };
    }
    case 'ADD_ITEM': {
      const item = { ...action.item, id: newItemId() };
      return { ...state, items: action.prepend ? [item, ...state.items] : [...state.items, item] };
    }
    case 'UPDATE_ITEM':
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.id ? { ...item, ...action.updates } : item
        ),
      };
    case 'REMOVE_ITEM': {
      const removed = state.items.find((item) => item.id === action.id);
      const items = state.items.filter((item) => item.id !== action.id);
      if (!removed?.productKey) return { ...state, items };
      const left = items.filter((i) => i.productKey === removed.productKey).length;
      return { ...state, items, selections: { ...state.selections, [removed.productKey]: left } };
    }
    case 'SET_CLIENT_INFO': {
      // A different email has to be verified again before pricing is shown
      const emailChanged = 'email' in action.info && action.info.email !== state.clientInfo.email;
      return {
        ...state,
        clientInfo: { ...state.clientInfo, ...action.info },
        verified: emailChanged ? false : state.verified,
      };
    }
    case 'SET_VERIFICATION_CODE':
      return { ...state, verificationCode: action.code };
    case 'SET_VERIFIED':
      return { ...state, verified: true };
    case 'SET_PROMO':
      return { ...state, promo: action.promo };
    case 'GENERATE_QUOTE':
      return {
        ...state,
        quoteGenerated: true,
        quoteId: action.quoteId || null,
        quoteData: action.quoteData || null,
      };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
}

export function QuoteProvider({ children }) {
  const [state, dispatch] = useReducer(quoteReducer, initialState);
  return (
    <QuoteContext.Provider value={state}>
      <QuoteDispatchContext.Provider value={dispatch}>
        {children}
      </QuoteDispatchContext.Provider>
    </QuoteContext.Provider>
  );
}

export function useQuote() {
  return useContext(QuoteContext);
}

export function useQuoteDispatch() {
  return useContext(QuoteDispatchContext);
}
