import type { DateFieldLabels } from "./DateField.js";
import type { TimeFieldLabels } from "./TimeField.js";
import type { MultiSelectLabels } from "./MultiSelect.js";
import type { PaginationLabels } from "./Pagination.js";
import type { PhoneInputLabels } from "./PhoneInput.js";
import type { SelectLabels } from "./Select.js";

/** The sentences of the components that name their own controls, grouped by component. */
export interface UiLabels {
  breadcrumb?: { label: string; overflowLabel: string };
  pagination: PaginationLabels;
  multiSelect: MultiSelectLabels;
  select: SelectLabels;
  tableColumnFilter?: { trigger: (heading: string, count: number) => string };
  dateField: DateFieldLabels;
  timeField: TimeFieldLabels;
  calendar: { previousMonth: string; nextMonth: string };
  phoneInput: PhoneInputLabels;
}

export const englishSelectLabels = { clear: "Clear", selectAll: "Select all", unselectAll: "Unselect all" };

export const englishColumnFilterLabels = {
  trigger: (heading: string, count: number) => count ? `Filter ${heading}, ${count} selected` : `Filter ${heading}`,
};

export const en: Required<UiLabels> = {
  breadcrumb: { label: "Breadcrumb", overflowLabel: "Earlier pages" },
  pagination: { navigation: "Pagination", previous: "Previous", next: "Next", page: "Page {page}", summary: "{from}–{to} of {total}" },
  multiSelect: {
    empty: "No matching option",
    remove: (label) => `Remove ${label}`,
    create: (value) => `Add “${value}”`,
    selectGroup: (group) => `Select all in ${group}`,
  },
  select: englishSelectLabels,
  tableColumnFilter: englishColumnFilterLabels,
  dateField: { day: "Day", month: "Month", year: "Year", openCalendar: "Open calendar", previousMonth: "Previous month", nextMonth: "Next month" },
  timeField: { hour: "Hour", minute: "Minute", period: "AM or PM", am: "AM", pm: "PM" },
  calendar: { previousMonth: "Previous month", nextMonth: "Next month" },
  phoneInput: { country: "Country", empty: "No matching country", countryPlaceholder: "Search a country" },
};

export const fr: Required<UiLabels> = {
  breadcrumb: { label: "Fil d’Ariane", overflowLabel: "Pages précédentes" },
  pagination: { navigation: "Pagination", previous: "Précédent", next: "Suivant", page: "Page {page}", summary: "{from}–{to} sur {total}" },
  multiSelect: {
    empty: "Aucune option correspondante",
    remove: (label) => `Retirer ${label}`,
    create: (value) => `Ajouter « ${value} »`,
    selectGroup: (group) => `Tout sélectionner dans ${group}`,
  },
  tableColumnFilter: { trigger: (heading, count) => count ? `Filtrer ${heading}, sélection : ${count}` : `Filtrer ${heading}` },
  select: { clear: "Effacer", selectAll: "Tout sélectionner", unselectAll: "Tout désélectionner" },
  dateField: { day: "Jour", month: "Mois", year: "Année", openCalendar: "Ouvrir le calendrier", previousMonth: "Mois précédent", nextMonth: "Mois suivant" },
  timeField: { hour: "Heure", minute: "Minute", period: "Matin ou après-midi", am: "AM", pm: "PM" },
  calendar: { previousMonth: "Mois précédent", nextMonth: "Mois suivant" },
  phoneInput: { country: "Pays", empty: "Aucun pays correspondant", countryPlaceholder: "Rechercher un pays" },
};
