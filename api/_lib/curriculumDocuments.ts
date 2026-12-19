import type { SupabaseClient } from '@supabase/supabase-js';
import type { DocumentEdition } from '../../src/usecases/BuildCurriculumView.js';
import type { DocumentalPlan } from '../../src/lib/documentalCurriculum.js';
import { RpcFailure } from './appDb.js';

export async function documentEditions(db: SupabaseClient, university?: string, program?: string): Promise<DocumentEdition[]> {
  let query = db.from('curriculum_web_documents').select('university_slug,program_slug,program_name,plan_year,period,updated_at')
    .order('program_name').order('plan_year',{ascending:false});
  if (university) query = query.eq('university_slug', university);
  if (program) query = query.eq('program_slug',program);
  const { data, error } = await query;
  if (error) throw new RpcFailure(error.code);
  return data ?? [];
}

export async function documentEdition(db: SupabaseClient, university: string, program: string, year: number): Promise<DocumentalPlan | null> {
  const {data,error} = await db.from('curriculum_web_documents').select('document,updated_at')
    .eq('university_slug',university).eq('program_slug',program).eq('plan_year',year).maybeSingle();
  if (error) throw new RpcFailure(error.code);
  return data?.document ? {...data.document, updatedAt: data.updated_at ?? null} : null;
}
