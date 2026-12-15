import type { GradeUnit } from '../domain/GradeUnit';

/** Lo que le falta al estudiante para aprobar, con las notas que ya tiene. */
export type PassOutlook =
  | { status: 'empty' }
  | { status: 'passed' }
  | { status: 'needed'; grade: number }
  | { status: 'impossible' };

export class GradeCalculatorUseCase {
  static calculateFinalGrade(units: GradeUnit[]): number {
    return units.reduce((acc, u) => {
      const c = u.continua === '' ? 0 : u.continua;
      const p = u.parcial === '' ? 0 : u.parcial;
      return acc + (c * u.wContinua / 100) + (p * u.wParcial / 100);
    }, 0);
  }

  /** Nota final en entero: 10.5 sube a 11 (se redondea sobre dos decimales para evitar 10.4999…). */
  static roundedGrade(grade: number): number {
    return Math.round(Math.round(grade * 100) / 100);
  }

  static isApproved(grade: number): boolean {
    return grade >= 10.5;
  }

  /**
   * Qué nota necesitas en todas las evaluaciones que aún están vacías para
   * llegar a 10.5. Supone la misma nota en cada una de ellas.
   */
  static passOutlook(units: GradeUnit[], target = 10.5, max = 20): PassOutlook {
    let filled = 0;
    let remainingWeight = 0;
    for (const u of units) {
      if (u.continua === '') remainingWeight += u.wContinua; else filled++;
      if (u.parcial === '') remainingWeight += u.wParcial; else filled++;
    }
    if (filled === 0) return { status: 'empty' };
    const current = GradeCalculatorUseCase.calculateFinalGrade(units);
    if (current >= target) return { status: 'passed' };
    if (remainingWeight <= 0) return { status: 'impossible' };
    const needed = Math.ceil(((target - current) / (remainingWeight / 100)) - 1e-9);
    if (needed > max) return { status: 'impossible' };
    return { status: 'needed', grade: Math.max(needed, 0) };
  }
}
