import { ChevronDown, Landmark, MapPin } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { PLACE_STATE, placesInState, STATE_IDS } from "../engine/places";
import type { Language, PlaceId, StateId } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";

interface PlaceSelectProps {
  activePlace: PlaceId;
  onChange: (place: PlaceId) => void;
  language: Language;
  fullWidth?: boolean;
}

interface FieldProps {
  label: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

function Field({ label, Icon, value, onChange, children }: FieldProps) {
  return (
    <label className="relative flex min-w-0 flex-1 flex-col">
      <span className="absolute left-10 top-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-muted pointer-events-none">
        {label}
      </span>
      <Icon
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-saffron-deep"
        aria-hidden="true"
      />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="flow-btn min-h-[50px] w-full appearance-none rounded-2xl flow-tint pl-10 pr-9 pt-4 text-[15px] font-semibold text-ink cursor-pointer border-0 focus:ring-2 focus:ring-saffron"
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-ink-muted"
        aria-hidden="true"
      />
    </label>
  );
}

/**
 * State, then City. Native <select>s, so they stay usable with the long all-India list that
 * comes later, with the phone's own picker and with screen readers. Changing the state moves
 * to that state's first city.
 */
export function PlaceSelect({ activePlace, onChange, language, fullWidth = false }: PlaceSelectProps) {
  const state = PLACE_STATE[activePlace];
  const cities = placesInState(state);
  return (
    <div
      role="group"
      aria-label={UI_STRINGS.common.place[language]}
      className={`flex gap-2 ${fullWidth ? "w-full" : "w-full sm:w-[400px]"}`}
    >
      <Field
        label={UI_STRINGS.common.state[language]}
        Icon={Landmark}
        value={state}
        onChange={(next) => {
          const first = placesInState(next as StateId)[0];
          if (first) onChange(first);
        }}
      >
        {STATE_IDS.map((id) => (
          <option key={id} value={id}>
            {UI_STRINGS.states[id][language]}
          </option>
        ))}
      </Field>
      <Field
        label={UI_STRINGS.common.city[language]}
        Icon={MapPin}
        value={activePlace}
        onChange={(next) => onChange(next as PlaceId)}
      >
        {cities.map((id) => (
          <option key={id} value={id}>
            {UI_STRINGS.places[id][language]}
          </option>
        ))}
      </Field>
    </div>
  );
}
