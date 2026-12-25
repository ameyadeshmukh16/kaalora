import { ChevronDown, MapPin } from "lucide-react";
import type { Language, PlaceId } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";

interface PlaceSelectProps {
  places: PlaceId[];
  activePlace: PlaceId;
  onChange: (place: PlaceId) => void;
  language: Language;
  fullWidth?: boolean;
}

/**
 * Place picker. A native <select>, so it stays usable with a long list (the later all-India
 * gazetteer), with the phone's own picker and with screen readers.
 */
export function PlaceSelect({
  places,
  activePlace,
  onChange,
  language,
  fullWidth = false,
}: PlaceSelectProps) {
  const label = UI_STRINGS.common.place[language];
  return (
    <label className={`relative inline-flex items-center ${fullWidth ? "w-full" : ""}`}>
      <span className="sr-only">{label}</span>
      <MapPin
        className="pointer-events-none absolute left-3.5 h-4 w-4 text-saffron-deep"
        aria-hidden="true"
      />
      <select
        value={activePlace}
        onChange={(e) => onChange(e.target.value as PlaceId)}
        className={`flow-btn min-h-[44px] appearance-none rounded-full flow-tint pl-10 pr-10 text-[15px] font-semibold text-ink cursor-pointer border-0 focus:ring-2 focus:ring-saffron ${
          fullWidth ? "w-full" : "min-w-[200px]"
        }`}
      >
        {places.map((id) => (
          <option key={id} value={id}>
            {UI_STRINGS.places[id][language]}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3.5 h-4 w-4 text-ink-muted"
        aria-hidden="true"
      />
    </label>
  );
}
