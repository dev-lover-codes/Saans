import { MESSAGES } from "@/lib/content/messages";
import { SAMPLE_PM24 } from "@/lib/model/constants";
import type { AirResponse, GroundStation } from "@/lib/schemas/air";

/** Reactive air forecast & status banner state stored by `useAirData`. */
export interface AirState {
  readonly pm24: readonly number[];
  readonly startHour: number;
  readonly source: "Sample" | "Live";
  readonly place: string;
  readonly loading: boolean;
  readonly statusMessage: string;
  readonly statusWarn: boolean;
  readonly groundStation?: GroundStation;
}

/** Default sample-backed initial state shown before the live forecast loads. */
export const INITIAL_AIR_STATE: AirState = {
  pm24: SAMPLE_PM24,
  startHour: 0,
  source: "Sample",
  place: "Sample city (not live)",
  loading: false,
  statusMessage: MESSAGES.sampleStatus,
  statusWarn: false,
};

/** Discriminated union of actions handled by {@link airReducer}. */
export type AirAction =
  | { readonly type: "SEARCH_START"; readonly city: string }
  | {
      readonly type: "SEARCH_SUCCESS";
      readonly data: AirResponse;
      readonly displayPlace: string;
    }
  | { readonly type: "SEARCH_ERROR"; readonly message: string };

/** Pure state reducer for city air forecast loading and fallback handling. */
export function airReducer(state: AirState, action: AirAction): AirState {
  switch (action.type) {
    case "SEARCH_START":
      return {
        ...state,
        loading: true,
        statusMessage: MESSAGES.lookingUp(action.city),
        statusWarn: false,
      };
    case "SEARCH_SUCCESS":
      return {
        pm24: action.data.pm24,
        startHour: action.data.startHour,
        source: "Live",
        place: action.displayPlace,
        loading: false,
        statusMessage: MESSAGES.liveForecast(action.displayPlace),
        statusWarn: false,
        groundStation: action.data.groundStation,
      };
    case "SEARCH_ERROR":
      return {
        ...state,
        loading: false,
        statusMessage: action.message,
        statusWarn: true,
      };
  }
}
