export interface WeaveOptions {
  winding?: "2:3" | "3:5" | "1:4";
  threads?: number;
  phase?: number;
}
export function weavePlate(options?: WeaveOptions): string;
export function lightPlate(angle?: number, distance?: number): string;
export function reliefCoverage(luminance: number, x: number, y: number, toneWeight?: number, frequency?: number): number;
export function screenCoverage(luminance: number, x: number, y: number, pitch: number, negative: boolean): number;
