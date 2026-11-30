import type { DateFieldLabels } from "./DateField.js";
import type { MultiSelectLabels } from "./MultiSelect.js";
import type { PaginationLabels } from "./Pagination.js";
import type { PhoneInputLabels } from "./PhoneInput.js";

/** The sentences of the components that name their own controls, grouped by component. */
export interface UiLabels {
  pagination: PaginationLabels;
  multiSelect: MultiSelectLabels;
  dateField: DateFieldLabels;
  calendar: { previousMonth: string; nextMonth: string };
  phoneInput: PhoneInputLabels;
}

export const en: UiLabels = {
  pagination: { navigation: "Pagination", previous: "Previous", next: "Next", page: "Page {page}", summary: "{from}–{to} of {total}" },
  multiSelect: {
    empty: "No matching option",
    remove: (label) => `Remove ${label}`,
    create: (value) => `Add “${value}”`,
    selectGroup: (group) => `Select all in ${group}`,
  },
  dateField: { day: "Day", month: "Month", year: "Year", openCalendar: "Open calendar", previousMonth: "Previous month", nextMonth: "Next month" },
  calendar: { previousMonth: "Previous month", nextMonth: "Next month" },
  phoneInput: { country: "Country", empty: "No matching country", countryPlaceholder: "Search a country" },
};

export const fr: UiLabels = {
  pagination: { navigation: "Pagination", previous: "Précédent", next: "Suivant", page: "Page {page}", summary: "{from}–{to} sur {total}" },
  multiSelect: {
    empty: "Aucune option correspondante",
    remove: (label) => `Retirer ${label}`,
    create: (value) => `Ajouter « ${value} »`,
    selectGroup: (group) => `Tout sélectionner dans ${group}`,
  },
  dateField: { day: "Jour", month: "Mois", year: "Année", openCalendar: "Ouvrir le calendrier", previousMonth: "Mois précédent", nextMonth: "Mois suivant" },
  calendar: { previousMonth: "Mois précédent", nextMonth: "Mois suivant" },
  phoneInput: { country: "Pays", empty: "Aucun pays correspondant", countryPlaceholder: "Rechercher un pays" },
};
