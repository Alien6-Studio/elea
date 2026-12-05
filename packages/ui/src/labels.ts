import type { DateFieldLabels } from "./DateField.js";
import type { TimeFieldLabels } from "./TimeField.js";
import type { MultiSelectLabels } from "./MultiSelect.js";
import type { PaginationLabels } from "./Pagination.js";
import type { PhoneInputLabels } from "./PhoneInput.js";
import type { SelectLabels } from "./Select.js";

/** The sentences of the components that name their own controls, grouped by component. */
export interface UiLabels {
  graphics?: typeof englishGraphicsLabels;
  breadcrumb?: { label: string; overflowLabel: string };
  pagination: PaginationLabels;
  multiSelect: MultiSelectLabels;
  select: SelectLabels;
  tableSort?: { ascending: string; descending: string };
  tableColumnFilter?: { trigger: (heading: string, count: number) => string };
  dateField: DateFieldLabels;
  timeField: TimeFieldLabels;
  calendar: { previousMonth: string; nextMonth: string };
  phoneInput: PhoneInputLabels;
}

export const englishSelectLabels = { clear: "Clear", selectAll: "Select all", unselectAll: "Unselect all" };

export const englishSortLabels = { ascending: "Ascending order", descending: "Descending order" };

export const englishColumnFilterLabels = {
  trigger: (heading: string, count: number) => count ? `Filter ${heading}, ${count} selected` : `Filter ${heading}`,
};

export const englishGraphicsLabels = {
  values: "Values", missing: "Missing", rows: "Rows", previous: "Previous", next: "Next", of: "of", remaining: "Read remaining values",
  empty: "No observations", loading: "Loading chart", error: "Could not load chart", partial: "Partial data",
  series: "Series", coordinate: "Coordinate", value: "Value", lower: "Lower", upper: "Upper", from: "From", to: "To",
  count: "Count", observations: "Observations", show: "Show series", select: "Select series",
  explore: "Use the arrow keys to explore values, Space to select and Enter to activate.", deselect: "Clear selection",
};

export const en: Required<UiLabels> = {
  graphics: englishGraphicsLabels,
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
  tableSort: englishSortLabels,
  dateField: { day: "Day", month: "Month", year: "Year", openCalendar: "Open calendar", previousMonth: "Previous month", nextMonth: "Next month" },
  timeField: { hour: "Hour", minute: "Minute", period: "AM or PM", am: "AM", pm: "PM" },
  calendar: { previousMonth: "Previous month", nextMonth: "Next month" },
  phoneInput: { country: "Country", empty: "No matching country", countryPlaceholder: "Search a country" },
};

export const fr: Required<UiLabels> = {
  graphics: {
    values: "Valeurs", missing: "Manquante", rows: "Lignes", previous: "Précédent", next: "Suivant", of: "sur", remaining: "Lire les valeurs restantes",
    empty: "Aucune observation", loading: "Chargement du graphique", error: "Échec du chargement du graphique", partial: "Données partielles",
    series: "Série", coordinate: "Coordonnée", value: "Valeur", lower: "Borne inférieure", upper: "Borne supérieure", from: "De", to: "À",
    count: "Effectif", observations: "Observations", show: "Afficher la série", select: "Sélectionner la série",
    explore: "Parcourez les valeurs avec les flèches, sélectionnez avec Espace et activez avec Entrée.", deselect: "Effacer la sélection",
  },
  breadcrumb: { label: "Fil d’Ariane", overflowLabel: "Pages précédentes" },
  pagination: { navigation: "Pagination", previous: "Précédent", next: "Suivant", page: "Page {page}", summary: "{from}–{to} sur {total}" },
  multiSelect: {
    empty: "Aucune option correspondante",
    remove: (label) => `Retirer ${label}`,
    create: (value) => `Ajouter « ${value} »`,
    selectGroup: (group) => `Tout sélectionner dans ${group}`,
  },
  tableSort: { ascending: "Ordre croissant", descending: "Ordre décroissant" },
  tableColumnFilter: { trigger: (heading, count) => count ? `Filtrer ${heading}, sélection : ${count}` : `Filtrer ${heading}` },
  select: { clear: "Effacer", selectAll: "Tout sélectionner", unselectAll: "Tout désélectionner" },
  dateField: { day: "Jour", month: "Mois", year: "Année", openCalendar: "Ouvrir le calendrier", previousMonth: "Mois précédent", nextMonth: "Mois suivant" },
  timeField: { hour: "Heure", minute: "Minute", period: "Matin ou après-midi", am: "AM", pm: "PM" },
  calendar: { previousMonth: "Mois précédent", nextMonth: "Mois suivant" },
  phoneInput: { country: "Pays", empty: "Aucun pays correspondant", countryPlaceholder: "Rechercher un pays" },
};
