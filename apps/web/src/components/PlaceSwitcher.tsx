import type { Language, PlaceId } from "../i18n/strings";
import { UI_STRINGS } from "../i18n/strings";

interface PlaceSwitcherProps {
  places: PlaceId[];
  activePlace: PlaceId;
  onChange: (place: PlaceId) => void;
  language: Language;
  fullWidth?: boolean;
}

export function PlaceSwitcher({
  places,
  activePlace,
  onChange,
  language,
  fullWidth = false,
}: PlaceSwitcherProps) {
  return (
    <div
      role="group"
      aria-label={UI_STRINGS.common.place[language]}
      className={`inline-flex rounded-full flow-tint p-1 ${fullWidth ? "w-full" : ""}`}
    >
      {places.map((id) => {
        const isActive = id === activePlace;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            aria-pressed={isActive}
            className={`flow-btn min-h-[44px] px-4 text-[15px] font-semibold whitespace-nowrap rounded-full cursor-pointer ${
              fullWidth ? "flex-1" : ""
            } ${isActive ? "bg-saffron text-accent-contrast shadow-sm" : "text-ink-muted hover:text-ink"}`}
          >
            {UI_STRINGS.places[id][language]}
          </button>
        );
      })}
    </div>
  );
}
