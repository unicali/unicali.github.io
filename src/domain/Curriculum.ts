/** Una asignatura del plan de estudios, tal como la publica la universidad. */
export interface Course {
  code: string;
  name: string;
  /** Créditos oficiales. Son el peso real del promedio ponderado semestral. */
  credits: number;
  year: number;
  semester: number;
  /** Componente formativo del plan (A..G en la leyenda del PDF de la UNSA). */
  component: string | null;
  dept: string | null;
  /** Los planes listan toda la oferta electiva; un estudiante cursa solo una parte. */
  isElective: boolean;
  prerequisites: string[];
}

export interface Program {
  slug: string;
  name: string;
  depeCode: string;
  specialtyName: string | null;
  planYear: number;
  /** Créditos de asignaturas obligatorias: el recorrido que hace todo estudiante. */
  requiredCredits: number;
  /** Todo lo codificado en el plan, incluida la oferta electiva completa. */
  codedCredits: number;
  sourceUrl: string;
  university: {
    slug: string;
    name: string;
    shortName: string;
    passingGrade: number;
    gradingMax: number;
  };
}

/** Una asignatura con la nota que el estudiante introdujo. */
export interface CourseGrade {
  code: string;
  credits: number;
  /** Vacío mientras no se ha escrito nada; no cuenta para el promedio. */
  grade: number | '';
}

/* ── Malla pública (/malla) ────────────────────────────────────────────────
 * Contrato `v: 1` de la RPC get_public_curriculum_plan (base de la APP,
 * CAMBIO-0060). Lista blanca: aquí no existe coded_credits ni ningún id interno.
 * Si un campo nuevo aparece en la respuesta, se ignora; si falta uno opcional,
 * la vista lo omite. Nunca se rompe por una versión distinta.
 */
export interface PublicCurriculumCourse {
  code: string;
  name: string;
  credits: number | null;
  year: number | null;
  /** 0 = asignatura anual (Medicina): no es un semestre concreto. */
  term: number | null;
  is_annual: boolean;
  is_elective: boolean;
  hours_theory: number | null;
  hours_practice: number | null;
  hours_lab: number | null;
  /** Créditos aprobados que exige el curso además de sus prerrequisitos. */
  required_credits_prereq: number | null;
  /** Códigos de los cursos que hay que aprobar antes (dentro del mismo plan). */
  prereqs: string[];
  library_slug: string | null;
  material_count: number;
}

export interface PublicCurriculumVersion {
  year: number;
  is_current: boolean;
  indexable: boolean;
}

export interface PublicCurriculumPlan {
  v: 1;
  university: { slug: string; short_name: string; name: string; passing_grade: number; grading_max: number };
  program: { slug: string; name: string; faculty: string | null; specialty: string | null };
  plan: {
    year: number;
    is_current: boolean;
    required_credits: number;
    elective_credits: number | null;
    duration_years: number | null;
    max_credits_per_term: number | null;
    source_url: string;
    source_fetched_at: string | null;
    updated_at: string;
    indexable: boolean;
  };
  versions: PublicCurriculumVersion[];
  courses: PublicCurriculumCourse[];
}

export interface PublicCurriculumProgramRow {
  university_slug: string;
  university_short_name: string;
  university_name: string;
  faculty_name: string | null;
  program_slug: string;
  program_name: string;
  plan_year: number;
  required_credits: number;
  duration_years: number | null;
  course_count: number;
}

export interface PublicCurriculumUniversityRow {
  university_slug: string;
  university_short_name: string;
  university_name: string;
  program_count: number;
  last_updated: string;
}
