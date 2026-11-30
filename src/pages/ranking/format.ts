/** Formato y paleta compartidos del módulo Ranking (fuera de los componentes, por fast refresh). */
export const fmt = (n: number | null | undefined, d = 2) => (n == null ? '—' : n.toFixed(d));

/** Un color por curso, en el orden del semestre (diseño «STATICS»). */
export const COURSE_COLORS = ['#8b0000', '#b8893a', '#5b7a52', '#3a5670', '#a07153', '#7a3b69', '#6b5d52', '#2f6f6a'];
